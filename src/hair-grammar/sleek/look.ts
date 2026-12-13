import { prng } from '../vec';
import type { Accessory, Ribbon } from '../ribbon';
import { clamp, lerp, type P2 } from '../puff/kit';
import type { StrandMaterial } from '../strand/material';
import { celLayers, type CelSpec } from '../strand/cel';
import { at, type Clump } from '../hime/clump';
import { shadeProfile, skullOf } from '../strand/shade3d';
import { toUV, domeAt, type Lock } from './outline';
import type { SleekBuild } from './build';
import type { SleekSpec } from './spec';

/**
 * MATIÈRE DE LA FAMILLE (passe 30) : chaque mèche reçoit SA matière (`strand/material.ts` : dégradé racine → pointe, ombre derrière le reflet, modelé cylindrique, brins, reflet à bord en peigne) tirée dans les plages de la famille ;
 * ce qui change d'une mèche à l'autre : ton propre (`tint` ± 8), dérive, position du reflet, présence du reflet (`hlCover`), côté et décalage. Les reflets des mèches de frange et de couronne se placent sur UN arc commun (l'« anneau » de la calotte :
 * ligne `ring(x)` plus haute sur les côtés, comme sur la hime), chacun à l'endroit où SA mèche coupe l'arc ; ceux des rideaux se placent à la position mesurée (`hlU`).
 * Ordre de peinture (de l'arrière vers l'avant) : rideaux → couronne → frange arrière → frange avant. Les gris sont ceux de la palette de l'hôte (30 = ombre, 240 = reflet doux).
 */
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
const ctx = { toUV };
/** Arc de l'anneau (t en fonction de s) : plus HAUT sur les côtés, jamais sous le dôme + 0,05 (même règle que la hime). */
export const ringT = (S: SleekSpec, x: number): number => Math.max(domeAt(S, x) + 0.05, S.domeTop + (S.fringeT - S.domeTop) * (S.arcT - S.arcAmp * (x / S.bangHalf) ** 2));
/** Fraction u de la mèche où elle coupe l'arc de l'anneau ; null si elle ne le coupe pas. L'arc donne la position A PRIORI commune à toutes les mèches de la calotte (une bande continue) ; Kajiya-Kay l'affine et la valide (`strand/shade3d.ts`). */
function uOnArc(S: SleekSpec, cl: Clump): number | null {
  let prev = 0; let pu = 0;
  for (let i = 0; i <= 60; i++) { const u = i / 60; const p = at(cl, u); const d = p[1] - ringT(S, p[0]); if (i > 0 && prev < 0 && d >= 0) return lerp(pu, u, -prev / (d - prev)); prev = d; pu = u; }
  return null;
}
function materialFor(S: SleekSpec, g: () => number, hlU: number | null, side: 1 | -1): StrandMaterial {
  const m = S.mat; const hl = hlU !== null && g() < m.hlCover;
  return { base: m.base, drift: m.drift * (0.6 + 0.8 * g()), rootAO: m.rootAO, tipShade: m.tipShade, tint: (g() - 0.5) * 16, hl, hlU: hlU ?? 0.4, hlW: m.hlW * (0.85 + 0.3 * g()), hlGain: m.hlGain * (0.85 + 0.3 * g()), hlOff: m.hlOff * (0.6 + 0.8 * g()),
    teeth: Math.max(1, m.teeth + Math.round((g() - 0.5) * 2)), amp: m.amp, trough: m.trough, troughAfter: m.troughAfter, recovery: m.recovery, cyl: m.cyl, fibres: m.fibres, fibreContrast: m.fibreContrast * (side || 1) ** 2 };
}
function lockAcc(S: SleekSpec, L: Lock, g: () => number, kind: string, onArc: boolean): Accessory[] {
  // passe 31 : la position du reflet n'est plus posée (arc ou tirage) mais DÉDUITE de la géométrie (Kajiya-Kay sur la coque du crâne, `strand/shade3d.ts`) ; `hlU` ne sert plus que d'a priori mesuré (60 : 0,19-0,57)
  const arc = onArc ? uOnArc(S, L.clump) : null; const prior = arc ?? clamp(S.mat.hlU + (g() - 0.5) * 2 * S.mat.spread, 0.2, 0.6); const M = materialFor(S, g, prior, L.sg);
  const C: CelSpec = { M, P: shadeProfile(skullOf(S), L.clump), diff: S.mat.diff, step: 8, hlSpan: onArc ? 0.86 : 0.8, streaks: S.mat.streaks, shadow: S.mat.shadow, minTooth: 0.006, hlSpread: arc === null ? 0.3 : 0.12 };
  return celLayers(L.clump, C, g, ctx, kind, 0.006);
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
  for (let j = 0; j <= 14; j++) { const f = j / 14; const [u, v] = toUV(S.partOff + 0.009 * (j % 2 ? 1 : -1), lerp(S.domeTop + 0.2, S.domeTop + 0.035, f)); p.push([r4(u), r4(v), 0.011]); gr.push(j % 2 ? 150 : 70); }
  return [{ id: first, role: 'hair', p, g: gr }];
}

export interface SleekLook { readonly accessories: Accessory[]; readonly ribbons: Ribbon[] }
export function sleekLook(B: SleekBuild): SleekLook {
  const S = B.S; const g = prng(S.seed * 401 + 31); const acc: Accessory[] = [];
  for (const c of B.curt) acc.push(...lockAcc(S, c, g, 'curtain', false));
  for (const c of B.crown) acc.push(...lockAcc(S, c, g, 'crown', true));
  for (const b of B.bang.filter((x) => x.layer === 1)) acc.push(...lockAcc(S, b, g, 'bang-back', true));
  for (const b of B.bang.filter((x) => x.layer === 0)) acc.push(...lockAcc(S, b, g, 'bang', true));
  const ribbons = [...part(S, 0)]; ribbons.push(...wisps(S, g, ribbons.length));
  return { accessories: acc, ribbons };
}
