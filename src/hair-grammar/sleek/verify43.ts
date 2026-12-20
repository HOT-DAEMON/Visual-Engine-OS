import type { RibbonProfile } from '../ribbon';
import { inside, type P2 } from '../puff/kit';
import type { SleekBuild } from './build';
import { bangLocks, crownLocks, toUV } from './outline';
import type { SleekIssue } from './verify';
import type { SleekSpec } from './spec';

/**
 * COUCHE DE VÉRIFICATION DE LA PASSE 43 (contenance des mèches de calotte dans le dôme, `contain.ts`), branchée par `verifySleek`. N'agit QUE si `S.contain` (sans : passe 42, aucune exigence nouvelle). Trois contrôles, un par volet :
 *  — GÉOMÉTRIE : les pièces de corps (`-band`) de la calotte (`crown`, `bang-back`) restent dans la masse d'encre (le contour de la silhouette) : excès maximal et part des sommets dehors de plus de `CONTAIN43.tol`. Avant : 7,5-8,5 % des sommets de la calotte dehors, jusqu'à 0,07 H.
 *  — ANATOMIE : le bord de chaque mèche de calotte / de frange reste dans l'ellipse du CRÂNE (centre (0, tSide), demi-axes rD et tSide − domeTop) à `CONTAIN43.tol` près, mesuré sur les mèches (indépendant des pièces et des masses) ; et la contenance ne déplace aucun échantillon de plus de `CONTAIN43.shift` (une mèche qui naît à la raie y reste rattachée).
 *  — STYLE : le liseré du dôme (90 sondes à 0,012 H à l'intérieur de l'ellipse) est COUVERT par des mèches : la contenance seule faisait chuter la couverture de 0,71 à 0,29 (liseré d'encre mort ; sonde sans rideaux), le calage de la mèche externe la rend (0,72 ; 0,80 avec les rideaux, comme ici). La zone de la RAIE (|s − partOff| < 0,1 H) est exclue : un jour à la raie est normal.
 * Bornes : tirées de 240 têtes (60 graines × 4 familles, `scripts/hair-grammar/calibrate-pass43.ts`, docs/HAIR-PASS43-MEASURE.md). Statut : le dôme est celui de la famille (DÉDUIT) ; aucune référence ne mesure l'écart entre la mèche externe et la silhouette.
 */
export const CONTAIN43 = { tol: 0.008, outFrac: 0.002, shift: 0.09, cover: 0.55, coverSide: 0.3 } as const;
const PIECE = /^(crown|bang-back)-band$/;
const dseg = (p: P2, a: P2, b: P2): number => { const dx = b[0] - a[0]; const dy = b[1] - a[1]; const L = dx * dx + dy * dy; const t = L > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const edgeDist = (p: P2, rings: readonly (readonly P2[])[]): number => { let m = Infinity; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) m = Math.min(m, dseg(p, r[i] as P2, r[j] as P2)); return m; };

export interface DomeMetrics { readonly outMax: number; readonly outFrac: number; readonly skullMax: number; readonly shiftMax: number; readonly cover: number; readonly coverL: number; readonly coverR: number }
/** Excès (H) d'un point (s, t) hors de l'ellipse du crâne, au-dessus de l'équateur ; 0 sinon. */
export function skullExcess(S: SleekSpec, q: P2): number { const dt = q[1] - S.tSide; if (dt >= 0) return 0; const rho = Math.hypot(q[0], dt); if (rho < 1e-9) return 0; const r = Math.hypot(q[0] / S.rD, dt / (S.tSide - S.domeTop)); return Math.max(0, rho - rho / r); }

export function domeMetrics(S: SleekSpec, B: SleekBuild, P: RibbonProfile): DomeMetrics {
  const solids = P.solids.map((m) => m.ring as readonly P2[]); const pieces = (P.accessories ?? []);
  let tot = 0; let out = 0; let outMax = 0;
  for (const a of pieces) { if (!PIECE.test(a.kind)) continue; for (const p of a.ring as readonly P2[]) { tot++; if (solids.some((r) => inside(r as P2[], p))) continue; const d = edgeDist(p, solids); if (d > CONTAIN43.tol / 2) out++; outMax = Math.max(outMax, d); } }
  let skullMax = 0; for (const L of [...B.crown, ...B.bang]) for (let i = 0; i < L.clump.c.length; i++) { const c = L.clump.c[i] as P2; const a = L.clump.c[Math.max(0, i - 1)] as P2; const b = L.clump.c[Math.min(L.clump.c.length - 1, i + 1)] as P2; let tx = b[0] - a[0]; let ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m; const h = (L.clump.w[i] as number) / 2; if (L.layer === 0 && c[1] > S.tSide - 0.02) continue; for (const k of [-1, 1]) skullMax = Math.max(skullMax, skullExcess(S, [c[0] - ty * h * k, c[1] + tx * h * k])); }
  let shiftMax = 0; if (S.contain) for (const [A, O] of [[B.crown, crownLocks({ ...S, contain: undefined })], [B.bang, bangLocks({ ...S, contain: undefined })]] as const) A.forEach((L, i) => { const o = O[i]; if (!o) return; L.clump.c.forEach((p, j) => { const q = o.clump.c[j] as P2; shiftMax = Math.max(shiftMax, Math.hypot(p[0] - q[0], p[1] - q[1])); }); });
  const rings = pieces.filter((a) => /^(crown|bang-back|bang|curtain)-band$/.test(a.kind)).map((a) => a.ring as readonly P2[]); const a0 = S.rD; const b0 = S.tSide - S.domeTop; let l = 0; let nl = 0; let r = 0; let nr = 0;
  for (let k = 1; k < 90; k++) { const phi = -Math.PI / 2 + (Math.PI * k) / 90; const s = (a0 - 0.012) * Math.sin(phi); if (Math.abs(s - S.partOff) < 0.1) continue; const q = toUV(s, S.tSide - (b0 - 0.012) * Math.cos(phi)) as P2; const hit = rings.some((ring) => inside(ring as P2[], q)); if (s < 0) { nl++; if (hit) l++; } else { nr++; if (hit) r++; } }
  return { outMax, outFrac: tot ? out / tot : 0, skullMax, shiftMax, cover: (l + r) / Math.max(1, nl + nr), coverL: nl ? l / nl : 1, coverR: nr ? r / nr : 1 };
}

export function verifyPass43(S: SleekSpec, B: SleekBuild, P: RibbonProfile): SleekIssue[] {
  const out: SleekIssue[] = []; if (!S.contain) return out; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); }; const m = domeMetrics(S, B, P); const K = CONTAIN43;
  if (m.outMax > K.tol) add('geometry', `pièce de la calotte à ${m.outMax.toFixed(4)} H hors de la masse d'encre (> ${K.tol}) : silhouette dessinée par les mèches, pas par le contour`);
  if (m.outFrac > K.outFrac) add('geometry', `${(100 * m.outFrac).toFixed(2)} % des sommets de la calotte dépassent la masse de plus de ${K.tol / 2} H (> ${100 * K.outFrac} %)`);
  if (m.skullMax > K.tol) add('anatomy', `bord d'une mèche à ${m.skullMax.toFixed(4)} H hors de l'ellipse du crâne (> ${K.tol})`);
  if (m.shiftMax > K.shift) add('anatomy', `la contenance a déplacé un échantillon de ${m.shiftMax.toFixed(3)} H (> ${K.shift}) : la mèche ne naît plus à la raie`);
  if (m.cover < K.cover) add('style', `liseré du dôme couvert à ${(100 * m.cover).toFixed(0)} % seulement (< ${100 * K.cover} %) : bord d'encre sans mèche`);
  if (Math.min(m.coverL, m.coverR) < K.coverSide) add('style', `un côté du dôme couvert à ${(100 * Math.min(m.coverL, m.coverR)).toFixed(0)} % (< ${100 * K.coverSide} %) : croissant d'encre sans structure`);
  return out;
}
