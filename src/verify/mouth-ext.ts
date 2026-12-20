import { luminance, parseHex } from '../core/color';
import type { Vec } from '../geometry/eye/primitives';
import type { FaceLandmarks, NoseGeometry } from '../face';
import type { MouthGeo } from '../face/mouth';
import type { MouthExt, Tooth } from '../face/mouth/ext';
import { sulcusEff } from '../face/mouth/ext/lips';
import { yAtLine } from '../face/mouth/ext/oral-plus';
import { inPoly, polyArea } from '../face/poly';
import type { FaceParams } from '../schema';
import { check, type Check } from './types';

/**
 * VÉRIFICATION DE LA BOUCHE ÉTENDUE (docs/MOUTH-ENGINE-VERIFY.md) : les trois couches demandées, chiffrées et reproductibles.
 *   géométrie : tout est fini, non dégénéré, contenu là où il doit l'être (dents et langue dans la cavité, bords ordonnés) ;
 *   anatomie  : chaque structure est à sa place relative (incisives sur la ligne médiane, canines, arcade inférieure sous la supérieure, reliefs sous la lèvre) ;
 *   style     : le MARKUP rendu respecte le mode graphique (pas de volume dans un mode à trait, traits homogènes, dents claires, lèvres distinctes de la peau).
 * Un contrôle `error` invalide ; un `warn` signale un défaut esthétique sans invalider.
 */
export interface MouthExtContext { readonly p: FaceParams; readonly lm: FaceLandmarks; readonly nose: NoseGeometry; readonly base: MouthGeo; readonly ext: MouthExt }

const finite = (x: unknown): boolean => (typeof x === 'number' ? Number.isFinite(x) : Array.isArray(x) ? x.every(finite) : x && typeof x === 'object' ? Object.values(x).every(finite) : true);
/** Ordonnée moyenne du collet (milieu des deux extrémités) : une dent inclinée n'a pas un collet horizontal. */
const neckY = (t: Tooth): number => ((t.neck[0] as Vec).y + (t.neck[1] as Vec).y) / 2;
const teethOf = (e: MouthExt): Tooth[] => (e.dentition ? [...e.dentition.upper, ...e.dentition.lower] : []);

export function mouthExtGeometryChecks(c: MouthExtContext): Check[] {
  const { ext, base } = c, out: Check[] = [];
  const k = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('geometry', `mouth-ext-${id}`, cmp, v, lim, msg, sev)); };
  k('finite', '>=', finite(ext) ? 1 : 0, 1, 'une coordonnée de l\'extension n\'est pas finie');
  const teeth = teethOf(ext);
  if (teeth.length) {
    const pts = teeth.flatMap((t) => t.poly);
    k('teeth-in-cavity', '>=', pts.filter((q) => inPoly(base.cavity, q.x, q.y)).length / pts.length, 0.999, 'des dents sortent de la cavité (elles traversent la lèvre ou la gencive)');
    k('teeth-nondegenerate', '>=', Math.min(...teeth.map((t) => Math.abs(polyArea(t.poly)))), 0.02, 'une dent est dégénérée (aire nulle)', 'warn');
    k('teeth-widths-positive', '>=', Math.min(...teeth.map((t) => t.widthPx)), 0.5, 'une dent a une largeur nulle');
  }
  const tg = ext.oral?.tongue;
  if (tg) k('tongue-in-cavity', '>=', tg.body.filter((q) => inPoly(base.cavity, q.x, q.y)).length / tg.body.length, 0.999, 'la langue sort de la cavité');
  const L = ext.lips;
  if (L) {
    const n = base.closure.length;
    // Le bord externe de la lèvre supérieure reste au-dessus de SON bord bas (le tubercule peut pendre sous la fermeture) ; celui de l'inférieure sous SON bord haut.
    const above = Math.max(...L.vermilion.upperBorder.map((q, i) => q.y - (base.upperLip[2 * n - 1 - i] as Vec).y));
    const below = Math.min(...L.vermilion.lowerBorder.map((q, i) => q.y - (base.lowerLip[i] as Vec).y));
    k('upper-border-above-lip-bottom', '<=', above, 1e-6, 'le bord externe de la lèvre supérieure passe sous son bord bas (épaisseur négative)');
    k('lower-border-below-lip-top', '>=', below, -1e-6, 'le bord externe de la lèvre inférieure passe au-dessus de son bord haut (épaisseur négative)');
    k('vermilion-lines-complete', '>=', Math.min(L.vermilion.upperBorder.length, L.vermilion.lowerBorder.length), n, 'une ligne de vermillon est incomplète');
    if (L.cleft) k('cleft-within-philtrum', '<=', Math.abs(L.cleft.x), 1.3 * Math.abs(L.philtral.rightFoot.x) + 1, 'la fente sort du philtrum');
  }
  return out;
}

export function mouthExtAnatomyChecks(c: MouthExtContext): Check[] {
  const { ext, base, p, lm } = c, out: Check[] = [];
  const k = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('anatomy', `mouth-ext-${id}`, cmp, v, lim, msg, sev)); };
  const D = ext.dentition;
  if (D && D.upper.length && D.lower.length) {
    const cen = D.upper.filter((t) => Math.abs(t.slot) === 1);
    const tol = (cen[0]?.widthPx ?? 1) * (0.7 + 0.5 * p.mouth.dentition.medianGap + (p.mouth.dentition.irregularity ?? 0.7) * 0.6);
    if (cen.length) k('incisors-on-midline', '<=', Math.max(...cen.map((t) => Math.abs(t.c.x))), tol, 'les incisives centrales sont loin de la ligne médiane');
    // Les COLLETS (ligne gingivale) sont ordonnés : inférieurs sous supérieurs. (Comparer les centres de couronnes serait faux quand les dents sont hautes.)
    k('lower-necks-below-upper-necks', '>=', D.lower.reduce((q, t) => q + neckY(t), 0) / D.lower.length - D.upper.reduce((q, t) => q + neckY(t), 0) / D.upper.length, -0.3, 'les collets de l\'arcade inférieure sont au-dessus de ceux de la supérieure');
    // Les arcades ne se croisent pas : le bord libre d'une dent supérieure ne descend pas sous le collet de l'inférieure voisine.
    const cross = Math.max(0, ...D.upper.map((t) => { const q = D.lower.find((l) => Math.abs(l.c.x - t.c.x) < 0.6 * t.widthPx); return q ? Math.max(...t.poly.map((v) => v.y)) - neckY(q) : 0; }));
    k('arches-do-not-cross', '<=', cross, lm.W / 300, 'une dent supérieure descend sous le collet de l\'inférieure (les arcades se croisent de plus d\'une unité W/300)');
    k('count-within-request', '<=', D.upper.length, p.mouth.dentition.count, 'plus de dents que demandé');
    const reg = ['natural', 'square', 'round', 'continuous', 'spaced'].includes(D.family);
    const can = D.upper.find((t) => t.kind === 'canine'), lat = D.upper.find((t) => t.kind === 'lateral');
    if (reg && can && lat && !p.mouth.dentition.missing.length && !p.mouth.dentition.broken.length) k('canine-not-shorter-than-lateral', '>=', can.heightPx / Math.max(1e-6, lat.heightPx), 0.85, 'la canine est plus courte que l\'incisive latérale', 'warn');
  }
  const tg = ext.oral?.tongue;
  if (tg) {
    // Plancher LOCAL (à l'abscisse moyenne de la langue) : avec une fente rectangulaire ou un sourire, le point le plus bas de la cavité est ailleurs.
    const N = base.closure.length, cx = tg.body.reduce((a, q) => a + q.x, 0) / tg.body.length, floor = yAtLine(base.cavity.slice(N).reverse(), cx);
    k('tongue-rests-on-floor', '>=', Math.max(...tg.body.map((q) => q.y)), floor - 0.45 * base.gapPx, 'la langue ne repose pas sur le plancher buccal (elle flotte)');
  }
  const L = ext.lips;
  if (L) {
    const sY = sulcusEff(lm, base);
    for (const [nm, b] of [['left', L.sublabial.bumpLeft], ['right', L.sublabial.bumpRight]] as const) {
      k(`bump-${nm}-below-lip`, '>=', b.c.y, base.lowerLipBottomY, 'un relief sous-labial est dans la lèvre');
      k(`bump-${nm}-above-sulcus`, '<=', b.c.y, sY + 1, 'un relief sous-labial est sous le sillon mentolabial');
    }
    k('philtral-feet-near-peaks', '<=', Math.max(Math.abs(L.philtral.leftFoot.x - L.philtral.peakLeft.x), Math.abs(L.philtral.rightFoot.x - L.philtral.peakRight.x)), 0.5 * base.halfWidth, 'les colonnes philtrales ne rejoignent pas les pics de l\'arc', 'warn');
  }
  k('mouth-height-bounded', '<=', Math.max(base.lowerLipBottomY - (base.cupid.peakLeft.y), 0), 0.2 * lm.H, 'la bouche occupe plus de 20 % de la hauteur du visage', 'warn');
  return out;
}

/** Style : lit le MARKUP rendu de la bouche (`StructureLayers.mouth`). `u` = unité de longueur (W / 300). */
export function mouthExtStyleChecks(p: FaceParams, skin: string, markup: readonly string[], u: number): Check[] {
  const out: Check[] = [];
  const k = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check('style', `mouth-ext-${id}`, cmp, v, lim, msg, sev)); };
  const all = markup.join('');
  const lipFills = (all.match(/fill="url\(#[^)]*-x-lip-/g) ?? []).length;
  const mode = p.mouth.repr.mode;
  const strokeOnly = mode === 'minimal' || mode === 'minimalAsym' || mode === 'closureLine' || mode === 'partial';
  if (strokeOnly) k('stroke-mode-has-no-lip-volume', '<=', lipFills, 0, `le mode ${mode} peint du volume : la représentation graphique n'est plus un calque séparé`);
  else if (mode === 'volumetric' || mode === 'hybrid') k('volumetric-has-lip-volume', '>=', lipFills, 1, 'le mode volumétrique ne peint aucun modelé de lèvre');
  const widths = [...all.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]));
  if (widths.length) {
    k('stroke-width-min', '>=', Math.min(...widths) / u, 0.25, 'un trait est plus fin que 0,25 u (illisible)');
    k('stroke-width-max', '<=', Math.max(...widths) / u, 5, 'un trait est plus épais que 5 u');
  }
  const ink = widths.filter((w) => w / u >= 0.7);
  if (ink.length > 1) k('stroke-homogeneity', '<=', Math.max(...ink) / Math.min(...ink), 4, 'les traits d\'encrage ne sont pas homogènes (rapport > 4)', 'warn');
  const D = p.mouth.dentition;
  if (D.mode === 'individual' && D.tint.color === null && D.tint.yellowing <= 0.5) {
    const enamel = [...all.matchAll(/stop-color="(#[0-9a-f]{6})"/g)].map((m) => m[1] as string).filter((c) => { const [r, g, b] = parseHex(c); return r > 200 && g > 200 && b > 160; });
    k('enamel-is-light', '>=', enamel.length, 1, 'aucune teinte d\'émail claire : les dents ne se lisent pas comme des dents', 'warn');
  }
  const lip = p.mouth.finish.upperColor ?? p.mouth.color;
  if (lip) k('lip-contrasts-skin', '>=', Math.abs(luminance(lip) - luminance(skin)) + Math.abs(parseHex(lip)[0] - parseHex(skin)[0]) / 255, 0.04, 'la couleur des lèvres est indiscernable de la peau', 'warn');
  return out;
}
