import { browGeometry, openingGeometry, openingPolygon } from '../geometry/eye';
import { closedCurve, closedParts, closedPolyline, type ClosedParts } from '../geometry/eye/closed';
import { cubicSides, lashEdges } from '../geometry/eye/lash-outline';
import { eyeLashSet } from '../geometry/eye/lashes';
import { linerGeometry } from '../geometry/eye/liner';
import { caruncleOf } from '../geometry/eye/canthi-fold';
import { inkMixOf } from '../geometry/eye/envelope-ink';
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
import { hostEyePaint } from './head-3d-eye-paint';
import type { LightVector } from '../lighting/light';

const N = 24;

/** Contour fermé d'un cil (mêmes bords que le rendu de face, `lash-outline.ts`). */
function lashPolygon(l: Lash): Vec[] {
  if (l.ctrl2) { const { left, right } = cubicSides(l); return [...left, ...[...right].reverse()]; }
  const e = lashEdges(l);
  const quad = (a: Vec, b: Vec, c: Vec): Vec[] => Array.from({ length: 7 }, (_, i) => { const t = i / 6, u = 1 - t; return { x: u * u * a.x + 2 * u * t * b.x + t * t * c.x, y: u * u * a.y + 2 * u * t * b.y + t * t * c.y }; });
  return [...quad(e.bl, e.c1, l.tip), ...quad(l.tip, e.c2, e.br)];
}
/** Passe 54 — encre d'un œil OUVERT : cils hauts / bas et liner, mêmes fonctions que la face. `null` : forme tracée (son encre n'est pas portée en rotation, trait historique conservé). */
function openInkOf(eye: PlacedEye['eye'], g: ReturnType<typeof openingGeometry>): Vec[][] | null {
  if (inkMixOf(eye.shape)) return null;
  const th = eye.lids.thickness * eye.shape.height, set = eyeLashSet(eye, g, th);
  const liner = eye.lids.liner ? (() => { const l = linerGeometry(g, eye.lids.liner!, th, null); return [...l.top, ...[...l.bottom].reverse()]; })() : null;
  return [...(liner ? [liner] : []), ...set.upper.map(lashPolygon), ...set.lower.map(lashPolygon)];
}
/** Caroncule (ellipse du rendu de face), en repère de l'œil. */
function caruncleRing(eye: PlacedEye['eye'], g: ReturnType<typeof openingGeometry>): Vec[] | null {
  const c = caruncleOf(g, eye.canthi.inner.caruncle, undefined, eye.canthi.inner.position);
  return c ? Array.from({ length: 16 }, (_, i) => ({ x: c.cx + c.rx * Math.cos((i * Math.PI) / 8), y: c.cy + c.ry * Math.sin((i * Math.PI) / 8) })) : null;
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
export function hostEyesU(eyes: readonly PlacedEye[], faceH: number, sceneIntensity?: number, light?: LightVector): HostEyes | undefined {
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
    const open = pe.eye.lids.closed ? null : openInkOf(pe.eye, g), ring = pe.eye.lids.closed ? null : caruncleRing(pe.eye, g);
    const c = toHostFrame(irisCenter(pe.eye, g), pe), s = (pe.world.scale / pe.host.scale) * k / 1000, ir = irisRadii(pe.eye), pu = pe.eye.pupil;
    // Pupille : mêmes contours que le rendu de face (`pupilContours`, taille effective), tournés comme l'œil par rapport à l'hôte, en U, relatifs à l'iris ; côté gauche miroité (x = |x|).
    const rot = ((pe.world.rotationDeg - pe.host.rotationDeg) * Math.PI) / 180, mx = c.x < 0 ? -1 : 1;   // `resolveEye` a DÉJÀ appliqué la réponse lumineuse (taille effective) : ne pas la réappliquer (double application avant la passe 22)
    const raw = eyePupilContours(pe.eye, ir.rx, ir.ry);
    const contours = raw.map((ct) => ct.map((q) => ({ x: mx * s * (q.x * Math.cos(rot) - q.y * Math.sin(rot)), y: s * (q.x * Math.sin(rot) + q.y * Math.cos(rot)) })));
    // Sourcil : MÊME géométrie que le dessin de face (`browGeometry`, pli de paupière compris), contour et ligne médiane ramenés dans le repère de l'hôte puis en U ; absent si l'œil n'a pas de sourcil.
    const eb = pe.eye.eyebrow, bg = eb ? browGeometry(g, eb, pe.eye.lids.crease.height) : null;
    const brow: HostBrow | undefined = eb && bg ? { outline: bg.outline.map((q) => pt(toHostFrame(q, pe))), line: bg.center.map((q) => pt(toHostFrame(q, pe))), widths: bg.widths.map((wd) => wd * s), color: dominantColor(eb.material.base) } : undefined;
    const surface = pe.eye.lids.closed ? {} : hostEyePaint(pe, k, light);   // passe 55 : périoculaire, microdétail, ligne humide
    const look = hostEyeLook(pe.eye);   // passe 48 : iris-fleur, trame, profondeur de pupille, reflets, bord supérieur
    by[side] = { upper, lower, iris: { cx: X(c.x), cy: Y(c.y), rx: ir.rx * s, ry: ir.ry * s }, pupil: { contours, color: dominantColor(pu.fill) }, ...(brow ? { brow } : {}), ...(look ? { look } : {}), ...(shutInk ? { shutInk } : {}), ...(open ? { openInk: open.map(host) } : {}), ...surface, ...(ring ? { caruncle: { pts: host(ring), color: pe.eye.canthi.inner.color } } : {}) };
  }
  return by.left && by.right ? { left: by.left, right: by.right } : undefined;
}
