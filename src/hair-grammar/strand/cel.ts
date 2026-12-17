import type { Accessory } from '../ribbon';
import { clamp, type P2 } from '../puff/kit';
import { slice, widthAt, type Clump } from '../hime/clump';
import { acc, contrastAt, sm, tonal, type PaintCtx, type StrandMaterial } from './material';
import { frameAt, litSign, lockLength } from './geometry';
import { highlightOf, kkAt, nlAt, type ShadeProfile } from './shade3d';
import { bandCenterU, bandPieces, type BandCurve, type BandGrid, type Comb } from './band';

/**
 * MATIÈRE EN CEL-SHADING D'UNE MÈCHE, ÉCLAIRÉE PAR LA GÉOMÉTRIE (passe 31). Remplace, pour les familles qui l'utilisent, les bandes « posées » de la passe 30 par des formes déduites de la mèche :
 *   corps    : tons par marches de `step` gris (la postérisation des références : 4-5 tons nets, pas un dégradé), modulés par Lambert de la coque (`shade3d.ts`) → la lumière traverse la tête, pas chaque mèche isolément ;
 *   ombre de contact : portée par la bande d'ombre INTÉRIEURE (`rim`, côté ombre) : jamais hors du contour (une bande extérieure épaississait la silhouette : mesuré) ;
 *   modelé en travers : côté éclairé (2 marches), liseré d'ombre, brins (fins filets) ;
 *   reflet   : LENTILLE perpendiculaire à la mèche (largeur mesurée sur 60), bord de fuite en PEIGNE de dents triangulaires de taille plancher (une dent plus fine qu'un pixel de rendu fait du crénelage : défaut constaté en passe 30),
 *              halo large peu contrasté, cœur étroit ; sa position vient de Kajiya-Kay (`highlightOf`), son gain est proportionnel au pic ; une mèche dont la tangente ne s'y prête pas n'a PAS de reflet (reflets interrompus, observés sur 50 et 28) ;
 *   filets   : traînées lumineuses fines qui descendent du reflet dans le sens de la mèche, effilées.
 * Chaque pièce est une tranche de la géométrie de la mèche (`slice`, `frameAt`), donc elle suit sa courbure et sa largeur. Les gris sont ceux de la palette de l'hôte. Statut : formes DÉDUITES (aucune référence ne les mesure une à une),
 * contraste / largeur / ombre derrière le reflet MESURÉS (60), nombre et longueur des filets DÉDUITS (lecture de 50 et 28).
 */
export interface CelSpec {
  readonly M: StrandMaterial;   // gris du corps, dérive, ombres, reflet (mesurés : `strand/material.ts`)
  readonly P: ShadeProfile;     // éclairage de CETTE mèche (`shade3d.ts`)
  readonly diff: number;        // gris par unité de N·L (amplitude du modelé de la coque)
  readonly step: number;        // marche de postérisation (gris)
  readonly glide?: number;      // passe 38 : marche de ton LE LONG de la mèche (gris) ; absent = `step`. Les bandes en travers (éclairé / liseré) restent celles du cel-shading ; le long de la mèche le ton glisse (réf. 06 : dégradé continu, pas de paliers)
  readonly flat?: boolean;      // passe 38 : pas de creux derrière le reflet (reflet qui suit la mèche : le creux mesuré est celui d'un reflet transversal)
  readonly hlSpan: number;      // demi-largeur relative du reflet (1 = toute la mèche)
  readonly streaks: number;     // filets lumineux maximum
  readonly shadow: number;      // profondeur de l'ombre de contact (gris, 0 = aucune)
  readonly minTooth: number;    // taille plancher d'une dent du peigne (H)
  readonly nlMean?: number;     // N·L moyen de la mèche (calculé si absent) : le modelé de la coque est surtout une propriété de la MÈCHE ; le long d'elle il varie peu
  readonly hlSpread: number;    // incertitude (± fraction de la mèche) sur la position a priori du reflet : étroite quand l'arc commun l'impose
  readonly along?: AlongUse;    // passe 36 : reflet en RUBANS EMBOÎTÉS le long de la mèche (suit sa largeur et sa courbure) au lieu d'une lentille en travers ; absent = lentille (passes 30-35)
  readonly band?: BandUse;      // passe 32 : reflet porté par une BANDE COMMUNE au groupe (`band.ts`) ; absent = lentille propre à la mèche (passes 30-31)
}
/** Reflet le long de la mèche : `len` = demi-longueur du halo (fraction de la mèche), `kw` = largeur relative du halo, `core` = rapport cœur / halo. Position : pic Kajiya-Kay ; décalage latéral : côté éclairé. */
export interface AlongUse { readonly len: number; readonly kw: number }
export interface BandUse { readonly curve: BandCurve; readonly comb: Comb; readonly grid: BandGrid }
const q = (g: number, step: number): number => Math.round(g / step) * step;
const NL0 = 0.45;   // N·L moyen d'un point de face : le corps garde `base` à cette valeur
/** Gris du corps à la fraction u : `tonal` (dérive, racine, ombre derrière le reflet, pointe) + modelé de la coque. */
export const celTone = (C: CelSpec, u: number): number => { const m = C.nlMean ?? litMean(C.P); const n = clamp(nlAt(C.P, u), 0.1, 1); return tonal(C.M, u, !C.flat) + C.diff * contrastAt(C.M, u) * (clamp(m, 0.1, 1) - NL0 + ALONG * (n - m)); };
/** Part du modelé qui varie LE LONG de la mèche : en cel-shading les arêtes de ton courent dans le sens des mèches ; des marches en travers font des carreaux (constaté au rendu 2000 px). */
const ALONG = 0.3;

function bands(cl: Clump, C: CelSpec, ctx: PaintCtx, kind: string, u0: number, u1: number, kw: number, off: number, delta: number, inset: number): Accessory[] {
  // le corps est postérisé PUIS décalé de `delta` : toutes les couches (corps, éclairé, ombre) changent de marche à la MÊME fraction u (sinon : carreaux)
  const N = 48; const out: Accessory[] = []; const st = C.glide ?? C.step; let a = u0; let ga = q(celTone(C, u0), st);
  for (let i = 1; i <= N; i++) {
    const u = u0 + ((u1 - u0) * i) / N; const gu = q(celTone(C, u), st);
    if (gu !== ga || i === N) { out.push(...acc(ctx, kind, slice(cl, a, Math.min(1, u + 0.012), kw, off, inset), ga + delta)); a = u; ga = gu; }
  }
  return out;
}
/** Point de la mèche à la fraction u, abscisse transversale a ∈ [−1, 1] (± demi-largeur locale). */
const pt = (cl: Clump, u: number, a: number): P2 => { const f = frameAt(cl, u); return [f.p[0] + (f.n[0] * a * f.w) / 2, f.p[1] + (f.n[1] * a * f.w) / 2]; };

/** Lentille du reflet : bord haut lisse, bord bas lisse + peigne. `lens(a)` ∈ [0,1] : épaisseur relative (nulle aux extrémités). Les dents sont triangulaires, de période ≥ `minTooth` en abscisse absolue. */
function lensPoly(cl: Clump, g: () => number, uh: number, hw: number, ac: number, ar: number, teeth: number, amp: number, minTooth: number): P2[] {
  const wl = Math.max(widthAt(cl, uh), 1e-3); const a0 = clamp(ac - ar, -0.94, 0.94); const a1 = clamp(ac + ar, -0.94, 0.94); if (a1 - a0 < 0.12) return [];
  const per = Math.max((a1 - a0) / Math.max(1, teeth), (2 * minTooth) / wl); const ph = g(); const K = Math.max(10, Math.ceil(((a1 - a0) / per) * 6)); const top: P2[] = []; const bot: P2[] = [];
  for (let j = 0; j <= K; j++) {
    const a = a0 + ((a1 - a0) * j) / K; const x = (a - (a0 + a1) / 2) / ((a1 - a0) / 2); const lens = Math.max(0.18, Math.sqrt(Math.max(0, 1 - x * x)) ** 0.8);
    const fr = (((a - a0) / per + ph) % 1 + 1) % 1; const tooth = amp * hw * (fr < 0.5 ? fr * 2 : 2 - fr * 2) * (0.5 + 0.5 * lens);
    top.push(pt(cl, clamp(uh - (hw / 2) * lens, 0.01, 0.99), a)); bot.push(pt(cl, clamp(uh + (hw / 2) * lens + tooth, 0.02, 0.99), a));
  }
  return [...top, ...bot.reverse()];
}
/** Ruban de reflet le long de la mèche : de `u0` à `u1`, largeur relative `kw` (de la largeur locale), décalé de `off` (−1…1), à bouts EFFILÉS (enveloppe sin^p : nulle aux deux extrémités, donc aucun bord franc en travers). Suit la courbe et la largeur de la mèche (`frameAt`). */
function alongPoly(cl: Clump, u0: number, u1: number, kw: number, off: number, p = 0.7): P2[] {
  const L: P2[] = []; const R: P2[] = []; const n = 18;
  for (let i = 0; i <= n; i++) { const k = i / n; const u = clamp(u0 + (u1 - u0) * k, 0.01, 0.99); const f = frameAt(cl, u); const h = Math.max(0, Math.sin(Math.PI * k) ** p) * kw * f.w * 0.5; const c: P2 = [f.p[0] + f.n[0] * off * f.w * 0.5, f.p[1] + f.n[1] * off * f.w * 0.5]; L.push([c[0] + f.n[0] * h, c[1] + f.n[1] * h]); R.push([c[0] - f.n[0] * h, c[1] - f.n[1] * h]); }
  return [...L, ...R.reverse()];
}
/** Filet lumineux : trait effilé qui part de `u0`, long de `len`, large de `wid` (fraction de la largeur), à l'abscisse `a`. */
function streakPoly(cl: Clump, u0: number, len: number, a: number, wid: number): P2[] {
  const L: P2[] = []; const R: P2[] = []; const n = 10;
  for (let i = 0; i <= n; i++) { const k = i / n; const u = clamp(u0 + len * k, 0.02, 0.99); const f = frameAt(cl, u); const h = Math.max(0, wid * (1 - k) ** 0.85 * Math.min(1, k * 6 + 0.35)) * f.w * 0.5; const c: P2 = [f.p[0] + f.n[0] * a * f.w * 0.5, f.p[1] + f.n[1] * a * f.w * 0.5]; L.push([c[0] + f.n[0] * h, c[1] + f.n[1] * h]); R.push([c[0] - f.n[0] * h, c[1] - f.n[1] * h]); }
  return [...L, ...R.reverse()];
}

/** Pièces d'une mèche, de l'ombre vers la lumière : ombre de contact → corps → modelé (éclairé / ombre) → brins → halo → reflet en peigne → cœur → filets. `g` : tirage propre à la mèche (déterministe). */
export function celLayers(cl: Clump, C: CelSpec, g: () => number, ctx: PaintCtx, kind: string, inset = 0.006): Accessory[] {
  const M = C.M; const lit = litSign(cl); const out: Accessory[] = [];
  out.push(...bands(cl, C, ctx, `${kind}-band`, 0.0, 1, 1, 0, 0, inset));
  out.push(...bands(cl, C, ctx, `${kind}-lit`, 0.05, 0.9, 0.5, lit * 0.5, M.cyl, 0), ...bands(cl, C, ctx, `${kind}-lit2`, 0.1, 0.8, 0.2, lit * 0.76, M.cyl * 1.7, 0));
  out.push(...bands(cl, C, ctx, `${kind}-rim`, 0.06, 0.92, 0.3, -lit * 0.7, -(M.cyl * 0.9 + C.shadow * 0.6), 0));   // l'ombre de contact est ICI, à l'intérieur de la mèche : une bande peinte HORS du contour (1,2 × la largeur) épaississait la silhouette (asymétrie de masse +0,04, largeur +5 % mesurées en passe 31)
  for (let i = 0; i < M.fibres; i++) {
    const off = ((i + 0.5) / M.fibres) * 1.5 - 0.75 + (g() - 0.5) * 0.12; const a = 0.06 + g() * 0.25; const b = clamp(a + 0.35 + g() * 0.5, a + 0.2, 0.96); const dark = g() < 0.45;
    out.push(...acc(ctx, `${kind}-fibre`, slice(cl, a, b, 0.05, off, 0), q(celTone(C, (a + b) / 2) + (dark ? -1 : 1) * M.fibreContrast * (0.7 + 0.8 * g()), C.step)));
  }
  if (C.band) { out.push(...bandLayers(cl, C, C.band, g, ctx, kind, lit)); return out; }
  const hl = M.hl ? highlightOf(C.P, M.hlU, C.hlSpread) : null; const L = Math.max(lockLength(cl), 0.05); const hw = clamp((M.hlW * 0.38 * (M.hlLen ?? 1)) / L, 0.025, 0.2 * (M.hlLen ?? 1));   // épaisseur du reflet en H (mesurée sur 60 : 0,063 de mèches de ≈ 0,38 H) puis ramenée à la longueur de CETTE mèche
  if (hl && hl.peak >= 0.28 && widthAt(cl, hl.u) >= 0.012 && C.along) {
    const uh = hl.u; const base = celTone(C, uh); const gain = M.hlGain * clamp(0.55 + 0.75 * hl.peak, 0.55, 1.2); const A = C.along; const off = clamp(M.hlOff * lit, -(0.92 - A.kw), 0.92 - A.kw); const half = A.len * (0.8 + 0.4 * g());   // le halo (± kw) reste DANS la mèche : |off| + kw ≤ 0,92
    const span = (k: number): [number, number] => [clamp(uh - half * k, 0.03, 0.96), clamp(uh + half * k, 0.04, 0.97)];
    out.push(...acc(ctx, `${kind}-halo`, alongPoly(cl, ...span(1), A.kw, off), base + gain * 0.3));
    out.push(...acc(ctx, `${kind}-hl`, alongPoly(cl, ...span(0.72), A.kw * 0.58, off), base + gain));
    out.push(...acc(ctx, `${kind}-core`, alongPoly(cl, ...span(0.42), A.kw * 0.24, off), base + gain * 1.3));
    return out;
  }
  if (hl && hl.peak >= 0.28 && widthAt(cl, hl.u) >= 0.012) {
    const uh = hl.u; const base = celTone(C, uh); const gain = M.hlGain * clamp(0.55 + 0.75 * hl.peak, 0.55, 1.2); const off = M.hlOff * lit; const sp = C.hlSpan;
    out.push(...acc(ctx, `${kind}-halo`, lensPoly(cl, g, uh, hw * 2.2, off, Math.min(0.92, sp * 1.08), 0, 0, C.minTooth), base + gain * 0.3));
    out.push(...acc(ctx, `${kind}-hl`, lensPoly(cl, g, uh, hw, off, sp, M.teeth, M.amp, C.minTooth), base + gain));
    out.push(...acc(ctx, `${kind}-core`, lensPoly(cl, g, uh, hw * 0.42, off, sp * 0.62, Math.max(1, M.teeth - 1), M.amp * 0.8, C.minTooth), base + gain * 1.3));
    const ns = Math.min(C.streaks, Math.floor(g() * (C.streaks + 1.5)));
    for (let i = 0; i < ns; i++) { const a = off + (g() - 0.5) * 1.3; const u0 = clamp(uh + hw * (0.3 + g() * 0.6), 0.1, 0.8); const len = 0.12 + g() * 0.3; out.push(...acc(ctx, `${kind}-streak`, streakPoly(cl, u0, len, clamp(a, -0.8, 0.8), 0.1 + 0.12 * g()), celTone(C, u0 + len * 0.4) + gain * (0.38 + 0.2 * g()))); }
  }
  return out;
}
/** Seuil Kajiya-Kay en dessous duquel la tangente de la mèche ne se prête pas au reflet (reflets interrompus, observés sur 50 et 28). */
export const KK_MIN = 0.12;
/** Part de la bande commune qui tombe dans cette mèche : halo large, reflet à bord bas en peigne, cœur étroit, filets. Position, épaisseur et dents viennent de la COURBE DU GROUPE (`band.ts`), pas de la mèche ; la mèche ne décide que du gain (Kajiya-Kay à l'endroit où elle coupe la bande). */
function bandLayers(cl: Clump, C: CelSpec, B: BandUse, g: () => number, ctx: PaintCtx, kind: string, lit: number): Accessory[] {
  const out: Accessory[] = []; const ctr = bandCenterU(B.grid, B.curve); if (!ctr) return out; const kc = kkAt(C.P, ctr.u); if (kc < KK_MIN) return out;
  const M = C.M; const base = celTone(C, ctr.u); const gain = M.hlGain * contrastAt(M, ctr.u) * clamp(0.5 + 0.8 * kc, 0.55, 1.2); const comb = B.comb; const combCore: Comb = { ...comb, amp: comb.amp * 0.8 };
  const put = (suffix: string, k: number, c: Comb | undefined, gr: number): void => { for (const ring of bandPieces(B.grid, B.curve, k, c)) out.push(...acc(ctx, `${kind}-${suffix}`, ring, gr)); };
  put('halo', 2.2, undefined, base + gain * 0.3); put('hl', 1, comb, base + gain); put('core', 0.42, combCore, base + gain * 1.3);
  const L = Math.max(lockLength(cl), 0.05); const hwU = clamp(B.curve.half(ctr.s) / L, 0.01, 0.1); const ns = Math.min(C.streaks, Math.floor(g() * (C.streaks + 1.5)));
  for (let i = 0; i < ns; i++) { const a = M.hlOff * lit + (g() - 0.5) * 1.3; const u0 = clamp(ctr.u + hwU * (0.3 + g() * 0.6) * 2, 0.1, 0.8); const len = 0.12 + g() * 0.3; out.push(...acc(ctx, `${kind}-streak`, streakPoly(cl, u0, len, clamp(a, -0.8, 0.8), 0.1 + 0.12 * g()), celTone(C, u0 + len * 0.4) + gain * (0.38 + 0.2 * g()))); }
  return out;
}
/** Lumière moyenne d'une mèche (Lambert) : sert à ranger les mèches par éclairage (verification, descripteurs). */
export function litMean(P: ShadeProfile): number { let s = 0; for (const v of P.nl) s += v; return s / P.nl.length; }
export { kkAt, sm };
