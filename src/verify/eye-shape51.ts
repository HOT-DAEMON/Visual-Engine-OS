import { cubicAt, inkMixOf, openingPolygon, tracedInk, type OpeningGeometry, type Vec } from '../geometry/eye';
import { TRACED_FAMILIES, TRACED_SHAPES, type TracedFamily } from '../geometry/eye/opening-families';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 51 — VÉRIFICATION des familles de formes tracées : géométrie (bords sans boucle ni croisement), anatomie (iris visible, centré dans l'ouverture, proportion du relevé),
 * style (la silhouette reste reconnaissable : proche de son tracé et plus proche de lui que de tout autre). Silencieuse pour les 12 styles historiques.
 */
export const SHAPE51 = {
  /** Géométrie : recul maximal d'un bord le long de l'axe des canthi (fraction de la largeur). */
  backtrackMax: 0.012,
  /** Anatomie : part minimale de l'iris visible dans l'ouverture (réf. 38, mi-clos : ~0,4). */
  irisVisibleMin: 0.25,
  /** Anatomie : écart toléré du diamètre d'iris par rapport au relevé. */
  irisWidthTol: 0.3,
  /** Géométrie : éloignement maximal de l'encre, en largeurs d'œil depuis son centre (pointes de la réf. 33 : ~0,9). */
  inkReachMax: 1.4,
  /** Style : distance moyenne maximale au tracé (silhouette normalisée, corde = 1). */
  fidelityMax: 0.09,
} as const;

const N = 24;
/** Silhouette dans le repère de la corde (interne = 0, externe = (1, 0)), hauteur ramenée à 1 : compare des formes, pas des tailles. */
function silhouette(pi: Vec, u1: Vec, u2: Vec, po: Vec, l1: Vec, l2: Vec): Vec[] {
  const dx = po.x - pi.x, dy = po.y - pi.y, L = Math.hypot(dx, dy) || 1, s = Math.sign(dx) || 1;
  const at = (p: Vec): Vec => ({ x: ((p.x - pi.x) * dx + (p.y - pi.y) * dy) / (L * L), y: (s * ((p.y - pi.y) * dx - (p.x - pi.x) * dy)) / (L * L) });
  const pts: Vec[] = [];
  for (let i = 0; i <= N; i++) pts.push(at(cubicAt(pi, u1, u2, po, i / N)));
  for (let i = 0; i <= N; i++) pts.push(at(cubicAt(pi, l2, l1, po, i / N)));
  const h = Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y)) || 1;
  return pts.map((p) => ({ x: p.x, y: p.y / h }));
}
const dist = (a: readonly Vec[], b: readonly Vec[]): number => a.reduce((s, p, i) => s + Math.hypot(p.x - b[i]!.x, p.y - b[i]!.y), 0) / a.length;
export function traceSilhouette(f: TracedFamily): Vec[] {
  const T = TRACED_SHAPES[f]; const p = (q: readonly [number, number]): Vec => ({ x: q[0], y: q[1] * T.aspect });
  return silhouette(p(T.pi), p(T.u1), p(T.u2), p(T.po), p(T.l1), p(T.l2));
}
export const openingSilhouette = (g: OpeningGeometry): Vec[] => silhouette(g.pi, g.u1, g.u2, g.po, g.l1, g.l2);

const inside = (p: Vec, poly: readonly Vec[]): boolean => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i] as Vec; const b = poly[j] as Vec; if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; };

export function checkShapeFamily(eye: EyeSpec, g: OpeningGeometry, centre: Vec, rx: number, ry: number): Check[] {
  const fam = eye.shape.style as TracedFamily;
  const mix = inkMixOf(eye.shape); const traced = fam in TRACED_SHAPES;
  if (!mix && !traced) return [];
  const out: Check[] = [];
  const dx = g.po.x - g.pi.x, dy = g.po.y - g.pi.y, L2 = dx * dx + dy * dy || 1;
  let back = 0;
  for (const [a, b] of [[g.u1, g.u2], [g.l2, g.l1]] as const) {
    let top = 0;
    for (let i = 0; i <= 64; i++) { const q = cubicAt(g.pi, a, b, g.po, i / 64); const t = ((q.x - g.pi.x) * dx + (q.y - g.pi.y) * dy) / L2; back = Math.max(back, top - t); top = Math.max(top, t); }
  }
  out.push(check('geometry', 'shape-edges-never-turn-back', '<=', back, SHAPE51.backtrackMax, 'un bord de paupière revient en arrière (boucle au canthus)'));
  const poly = openingPolygon(g, 48); const ink = tracedInk(mix, g) ?? []; let seen = 0, total = 0;
  const covered = (p: Vec): boolean => ink.reduce((n, c) => n + Number(inside(p, c)), 0) % 2 === 1;   // remplissage pair/impair, comme le rendu
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const u = i / 10, v = j / 10; if (u * u + v * v > 1) continue; total++; const q = { x: centre.x + u * rx, y: centre.y + v * ry }; if (inside(q, poly) && !covered(q)) seen++; }
  out.push(check('anatomy', 'shape-iris-visible', '>=', seen / total, SHAPE51.irisVisibleMin, 'l’iris est presque entièrement sous les paupières (ouverture et encre tracée)'));
  out.push(check('anatomy', 'shape-iris-centre-inside', '==', Number(inside(centre, poly)), 1, 'le centre de l’iris est hors de l’ouverture'));
  if (traced) out.push(check('anatomy', 'shape-iris-proportion', '<=', Math.abs(rx / Math.sqrt(L2) / TRACED_SHAPES[fam].iris.rx - 1), SHAPE51.irisWidthTol, 'diamètre d’iris éloigné de celui du relevé', 'warn'));
  const xs = ink.flat(); const reach = Math.max(...xs.map((p) => Math.hypot(p.x, p.y))) / Math.sqrt(L2);
  out.push(check('geometry', 'shape-ink-bounded', '<=', reach, SHAPE51.inkReachMax, 'l’encre tracée s’éloigne trop de l’œil (déformation aberrante)'));
  if (!traced) return out;   // ouverture procédurale habillée d'une encre : pas de silhouette de référence à tenir
  const sil = openingSilhouette(g); const own = dist(sil, traceSilhouette(fam));
  out.push(check('style', 'shape-family-fidelity', '<=', own, SHAPE51.fidelityMax, 'la silhouette s’écarte trop de son tracé de référence', 'warn'));
  const nearest = TRACED_FAMILIES.reduce((best, f) => (dist(sil, traceSilhouette(f)) < dist(sil, traceSilhouette(best)) ? f : best), fam);
  out.push(check('style', 'shape-family-identity', '==', Number(nearest === fam), 1, `la silhouette se confond avec la famille « ${nearest} »`, 'warn'));
  return out;
}
