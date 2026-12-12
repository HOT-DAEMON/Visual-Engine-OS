import { prng } from '../vec';
import { AXIS_U, CROWN_V, faceHalfAt, openingRing } from '../puff/puff';
import { clamp, crossings, lerp, toUVOf, type P2 } from '../puff/kit';
import type { JointModel } from '../puff/verify';
import { at, widthAt, makeClump, type Clump } from './clump';
import { FAN } from './spec';
import type { HimeSpec } from './spec';

/**
 * CONTOUR ET PAQUETS de la famille (passe 29) : tout ce qui est GÉOMÉTRIE, dans le repère (s, t) de la tête ; la matière (corps, lumière, ombre) est dans `look.ts`.
 *  - calotte : fer à cheval (dôme + jupe de tempe jusqu'à la mâchoire), ouverture du visage dont le bord haut est la frange, découpée par les FENTES en coin (la peau s'y voit, c'est de l'espace négatif) ;
 *  - frange : un paquet (ou deux) par groupe entre deux fentes, chemin en éventail (diverge en haut, converge à la pointe : mesuré sur 04 et 47) ; pointe un peu décalée dans le sens du balayage ;
 *  - rideaux : 1-3 paquets par côté, effilés en pointe, qui longent la mâchoire puis le cou (jamais sur le visage).
 */
export const toUV = toUVOf({ axisU: AXIS_U, crownV: CROWN_V });
const EDGE_MAX = 0.415;   // H
const TOOTH = [0.008, 0.02] as const;   // H : la pointe d'un paquet dépasse le bord de frange de 0,008-0,02 (dents irrégulières, pas une scie régulière)

/** Ordonnée du bord bas de la frange (sans fentes ni dents) à l'abscisse s : plat au centre, remonte vers les tempes, incliné de `bevel` (04 : biseau haut à gauche). */
export function baseEdge(S: HimeSpec, s: number): number {
  const base = openingRing({ jawT: S.jawT, hairlineT: S.fringeT }); const th = Math.abs((base[8] as P2)[0]); const tT = (base[8] as P2)[1]; const x = Math.min(Math.abs(s), th);
  return Math.min(EDGE_MAX, S.fringeT + (tT - S.fringeT) * (x / th) ** 4 + S.bevel * clamp(s, -th, th));   // plafonné : la frange touche les cils au plus (refs 04 / 47), elle ne couvre pas l'œil (trouvé par la vérification de rendu : fond enclos dans l'œil)
}
const bangHeight = (S: HimeSpec): number => S.fringeT - S.domeTop;

/** Dents : une par paquet de frange, `[s, dépassement sous le bord]`, tirées une fois par graine (mêmes valeurs pour l'ouverture ET pour la pointe du paquet). */
function teeth(S: HimeSpec): { s: number; d: number }[] {
  const g = prng(S.seed * 131 + 3); const out: { s: number; d: number }[] = [];
  for (const c of bangCenters(S)) out.push({ s: clearOfSlits(S, c.s + S.lead * c.w), d: lerp(TOOTH[0], TOOTH[1], g()) });
  return out;
}
/** Demi-largeur du cou (≈ 0,19 H, lue sur le rendu du crâne nu : 150 px pour 270 px de visage) + 0,05 : une mèche qui frôle le cou referme un creux de fond entre elle et lui (trou détecté par la vérification de rendu). */
const NECK_CLEAR = 0.24;
const CLEAR = 0.006;   // H
/** Écarte une abscisse de 0,006 H au moins du bord de toute fente (une pointe ne tombe jamais dans l'espace négatif). */
function clearOfSlits(S: HimeSpec, s: number): number { let x = s; for (const k of S.slits) { const h = k.w / 2 + CLEAR; if (Math.abs(x - k.s) < h) x = k.s + (x < k.s ? -h : h); } return x; }
/** Centres et largeurs des paquets de frange : les groupes entre fentes (et bords), `bodies` paquets par groupe. */
export function bangCenters(S: HimeSpec): { s: number; w: number; group: number }[] {
  const cuts = [-S.bangHalf, ...S.slits.map((k) => k.s), S.bangHalf].sort((a, b) => a - b); const out: { s: number; w: number; group: number }[] = [];
  for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i] as number; const b = cuts[i + 1] as number; const gw = b - a; if (gw < 0.03) continue; const k = Math.max(S.bodies, Math.ceil(gw / 0.1));   // jamais un paquet plus large que ~0,1 H (≈ 0,15 W : l'écart entre fentes mesuré)
    for (let j = 0; j < k; j++) out.push({ s: a + (gw * (j + 0.5)) / k, w: (gw / k) * (k > 1 ? 1.35 : 1.04), group: i }); }
  return out;
}

/** Ouverture du visage : flancs de `openingRing`, bord haut = frange avec fentes en coin et dents. Points triés par abscisse (le bord est une fonction de s : anneau simple). */
export function himeOpening(S: HimeSpec): P2[] {
  const base = openingRing({ jawT: S.jawT, hairlineT: S.fringeT }); const nL = 9; const th = Math.abs((base[nL - 1] as P2)[0]);
  const top: P2[] = []; for (let i = -20; i <= 20; i++) { const s = (i / 20) * th; top.push([s, baseEdge(S, s)]); }
  const Hb = bangHeight(S); const add: P2[] = [];
  for (const k of S.slits) { if (Math.abs(k.s) > th - k.w) continue; const e = baseEdge(S, k.s); const a = baseEdge(S, k.s - k.w / 2); const b = baseEdge(S, k.s + k.w / 2); add.push([k.s - k.w / 2, a], [k.s, Math.max(S.domeTop + 0.05, e - k.depth * Hb)], [k.s + k.w / 2, b]); }
  for (const d of teeth(S)) if (Math.abs(d.s) < th - 0.02) add.push([d.s, baseEdge(S, d.s) + d.d]);
  const slitSet = add.map((p) => p[0]); const kept = top.filter((p) => !slitSet.some((x) => Math.abs(x - p[0]) < 0.012));   // ne garde du maillage régulier que ce qui est loin d'un point de fente / de dent
  const sorted = [...kept, ...add].sort((p, q) => p[0] - q[0]);
  return [...base.slice(0, nL), ...sorted, ...base.slice(nL + 41)];
}

/** Moitié de contour extérieur (côté `sg`), du haut vers le bas : dôme (ellipse) puis jupe qui s'évase un peu jusqu'à la mâchoire. */
function half(S: HimeSpec, sg: 1 | -1): P2[] {
  const out: P2[] = []; const N = 24;
  for (let i = 0; i <= N; i++) { const a = (i / N) * (Math.PI / 2); out.push([sg * S.rD * Math.sin(a), S.tSide - (S.tSide - S.domeTop) * Math.cos(a)]); }
  for (let i = 1; i <= 8; i++) { const f = i / 8; out.push([sg * (S.rD + 0.025 * f), lerp(S.tSide, S.jawT, f)]); }
  return out;
}
export const himeOuter = (S: HimeSpec): P2[] => { const R = half(S, 1).reverse(); const L = half(S, -1).slice(1); return [...R, ...L]; };
const corner = (a: P2, b: P2): P2[] => { const h = clamp(0.35 * Math.hypot(b[0] - a[0], b[1] - a[1]), 0.02, 0.08); return [[lerp(a[0], b[0], 0.5), Math.max(a[1], b[1]) + h * 0.4]]; };
/** Fer à cheval. `k`, `dy` : variante réduite du contour EXTÉRIEUR seul (bandes de ton) ; l'ouverture ne bouge JAMAIS (sinon les bandes dépassent sous la frange). */
export function himeRing(S: HimeSpec, k = 1, dy = 0): P2[] {
  let outer = himeOuter(S); const op = himeOpening(S); if (k !== 1 || dy !== 0) { const cy = S.domeTop + 0.25; outer = outer.map((p) => [p[0] * k, cy + (p[1] - cy) * k + dy] as P2); }
  return [...outer, ...corner(outer[outer.length - 1] as P2, op[0] as P2), ...op, ...corner(op[op.length - 1] as P2, outer[0] as P2)];
}
/** Fond sous le visage : l'ouverture, élargie de 0,015 H, plafonnée au bord extérieur de la masse (même règle que les autres familles). */
export const himeBackingOf = (S: HimeSpec): (readonly [number, number])[] => { const ring = himeRing(S); return himeOpening(S).map((p) => { const sg = p[0] < 0 ? -1 : 1; const xs = crossings(ring, p[1]); const w = xs.length ? (sg < 0 ? -(xs[0] as number) : (xs[xs.length - 1] as number)) : null; const s = Math.abs(p[0]) + 0.015; return toUV(sg * (w === null || w <= 0 ? s : Math.min(s, Math.max(Math.abs(p[0]), w - 0.03))), p[1]); }); };
export const himeJoint = (S: HimeSpec): JointModel => ({ ring: himeRing(S), jawT: S.jawT, opening: himeOpening(S), backing: himeBackingOf(S) });

/** Paquets de la frange. Racine sur le dôme près de la raie, pointe au bord (dent comprise) ; éventail mesuré. */
export function bangClumps(S: HimeSpec): { clump: Clump; group: number; s: number }[] {
  const g = prng(S.seed * 211 + 5); const th = teeth(S); const dome = (x: number): number => S.tSide - (S.tSide - S.domeTop) * Math.sqrt(Math.max(0, 1 - (x / S.rD) ** 2));
  return bangCenters(S).map((c, i) => {
    const sg = Math.sign(c.s - S.partOff) || 1; const rootS = S.partOff + (c.s - S.partOff) * 0.35; const rootT = dome(rootS) + 0.03 + 0.02 * g();
    const tipS = (th[i] as { s: number }).s; const tipT = Math.min(EDGE_MAX + 0.008, baseEdge(S, tipS) + (th[i] as { d: number }).d - 0.004);
    const k = clamp(Math.abs(c.s - S.partOff) / S.bangHalf, 0.2, 1);
    return { group: c.group, s: c.s, clump: makeClump({ root: [rootS, rootT], tip: [tipS, tipT], fanTop: sg * FAN.top * k, fanTip: -sg * FAN.tip * k * (0.6 + 0.4 * g()), w0: c.w * 0.97, wave: 0.004 * (g() - 0.5), wavePhase: g() * 6.28, uTaper: 0.62, taperExp: 1.3, rootRamp: 0.3, rootK: 0.06 }) };
  });
}

/** Paquets des rideaux, du plus lointain au plus proche (ordre de peinture). Racine sous la jupe (recouvrement 0,07 H), longe le visage puis le cou. */
export function curtainClumps(S: HimeSpec): { clump: Clump; sg: 1 | -1; k: number }[] {
  const g = prng(S.seed * 317 + 11); const out: { clump: Clump; sg: 1 | -1; k: number }[] = [];
  ([-1, 1] as const).forEach((sg, side) => { const C = S.curtains[side] as HimeSpec['curtains'][number];
    for (let k = C.n - 1; k >= 0; k--) {
      const w = C.w * (1 - 0.1 * k); const rootS = S.rD + 0.015 - 0.475 * w - k * 0.28 * w; const rootT = S.jawT - 0.16; const tipT = Math.min(1.75, S.jawT + C.len * (1 + 0.12 * k));
      const tipS = Math.max(faceHalfAt(Math.min(1, tipT)) + 0.045 + w * 0.3, rootS + C.drift * (1 + 0.5 * k) + (g() - 0.5) * 0.03);
      const fanTop = sg * (2 + 5 * g()); const fanTip = -sg * (3 + 6 * g()); const wave = sg * C.wave * (0.7 + 0.6 * g()); const wavePhase = g() * 6.28;
      // le paquet ne doit pas couvrir la joue (bord intérieur ≥ 0,8 de la demi-largeur du visage, de la mâchoire au menton) : on l'écarte vers l'extérieur de l'écart constaté (racine et pointe ensemble, pour garder la forme)
      let dx = 0; let clump = makeClump({ root: [sg * rootS, rootT], tip: [sg * tipS, tipT], fanTop, fanTip, w0: w, wave, wavePhase, uTaper: 0.5, taperExp: 1.15, rootRamp: 0.3, rootK: 0.15, n: 28 });
      for (let it = 0; it < 5; it++) {
        let need = 0; for (let i = 8; i <= 28; i++) { const u = i / 28; const q = at(clump, u); if (q[1] < S.jawT) continue; const inner = Math.abs(q[0]) - widthAt(clump, u) / 2; need = Math.max(need, q[1] <= 1 ? 0.8 * faceHalfAt(q[1]) - inner : NECK_CLEAR - inner); }   // sous le menton : le bord intérieur reste hors du cou
        if (need <= 0) break; dx += need; clump = makeClump({ root: [sg * (rootS + dx), rootT], tip: [sg * (tipS + dx), tipT], fanTop, fanTip, w0: w, wave, wavePhase, uTaper: 0.5, taperExp: 1.15, rootRamp: 0.3, rootK: 0.15, n: 28 });
      }
      out.push({ sg, k, clump });
    } });
  return out;
}

/** CHEVEUX DERRIÈRE LE VISAGE (passe 29, trouvé par la vérification de rendu : 8 graines sur 24 laissaient un TROU de fond entre la joue et le rideau, repoussé vers l'extérieur) : par côté, une masse pleine qui va du bord du visage
 * au milieu du premier rideau, de sa naissance au menton. Sans rien changer au visage (bord = `faceHalfAt` + 0,003), elle est peinte sous les rideaux. */
export function sideBacking(S: HimeSpec): { sg: 1 | -1; ring: P2[] }[] {
  const out: { sg: 1 | -1; ring: P2[] }[] = []; const first = curtainClumps(S);
  for (const sg of [-1, 1] as const) {
    const c = first.filter((x) => x.sg === sg).sort((a, b) => a.k - b.k)[0]; if (!c) continue;
    const t0 = S.jawT - 0.12; const t1 = Math.min(1, (at(c.clump, 1) as P2)[1]); const inner: P2[] = []; const outer: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = lerp(t0, t1, i / 12); inner.push([sg * (faceHalfAt(Math.min(1, t)) - 0.012), t]); }
    for (let i = 24; i >= 0; i--) { const q = at(c.clump, i / 24); if (q[1] >= t0 && q[1] <= t1 + 1e-9) outer.push([q[0], q[1]]); }
    const ring = [...inner, ...outer]; if (ring.length >= 4) out.push({ sg, ring });
  }
  return out;
}
