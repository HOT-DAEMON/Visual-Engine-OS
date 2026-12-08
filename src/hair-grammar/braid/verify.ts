import { faceHalfAt, horseshoe } from '../puff/puff';
import type { RibbonProfile } from '../ribbon';
import type { P2 } from '../puff/kit';
import { atArc, plaitBody, widthAt, type PlaitModel } from './plait';
import { BRAID_RANGES, cornrowModels, modelOf, type BraidSpec } from './braid';
import { LENGTH_LOWER_BOUND_H } from './refs';

/**
 * COUCHE DE VÉRIFICATION « TRESSE » (passe 25) : quatre étages, du plus abstrait au plus concret. Elle ne remplace pas la restitution fidèle (le vieux calque garde son rôle de rejeu) : elle dit si une VARIATION reste une tresse.
 *  1. famille   : espace des descripteurs — chaque paramètre tiré est dans la plage que les références ont fixée (`BRAID_RANGES`) ; une variation hors plage n'est plus de la famille, même si elle ressemble.
 *  2. géométrie : l'axe descend, les lentilles sont assez nombreuses, leur pas / largeur reste celui mesuré, leurs pointes restent dans le corps plein, les tons ne recouvrent pas la calotte (évenodd).
 *  3. anatomie  : la tresse naît SOUS la calotte, loin du visage (bord intérieur ≥ visage + jeu), à hauteur de mâchoire ; deux tresses sont de part et d'autre de l'axe ; les nattes collées partent de la lisière et restent dans la calotte.
 *  4. style     : contraste contour / reflet suffisant, trait ≥ plancher de style, orientation des masses pleines unique (remplissage non nul : deux sens opposés s'annulent et percent la masse).
 * Les contrôles sur le RENDU (trous, silhouette) sont dans `scripts/hair-grammar/verify-render-braid.ts`.
 */
export type BraidLayer = 'family' | 'geometry' | 'anatomy' | 'style';
export interface BraidIssue { readonly layer: BraidLayer; readonly check: string; readonly detail: string }

export const MIN_STROKE_H = 0.008;     // H : plancher du trait (limite de style du moteur : ≥ 1,2 px à l'échelle de référence)
export const MIN_CONTRAST = 40;        // niveaux moteur entre contour et reflet
export const FACE_CLEAR = 0.02;        // H : jeu bord intérieur de tresse / visage

const inRing = (q: P2, ring: readonly P2[]): boolean => { let c = false; for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const a = ring[i] as P2; const b = ring[k] as P2; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const area2 = (r: readonly (readonly [number, number])[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as readonly [number, number])[0] * (r[i] as readonly [number, number])[1] - (r[i] as readonly [number, number])[0] * (r[k] as readonly [number, number])[1]; return a; };

/** Portée latérale maximale des lentilles / demi-largeur locale du corps (1 = elles touchent le bord du corps non élargi). */
export function lensReach(M: PlaitModel): number {
  let m = 0; for (const L of M.lenses) { const { p, T } = atArc(M.axis, L.a); const N: P2 = [-T[1], T[0]]; for (const e of [-1, 1]) { const q: P2 = [L.c[0] + L.d[0] * L.half * e, L.c[1] + L.d[1] * L.half * e]; m = Math.max(m, Math.abs((q[0] - p[0]) * N[0] + (q[1] - p[1]) * N[1]) / (0.5 * L.width)); } }
  return m;
}

export function verifyBraid(S: BraidSpec, P?: RibbonProfile): BraidIssue[] {
  const out: BraidIssue[] = []; const add = (layer: BraidLayer, check: string, detail: string): void => { out.push({ layer, check, detail }); };
  const R = BRAID_RANGES; const inR = (name: string, v: number, r: readonly [number, number], tol = 1e-6): void => { if (v < r[0] - tol || v > r[1] + tol) add('family', name, `${v.toFixed(3)} hors de [${r[0].toFixed(3)} ; ${r[1].toFixed(3)}]`); };
  // 1. famille
  S.braids.forEach((b, i) => { const p = b.plait; const t = `tresse ${i}`; inR(`${t} largeur`, p.w, [R.w[0] * 0.9, R.w[1]]); inR(`${t} pas/largeur`, p.rho, R.rho); inR(`${t} inclinaison`, p.tiltDeg, R.tilt); inR(`${t} resserrement`, p.taper, R.taper); inR(`${t} ombre de racine`, p.rootShade, R.rootShade); inR(`${t} longueur`, b.len - 0.08, R.len); });
  inR('nattes collées', S.cornrows, R.cornrows); inR('largeur des nattes', S.cornW, R.cornW); inR('calotte rx', S.cap.rx, R.rx); inR('calotte jawT', S.cap.jawT, R.jawT);
  if (S.braids.length < 1 || S.braids.length > 2) add('family', 'nombre de tresses', `${S.braids.length} (attendu 1 ou 2)`);
  // 2. géométrie + 3. anatomie, tresse par tresse
  const cap = horseshoe(S.cap);
  S.braids.forEach((b, i) => {
    const M = modelOf(b); const t = `tresse ${i}`; const ax = M.axis;
    for (let k = 1; k < ax.pts.length; k++) if ((ax.pts[k] as P2)[1] < (ax.pts[k - 1] as P2)[1] - 1e-9) { add('geometry', `${t} axe`, `remonte au point ${k} (la tresse pend)`); break; }
    if (M.lenses.length < 8) add('geometry', `${t} lentilles`, `${M.lenses.length} < 8`);
    let aa = 0.02 * ax.total; const q = M.pitch.map((x) => { const r = x / widthAt(b.plait, aa / ax.total); aa += x; return r; }); /* pas / largeur LOCALE : le pas suit le resserrement */ const qmax = Math.max(...q); const qmin = Math.min(...q);
    if (qmin < 0.55 || qmax > 0.95) add('geometry', `${t} pas/largeur local`, `[${qmin.toFixed(2)} ; ${qmax.toFixed(2)}] hors [0,55 ; 0,95]`);
    const reach = lensReach(M); if (reach > 1.5) add('geometry', `${t} pointes`, `portée latérale ${reach.toFixed(2)} × la demi-largeur : les pointes sortent du corps`);
    const body = plaitBody(M); if (body.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) add('geometry', `${t} silhouette`, 'coordonnées non finies');
    const p0 = ax.pts[0] as P2; if (!inRing([p0[0] - b.sg * 0.25 * b.plait.w, p0[1]], cap)) add('anatomy', `${t} racine`, 'le quart intérieur du départ n\'est pas sous la calotte (la tresse ne naît pas de la masse)');
    const last = ax.pts[ax.pts.length - 1] as P2; if (inRing(last, cap)) add('anatomy', `${t} pointe`, 'la pointe est encore dans la calotte');
    if (ax.total < LENGTH_LOWER_BOUND_H) add('anatomy', `${t} longueur`, `${ax.total.toFixed(2)} < borne basse ${LENGTH_LOWER_BOUND_H}`);
    for (let k = 0; k < ax.pts.length; k += 4) { const p = ax.pts[k] as P2; if (p[1] > 0.45 && Math.abs(p[0]) - b.plait.w / 2 < faceHalfAt(p[1]) + FACE_CLEAR - 1e-6) { add('anatomy', `${t} visage`, `bord intérieur ${(Math.abs(p[0]) - b.plait.w / 2).toFixed(3)} contre visage ${faceHalfAt(p[1]).toFixed(3)} à t=${p[1].toFixed(2)}`); break; } }
  });
  if (S.braids.length === 2 && (S.braids[0] as { sg: number }).sg === (S.braids[1] as { sg: number }).sg) add('anatomy', 'symétrie', 'deux tresses du même côté');
  cornrowModels(S.cap, S.cornrows, S.cornW).forEach((M, i) => {
    const last = M.axis.pts[M.axis.pts.length - 1] as P2; const first = M.axis.pts[0] as P2;
    if (!inRing(last, cap)) add('anatomy', `natte ${i}`, 'finit hors de la calotte');
    if (first[1] < S.cap.hairlineT - 0.05) add('anatomy', `natte ${i}`, 'part au-dessus de la lisière');
  });
  // 4. style
  const g = S.braids[0]?.plait.gray; if (g && g.light - g.contour < MIN_CONTRAST) add('style', 'contraste', `${g.light - g.contour} < ${MIN_CONTRAST} niveaux entre contour et reflet`);
  if (P) {
    const nz = P.solids.map((s) => Math.sign(area2(s.ring as never))); if (new Set(nz).size > 1) add('style', 'orientation des masses', 'sens opposés : le remplissage non nul perce les recouvrements');
    P.ribbons.forEach((r) => { const w = Math.min(...r.p.map((p) => p[2])); if (w > 0 && Math.max(...r.p.map((p) => p[2])) < MIN_STROKE_H) add('style', `ruban ${r.id}`, `trait max ${Math.max(...r.p.map((p) => p[2])).toFixed(4)} < ${MIN_STROKE_H}`); });
    const [lo, hi] = P.countLimits ?? [0, 1e9]; if (P.ribbons.length < lo || P.ribbons.length > hi) add('style', 'nombre de rubans', `${P.ribbons.length} hors [${lo} ; ${hi}]`);
  }
  return out;
}
