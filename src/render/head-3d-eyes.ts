import { browGeometry, openingGeometry, openingPolygon } from '../geometry/eye';
import { closedCurve, closedParts, closedPolyline, type ClosedParts } from '../geometry/eye/closed';
import { cubicSides, lashEdges } from '../geometry/eye/lash-outline';
import type { Lash } from '../geometry/eye/lashes';
import type { Vec } from '../geometry/eye/primitives';
import { toHostFrame, type PlacedEye } from '../anatomy/relations';
import { eyePupilContours, irisCenter, irisRadii } from './eye/helpers';
import { resolveEye } from './eye/eye';
import { dominantColor } from '../materials';
import { sideOf } from '../anatomy/orbit';
import { fx, fy } from '../head-turntable/engines/units';
import type { HostBrow, HostEye, HostEyes } from '../head-turntable';
import { hostEyeLook } from './head-3d-eye-look';

const N = 24;

/** Contour fermé d'un cil (mêmes bords que le rendu de face, `lash-outline.ts`). */
function lashPolygon(l: Lash): Vec[] {
  if (l.ctrl2) { const { left, right } = cubicSides(l); return [...left, ...[...right].reverse()]; }
  const e = lashEdges(l);
  const quad = (a: Vec, b: Vec, c: Vec): Vec[] => Array.from({ length: 7 }, (_, i) => { const t = i / 6, u = 1 - t; return { x: u * u * a.x + 2 * u * t * b.x + t * t * c.x, y: u * u * a.y + 2 * u * t * b.y + t * t * c.y }; });
  return [...quad(e.bl, e.c1, l.tip), ...quad(l.tip, e.c2, e.br)];
}
/** Groupes d'encre d'un œil fermé : l'encre tracée garde son pair/impair, chaque autre pièce est son propre groupe. */
function closedInk(p: ClosedParts): Vec[][][] {
  const solo = [p.rim, p.liner, p.wing, ...p.upper.map(lashPolygon), ...p.lower.map(lashPolygon)].filter((c): c is Vec[] => c !== null);
  return [...(p.traced.length ? [p.traced] : []), ...solo.map((c) => [c])];
}

/**
 * Yeux POSÉS de l'hôte → yeux de la tête 3D (U, repère de la tête, x = |x|). Source unique : les yeux du graphe de scène eux-mêmes (forme d'ouverture, taille, iris, pupille, regard),
 * ramenés dans le repère de l'hôte par la transformation que le rendu de face applique (`toHostFrame`), puis à l'échelle de la tête (1 U = hauteur du visage, comme `from-host`).
 * Retourne `undefined` s'il manque un côté : la tête garde alors les yeux de la planche (aucune invention d'un œil absent).
 * `sceneIntensity` (passe 22) : intensité de la lumière de scène, lue par `pupil.response.follow` comme dans le rendu de face (`compileEye`) ; absente ou `follow` = 0 : rendu historique.
 */
export function hostEyesU(eyes: readonly PlacedEye[], faceH: number, sceneIntensity?: number): HostEyes | undefined {
  const by: Partial<Record<'left' | 'right', HostEye>> = {};
  const k = 1000 / faceH, X = (v: number): number => Math.abs(fx(v * k)), Y = (v: number): number => fy(v * k);
  for (const placed of eyes) {
    // Œil EFFECTIF (archétype, expression, réponse lumineuse, étalonnage) : exactement ce que le rendu de face dessine, pas la spec brute.
    const pe: PlacedEye = { ...placed, eye: resolveEye(placed.eye, sceneIntensity) }, side = sideOf(pe);
    if (by[side]) continue;
    const g = openingGeometry(pe.eye.shape, pe.eye.canthi), poly = openingPolygon(g, N).map((q) => toHostFrame(q, pe));
    const pt = (q: { x: number; y: number }): { x: number; y: number } => ({ x: X(q.x), y: Y(q.y) });
    // Passe 53 : œil fermé — les deux bords se confondent sur la ligne de fermeture (même courbe que la face) : rien n'est peint entre eux.
    const shut = pe.eye.lids.closed ? closedPolyline(closedCurve(g, pe.eye.lids.closed.mood), N).map((q) => toHostFrame(q, pe)).map(pt) : null;
    const upper = shut ?? [...poly.slice(0, N), poly[N]!].map(pt), lower = shut ?? [...poly.slice(N), poly[0]!].reverse().map(pt);
    const host = (poly2: readonly Vec[]): { x: number; y: number }[] => poly2.map((q) => pt(toHostFrame(q, pe)));
    const shutInk = pe.eye.lids.closed ? closedInk(closedParts(pe.eye, g, pe.eye.lids.closed.mood)).map((group) => group.map(host)) : null;
    const c = toHostFrame(irisCenter(pe.eye, g), pe), s = (pe.world.scale / pe.host.scale) * k / 1000, ir = irisRadii(pe.eye), pu = pe.eye.pupil;
    // Pupille : mêmes contours que le rendu de face (`pupilContours`, taille effective), tournés comme l'œil par rapport à l'hôte, en U, relatifs à l'iris ; côté gauche miroité (x = |x|).
    const rot = ((pe.world.rotationDeg - pe.host.rotationDeg) * Math.PI) / 180, mx = c.x < 0 ? -1 : 1;   // `resolveEye` a DÉJÀ appliqué la réponse lumineuse (taille effective) : ne pas la réappliquer (double application avant la passe 22)
    const raw = eyePupilContours(pe.eye, ir.rx, ir.ry);
    const contours = raw.map((ct) => ct.map((q) => ({ x: mx * s * (q.x * Math.cos(rot) - q.y * Math.sin(rot)), y: s * (q.x * Math.sin(rot) + q.y * Math.cos(rot)) })));
    // Sourcil : MÊME géométrie que le dessin de face (`browGeometry`, pli de paupière compris), contour et ligne médiane ramenés dans le repère de l'hôte puis en U ; absent si l'œil n'a pas de sourcil.
    const eb = pe.eye.eyebrow, bg = eb ? browGeometry(g, eb, pe.eye.lids.crease.height) : null;
    const brow: HostBrow | undefined = eb && bg ? { outline: bg.outline.map((q) => pt(toHostFrame(q, pe))), line: bg.center.map((q) => pt(toHostFrame(q, pe))), widths: bg.widths.map((wd) => wd * s), color: dominantColor(eb.material.base) } : undefined;
    const look = hostEyeLook(pe.eye);   // passe 48 : iris-fleur, trame, profondeur de pupille, reflets, bord supérieur
    by[side] = { upper, lower, iris: { cx: X(c.x), cy: Y(c.y), rx: ir.rx * s, ry: ir.ry * s }, pupil: { contours, color: dominantColor(pu.fill) }, ...(brow ? { brow } : {}), ...(look ? { look } : {}), ...(shutInk ? { shutInk } : {}) };
  }
  return by.left && by.right ? { left: by.left, right: by.right } : undefined;
}
