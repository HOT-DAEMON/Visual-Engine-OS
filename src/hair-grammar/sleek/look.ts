import { strayRibbons } from './strays';
import { prng } from '../vec';
import type { Accessory, Ribbon } from '../ribbon';
import { clamp, lerp, type P2 } from '../puff/kit';
import type { StrandMaterial } from '../strand/material';
import { celLayers, type CelSpec } from '../strand/cel';
import { at, type Clump } from '../hime/clump';
import { highlightOf, kkAt, shadeProfile, skullOf, type ShadeProfile } from '../strand/shade3d';
import { bandCenterU, bandGrid, fitCurve, groupEnvelope, type BandCurve, type Comb } from '../strand/band';
import { KK_MIN } from '../strand/cel';
import { toUV, domeAt, type Lock } from './outline';
import { castOnto, paintedOf, type Painted } from './cast';
import type { SleekBuild } from './build';
import type { SleekSpec } from './spec';
import { smoothNoise } from './rough';
import { skinCastOnto } from './skin-cast';
import { capGlow } from './glow';

/**
 * MATIÈRE DE LA FAMILLE (passe 30) : chaque mèche reçoit SA matière (`strand/material.ts` : dégradé racine → pointe, ombre derrière le reflet, modelé cylindrique, brins, reflet à bord en peigne) tirée dans les plages de la famille ;
 * ce qui change d'une mèche à l'autre : ton propre (`tint` ± 8), dérive, position du reflet, présence du reflet (`hlCover`), côté et décalage. Les reflets des mèches de frange et de couronne se placent sur UN arc commun (l'« anneau » de la calotte :
 * ligne `ring(x)` plus haute sur les côtés, comme sur la hime), chacun à l'endroit où SA mèche coupe l'arc ; ceux des rideaux se placent à la position mesurée (`hlU`).
 * Ordre de peinture (de l'arrière vers l'avant) : rideaux → couronne → frange arrière → frange avant. Les gris sont ceux de la palette de l'hôte (30 = ombre, 240 = reflet doux).
 */
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
const ctx = { toUV };
const ctxCrisp = { toUV, crisp: true };   // passe 42
const WAVY_GLIDE = 1.7;   // gris par marche le long de la mèche (milieu de 1,2-2,2)
/** Arc de l'anneau (t en fonction de s) : plus HAUT sur les côtés, jamais sous le dôme + 0,05 (même règle que la hime). */
export const ringT = (S: SleekSpec, x: number): number => Math.max(domeAt(S, x) + 0.05, S.domeTop + (S.fringeT - S.domeTop) * (S.arcT - S.arcAmp * (x / S.bangHalf) ** 2));
/** Fraction u de la mèche où elle coupe l'arc de l'anneau ; null si elle ne le coupe pas. L'arc donne la position A PRIORI commune à toutes les mèches de la calotte (une bande continue) ; Kajiya-Kay l'affine et la valide (`strand/shade3d.ts`). */
function uOnArc(S: SleekSpec, cl: Clump): number | null {
  let prev = 0; let pu = 0;
  for (let i = 0; i <= 60; i++) { const u = i / 60; const p = at(cl, u); const d = p[1] - ringT(S, p[0]); if (i > 0 && prev < 0 && d >= 0) return lerp(pu, u, -prev / (d - prev)); prev = d; pu = u; }
  return null;
}
function materialFor(S: SleekSpec, g: () => number, hlU: number | null, side: 1 | -1, banded = false, plane = 0, gk = 1): StrandMaterial {   // passe 39 : `gk` = gain du reflet propre au paquet (aucun tirage de plus)
  const m = S.mat; const hl = hlU !== null && (banded || g() < m.hlCover);   // en bande commune, la présence du reflet est décidée par le groupe (enveloppe) et la mèche (Kajiya-Kay), plus par un tirage
  return { base: m.base - (m.depth ?? S.p39?.depth.plane ?? 0) * plane, cgrow: m.cgrow, hlLen: m.hlLen, drift: m.drift * (0.6 + 0.8 * g()), rootAO: m.rootAO, tipShade: m.tipShade, tint: (g() - 0.5) * 16, hl, hlU: hlU ?? 0.4, hlW: m.hlW * (0.85 + 0.3 * g()), hlGain: m.hlGain * (0.85 + 0.3 * g()) * gk, hlOff: m.hlOff * (0.6 + 0.8 * g()),
    teeth: Math.max(1, m.teeth + Math.round((g() - 0.5) * 2)), amp: m.amp, trough: m.trough, troughAfter: m.troughAfter, recovery: m.recovery, cyl: m.cyl, fibres: m.fibres, fibreContrast: m.fibreContrast * (side || 1) ** 2 };
}
/** Profondeur de plan d'une mèche (0 = devant, 1 = le plus au fond) : rideaux 1, couronne et frange arrière 0,6, frange avant 0. Sert à `MatSpec.depth` (passe 33) ; sans `depth`, aucun effet. */
const planeOf = (kind: string): number => (kind === 'curtain' ? 1 : kind === 'bang' ? 0 : 0.6);
const PROFILES = new WeakMap<Lock, ShadeProfile>();
/** Profil d'éclairage d'une mèche (Lambert + Kajiya-Kay sur la coque du crâne), calculé une seule fois : l'ajustement de la bande et la peinture le partagent. */
const profileOf = (S: SleekSpec, L: Lock): ShadeProfile => { let p = PROFILES.get(L); if (!p) { p = shadeProfile(skullOf(S), L.clump); PROFILES.set(L, p); } return p; };

/** Bande de reflet d'un groupe (`strand/band.ts`) : courbe centrale ajustée sur les pics Kajiya-Kay des mèches du groupe, demi-épaisseur modulée par l'enveloppe du groupe, peigne en abscisse s. */
interface GroupBand { readonly curve: BandCurve; readonly comb: Comb }
function fitBand(S: SleekSpec, locks: readonly Lock[], prior: (L: Lock) => number | null, spread: number, deg: 0 | 1 | 2, fallback: (s: number) => number, half: (s: number) => number, seedPhase: number, tol: number, wob?: (s: number) => number): GroupBand {   // passe 39 : `wob` = ondulation lente de la bande (écart à l'arc), absent = bande de la passe 38
  const pts: { s: number; t: number; w: number }[] = [];
  for (const L of locks) { const u0 = prior(L); if (u0 === null) continue; const h = highlightOf(profileOf(S, L), u0, spread); if (h.peak < KK_MIN) continue; const q = at(L.clump, h.u); pts.push({ s: q[0], t: q[1], w: h.peak }); }
  const fit = fitCurve(pts, deg) ?? (pts.length >= 1 && deg === 0 ? ((): ((s: number) => number) => { const m = pts.reduce((a, p) => a + p.t, 0) / pts.length; return () => m; })() : null);
  const t = fit ? (s: number): number => clamp(fit(s) + (wob ? wob(s) : 0), fallback(s) - tol, fallback(s) + tol) : fallback;   // l'ajustement ne s'écarte jamais de l'arc de repli de plus de `tol` (un ajustement aberrant = un reflet hors de la mèche)
  return { curve: { t, half }, comb: { amp: S.mat.amp, period: Math.max(0.014, 0.1 / Math.max(1, S.mat.teeth)), phase: seedPhase } };
}
function lockAcc(S: SleekSpec, L: Lock, g: () => number, kind: string, onArc: boolean, band?: GroupBand, gk = 1): Accessory[] {
  // passe 31 : la position du reflet n'est plus posée (arc ou tirage) mais DÉDUITE de la géométrie (Kajiya-Kay sur la coque du crâne, `strand/shade3d.ts`) ; `hlU` ne sert plus que d'a priori mesuré (60 : 0,19-0,57)
  // passe 32 : si le groupe a une bande commune, la mèche n'en reçoit que sa part (`strand/band.ts`) ; sinon (rejeu des passes 30-31) lentille propre à la mèche
  if (band) {
    const grid = bandGrid(L.clump); const P = profileOf(S, L); const ctr = bandCenterU(grid, band.curve); const on = !!ctr && kkAt(P, ctr.u) >= KK_MIN;
    const M = materialFor(S, g, on && ctr ? ctr.u : null, L.sg, true, planeOf(kind), gk);
    const C: CelSpec = { M, P, diff: S.mat.diff, step: S.finish?.step ?? S.mat.step ?? 8, ...(S.crisp && S.finish?.smooth ? { glide: S.finish.smooth.glide } : {}), hlSpan: 1, streaks: S.mat.streaks, shadow: S.mat.shadow, minTooth: 0.006, hlSpread: 0.12, band: { curve: band.curve, comb: band.comb, grid } };
    return celLayers(L.clump, C, g, S.crisp ? ctxCrisp : ctx, kind, 0.006);
  }
  const arc = onArc ? uOnArc(S, L.clump) : null; const prior = arc ?? clamp(S.mat.hlU + (g() - 0.5) * 2 * S.mat.spread, 0.2, 0.6); const M = materialFor(S, g, prior, L.sg, false, planeOf(kind), gk);
  const fin = S.finish && kind === 'curtain' ? { len: S.finish.len, kw: S.finish.kw } : undefined;   // passe 37 : les rideaux (pas la calotte) ont un reflet en rubans qui suit la mèche
  const sm = S.finish?.smooth; const wavyGlide = !sm && S.crisp && S.wavy ? { glide: WAVY_GLIDE } : {};   // passe 42 : les ondulés n'ont pas de `finish` ; leur modelé glisse aussi (valeur DÉDUITE, milieu de la plage des autres familles : `SLEEK_RANGES.finGlide`)   // passe 38 : modelé continu — ton qui glisse le long de la mèche (partout) et pas de creux derrière un reflet en ruban (rideaux seulement : la calotte garde son reflet transversal mesuré)
  const C: CelSpec = { M, P: profileOf(S, L), diff: S.mat.diff, step: S.finish?.step ?? S.mat.step ?? 8, ...(sm ? { glide: sm.glide, ...(kind === 'curtain' ? { flat: true } : {}) } : wavyGlide), along: S.mat.along ?? fin, hlSpan: S.wavy ? 0.3 : onArc ? 0.86 : 0.8, streaks: S.mat.streaks, shadow: S.mat.shadow, minTooth: 0.006, hlSpread: arc === null ? 0.3 : 0.12 };
  return celLayers(L.clump, C, g, S.crisp ? ctxCrisp : ctx, kind, 0.006);
}

/** Mèches folles : courtes, effilées jusqu'à une pointe, qui quittent le contour en tangente (jamais d'antenne dressée). Largeur 0,0085 → 0,0015 H. */
function wisps(S: SleekSpec, g: () => number, first: number): Ribbon[] {
  const out: Ribbon[] = [];
  for (let i = 0; i < S.wisps; i++) {
    const sg: 1 | -1 = i % 2 ? 1 : -1; const a = lerp(0.35, 1.4, g()); const E: P2 = [S.rD * Math.sin(a), S.tSide - (S.tSide - S.domeTop) * Math.cos(a)]; let tx = S.rD * Math.cos(a); let ty = (S.tSide - S.domeTop) * Math.sin(a); const m = Math.hypot(tx, ty); tx /= m; ty /= m;
    const len = lerp(0.05, 0.13, g()); const bend = (g() < 0.5 ? 1 : -1) * 0.025; const pts: [number, number, number][] = []; const gr: number[] = [];
    for (let j = 0; j <= 8; j++) { const u = j / 8; const off = -0.01 + bend * u * u; const [uu, vv] = toUV(sg * (E[0] + tx * len * u + ty * off), E[1] + ty * len * u - tx * off); pts.push([r4(uu), r4(vv), r4(Math.max(0.0015, 0.0085 * (1 - u) ** 0.8))]); gr.push(Math.round(lerp(86, 140, u))); }
    out.push({ id: first + out.length, role: 'hair', p: pts, g: gr });
  }
  return out;
}
/** Raie : trait en dents de scie court (comme les autres familles) + une mèche fine par côté qui s'écarte de la raie vers la frange. */
function part(S: SleekSpec, first: number): Ribbon[] {
  const p: [number, number, number][] = []; const gr: number[] = [];
  if (S.sweep) {   // raie d'une coiffure à frange rideau : un trait sombre fin, effilé vers le front, légèrement courbe (06 : la raie est une ligne d'ombre, pas une dent de scie)
    const t0 = S.domeTop + 0.02; const t1 = Math.max(t0 + 0.08, S.sweep.open - 0.03);
    for (let j = 0; j <= 14; j++) { const f = j / 14; const [u, v] = toUV(S.partOff + 0.006 * Math.sin(f * 3.1 + S.seed), lerp(t0, t1, f)); p.push([r4(u), r4(v), r4(0.0095 * (1 - 0.7 * f))]); gr.push(Math.round(lerp(34, 60, f))); }
    return [{ id: first, role: 'hair', p, g: gr }];
  }
  for (let j = 0; j <= 14; j++) { const f = j / 14; const [u, v] = toUV(S.partOff + 0.009 * (j % 2 ? 1 : -1), lerp(S.domeTop + 0.2, S.domeTop + 0.035, f)); p.push([r4(u), r4(v), 0.011]); gr.push(j % 2 ? 150 : 70); }
  return [{ id: first, role: 'hair', p, g: gr }];
}

export interface SleekLook { readonly accessories: Accessory[]; readonly ribbons: Ribbon[] }
/** Bandes communes d'une graine : une pour la calotte (couronne + frange arrière + frange avant : un seul « anneau » qui traverse les couches), une par côté pour les rideaux. Flux aléatoire à part (`seed × 401 + 77`) : ne perturbe pas celui des mèches. */
export function sleekBands(B: SleekBuild): { readonly cap: GroupBand; readonly side: readonly [GroupBand, GroupBand] } {
  const S = B.S; const h0 = (S.mat.hlW * 0.38) / 2; const cap = [...B.crown, ...B.bang]; const CR = S.p39?.cap; const env = CR ? groupEnvelope(S.seed * 31 + 7, CR.cover, (2 * S.rD) / CR.clusters, 0.5) : groupEnvelope(S.seed * 31 + 7, Math.min(0.97, S.mat.hlCover * 0.92), 0.24, 0.6);   // passe 39 : paquets de reflets séparés par des vides (mesuré sur 60 : ~40 fragments, écarts cv 0,97), plus un anneau presque continu
  const wm = CR ? smoothNoise(S.seed * 53 + 3, (1.6 * S.rD) / CR.clusters) : null; const wob = CR ? smoothNoise(S.seed * 59 + 11, 0.55) : null;   // largeur (cv mesuré 0,69) et écart lent à l'arc
  const phase = ((S.seed * 0.6180339887) % 1 + 1) % 1;
  const capBand = fitBand(S, cap, (L) => uOnArc(S, L.clump), 0.12, 2, (s) => ringT(S, s), (s) => h0 * 1.25 * (1 - 0.3 * (s / S.rD) ** 2) * env(s) ** 0.6 * (wm && CR ? clamp(1 + CR.widthCv * wm(s), 0.3, 2) : 1), phase, 0.08, wob && CR ? (s) => CR.wobble * wob(s) : undefined);   // env^0,6 : épaisseur maximale au milieu du groupe, bouts effilés en lentille
  const side = ([-1, 1] as const).map((sg) => {
    const ls = B.curt.filter((c) => c.sg === sg); const mid = S.tSide + 0.1; const lo = Math.min(...ls.map((c) => Math.abs(c.s)), 1); const hi = Math.max(...ls.map((c) => Math.abs(c.s)), 0);
    const edge = (s: number): number => { const a = Math.abs(s); const k = Math.min((a - lo + 0.06) / 0.06, (hi + 0.06 - a) / 0.06); const v = clamp(k, 0, 1); return v * v * (3 - 2 * v); };   // la bande s'éteint aux bords du groupe (0,06 H)
    // degré 0 : les rideaux sont des mèches presque droites, leur terme Kajiya-Kay est quasi constant le long de la mèche et son maximum tombe n'importe où (mesuré : 0,30 à 0,67 d'une couche à l'autre) ; une droite ajustée sur ces maxima part en diagonale et ne rencontre qu'UNE mèche
    return fitBand(S, ls, () => clamp(S.mat.hlU, 0.2, 0.6), 0.3, 0, () => mid, (s) => h0 * 1.15 * edge(s), (phase + 0.37 * (sg + 1)) % 1, 0.18);
  }) as [GroupBand, GroupBand];
  return { cap: capBand, side };
}
export function sleekLook(B: SleekBuild): SleekLook {
  const S = B.S; const g = prng(S.seed * 401 + 31); const acc: Accessory[] = []; const bd = S.mat.legacyLens ? null : sleekBands(B);
  // passe 34 : ombre portée (`S.mat.cast`, cast.ts). Émise AVANT les pièces de la mèche (dessous) et sans tirer dans `g` : sans `cast`, mêmes pièces, mêmes octets qu'avant.
  const C = S.mat.cast ?? S.p39?.depth.cast; const painted: Painted[] = []; const SK = S.p39?.depth.skin; const openUV: P2[] = SK ? B.op.map((p) => toUV(p[0], p[1]) as P2).map((p) => [r4(p[0]), r4(p[1])] as P2) : []; const gainN = S.p39 ? smoothNoise(S.seed * 61 + 17, 0.4) : null;
  const lay = (L: Lock, kind: string, shine: boolean, band: GroupBand | undefined): void => { if (C || SK) { const own = paintedOf(L); if (own) { if (C) acc.push(...castOnto(C, kind, own, painted)); if (SK && (kind === 'bang' || (kind === 'curtain' && (L as Lock & { k?: number }).k === 0))) acc.push(...skinCastOnto(SK, kind, own, openUV)); painted.push(own); } } acc.push(...lockAcc(S, L, g, kind, shine, band, gainN && S.p39 ? clamp(1 + S.p39.cap.gainCv * gainN(L.s), 0.5, 1.6) : 1)); };   // passe 39 : ombre sur la peau (frange avant, premier rideau) avant les pièces de la mèche, donc dessous
  for (const c of B.fork) lay(c, 'curtain', false, undefined);   // passe 38 : sous-mèches de la retombée fourchue, peintes DERRIÈRE leur mère : la racine reste cachée, seule la partie qui diverge dépasse (peintes devant, la racine se lisait comme une gousse collée)
  for (const c of B.curt) lay(c, 'curtain', false, S.wavy || S.finish ? undefined : bd?.side[c.sg < 0 ? 0 : 1]);   // passe 33 : sur des mèches ondulées, une bande de reflet RECTILIGNE à travers le groupe est un autocollant (constaté au rendu) :
  for (const c of B.crown) lay(c, 'crown', !S.wavy, S.wavy ? undefined : bd?.cap);
  for (const b of B.bang.filter((x) => x.layer === 1)) { for (const k of B.kids.filter((q) => q.mother === b)) lay(k, 'bang-back', !S.wavy, S.wavy ? undefined : bd?.cap); lay(b, 'bang-back', !S.wavy, S.wavy ? undefined : bd?.cap); }   // passe 45 : sous-mèches peintes DERRIÈRE leur mère
  for (const b of B.bang.filter((x) => x.layer === 0)) { for (const k of B.kids.filter((q) => q.mother === b)) lay(k, 'bang', !S.wavy, S.wavy ? undefined : bd?.cap); lay(b, 'bang', !S.wavy, S.wavy ? undefined : bd?.cap); }
  if (bd && S.glow && !S.wavy) acc.push(...capGlow(B, bd.cap.curve));   // passe 44 : halo des fragments de reflet de calotte, PAR-DESSUS les mèches (semi-transparent)
  const ribbons = [...part(S, 0)]; ribbons.push(...wisps(S, g, ribbons.length)); if (S.strays) ribbons.push(...strayRibbons(S, B.curt, ribbons.length, [...B.crown, ...B.bang]));   // passe 35 : flux propre à `strays` (aucun tirage dans `g`)
  return { accessories: acc, ribbons };
}
