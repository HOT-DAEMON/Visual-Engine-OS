import { prng } from '../vec';
import type { Accessory, Ribbon } from '../ribbon';
import { clamp, lerp, type P2 } from '../puff/kit';
import { at, slice, type Clump } from './clump';
import { toUV, bangClumps, curtainClumps } from './outline';
import { HIME_MEASURED } from './refs';
import type { HimeSpec } from './spec';

/**
 * MATIÈRE DE LA FAMILLE (passe 29) : ce qui fait qu'un paquet a du VOLUME et pas seulement un contour. Chaque paquet est peint en COUCHES POSTÉRISÉES (cel-shading), de l'ombre vers la lumière, toutes
 * dérivées de la MÊME géométrie (`slice` du paquet, jamais un calque figé) et toutes dans la palette de teinte de l'hôte (`gray` → couleur des cheveux) :
 *   encre (masse pleine, le CONTOUR) → corps (retrait de 0,007 H : l'encre reste en liseré) → rainures entre brins (plus sombres) → lumière latérale (côté de la source, haut-gauche) → brins clairs
 *   → OMBRE DE POINTE (tiers bas plus sombre : mesuré sur 04 et 47, `HIME_MEASURED.tipShade`) → REFLET (bande qui suit l'arc de la calotte, fragmentée par paquet : mesuré sur 04) → cœur spéculaire.
 * Niveaux de gris (palette de l'hôte : 30 = ombre, 240 = reflet doux) : corps 74, rainure 52, lumière 118, brin 98, reflet 176, cœur 214. Variation par paquet ±8 (pas d'effet « décalque »).
 */
export const GRAY = { body: 74, groove: 52, light: 118, strand: 98, sheen: 160, core: 172 } as const;
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
const acc = (kind: string, ring: readonly P2[], gray: number): Accessory[] => (ring.length < 3 ? [] : [{ kind, ring: ring.map((p) => toUV(p[0], p[1])).map(([u, v]) => [r4(u), r4(v)] as const), gray: Math.round(clamp(gray, 25, 235)) }]);
const INSET = 0.007;   // H : liseré d'encre qui reste autour du corps (le contour de la mèche)

/** Pièces d'un paquet, de l'ombre vers la lumière. `lit` : le côté de la source (+1 = normale positive). `tipU` : début de l'ombre de pointe. */
function clumpLayers(cl: Clump, g: () => number, lit: number, shade: number, kind: string, tipU = 0.7, u0 = 0.1, uL = u0 + 0.04): Accessory[] {
  const v = Math.round((g() - 0.5) * 16); const body = GRAY.body + v; const out: Accessory[] = [];
  out.push(...acc(`${kind}-body`, slice(cl, u0, 1, 1, 0, INSET), body));
  for (const [off, kw, a, b] of [[-lit * 0.5, 0.07, uL + 0.02, 0.96], [lit * 0.05, 0.06, uL, 0.9]] as const) out.push(...acc(`${kind}-groove`, slice(cl, a, b, kw, off, 0), GRAY.groove + v));   // rainures entre brins
  out.push(...acc(`${kind}-light`, slice(cl, uL, 0.74, 0.36, lit * 0.5, 0), GRAY.light + v));                                                                                                  // lumière latérale
  out.push(...acc(`${kind}-strand`, slice(cl, uL, 0.9, 0.05, lit * 0.15, 0), GRAY.strand + v));
  out.push(...acc(`${kind}-tip`, slice(cl, tipU, 1, 1, 0, INSET), body + shade * 150));                                                                                                           // ombre de pointe
  return out;
}

/** Position u (0-1) sur le chemin du paquet où l'ordonnée vaut `t` ; null si le paquet ne passe pas par `t`. */
function uAtT(cl: Clump, t: number): number | null { for (let i = 0; i < 60; i++) { const u = i / 59; if ((at(cl, u) as P2)[1] >= t) return u; } return null; }

/** REFLET : bande qui suit l'arc de la calotte (ligne `glossT − ringAmp × x²`, plus HAUTE sur les côtés : relevé de 04, composantes brunes), coupée en un fragment par paquet. */
function sheen(S: HimeSpec, bang: ReturnType<typeof bangClumps>, g: () => number): Accessory[] {
  const out: Accessory[] = []; const Hb = S.fringeT - S.domeTop; const [hLo, hHi] = HIME_MEASURED.glossH;
  for (const b of bang) {
    if (g() > S.glossCover) continue; const x = (b.s - S.partOff) / S.bangHalf; const tg = clamp(S.glossT - S.ringAmp * x * x + (g() - 0.5) * 0.06, 0.1, 0.6);
    const u = uAtT(b.clump, S.domeTop + Hb * tg); if (u === null) continue; const dh = lerp(hLo, hHi, g()); const du = clamp(dh / b.clump.len, 0.06, 0.3);
    out.push(...acc('sheen', slice(b.clump, u - du / 2, u + du / 2, 0.5 + 0.3 * g(), 0.15, 0), GRAY.sheen - 14), ...acc('core', slice(b.clump, u - du * 0.3, u + du * 0.3, 0.24, 0.2, 0), GRAY.core));
  }
  return out;
}

const domeT = (S: HimeSpec, x: number): number => S.tSide - (S.tSide - S.domeTop) * Math.sqrt(Math.max(0, 1 - (x / S.rD) ** 2));
/** Fragment de bande le long d'une courbe `f(x)` entre `x0` et `x1`, d'épaisseur 0 → h → 0 (fuseau) : le reflet de l'anneau sur les côtés de la calotte. */
function band(f: (x: number) => number, x0: number, x1: number, h: number): P2[] {
  const N = 14; const up: P2[] = []; const dn: P2[] = []; for (let i = 0; i <= N; i++) { const x = lerp(x0, x1, i / N); const k = Math.sin(Math.PI * (i / N)) ** 0.7; up.push([x, f(x) - (h * k) / 2]); dn.push([x, f(x) + (h * k) / 2]); }
  return [...up, ...dn.reverse()];
}
/** VOLUME DE LA CALOTTE : (1) l'ANNEAU de reflet qui continue sur les côtés la ligne mesurée dans la frange (même courbe, plus HAUTE sur les côtés, coupée en 2 fragments par côté) ; (2) un liseré de lumière sur le haut-gauche du crâne (source haut-gauche) ;
 * (3) une ombre sur le bas du côté droit. Sans eux, la calotte est une masse d'encre plate (relevé du premier rendu de la passe 29). */
function domeLook(S: HimeSpec, g: () => number): Accessory[] {
  const out: Accessory[] = []; const Hb = S.fringeT - S.domeTop; const X = S.rD * 0.9; const ring = (x: number): number => Math.max(domeT(S, x) + 0.05, S.domeTop + Hb * (S.glossT - S.ringAmp * (x / S.bangHalf) ** 2));
  for (const sg of [-1, 1] as const) {
    const a = S.bangHalf * 0.85; const cut = lerp(a, X, 0.45 + 0.15 * g());
    out.push(...acc('ring', band((x) => ring(sg * x), sg > 0 ? a : a, cut - 0.02, 0.034).map((p) => [sg * p[0], p[1]] as P2), GRAY.sheen - 28), ...acc('ring', band((x) => ring(sg * x), cut + 0.03, X, 0.028).map((p) => [sg * p[0], p[1]] as P2), GRAY.sheen - 44));
    out.push(...acc('ring-core', band((x) => ring(sg * x), a + 0.04, cut - 0.05, 0.014).map((p) => [sg * p[0], p[1]] as P2), GRAY.core - 20));
  }
  const rim: P2[] = []; const rimIn: P2[] = []; for (let i = 0; i <= 16; i++) { const a = lerp(-1.25, -0.15, i / 16); const k = Math.sin(Math.PI * (i / 16)) ** 0.8; const E: P2 = [S.rD * Math.sin(a), S.tSide - (S.tSide - S.domeTop) * Math.cos(a)]; rim.push([E[0] * 0.985, E[1] + 0.012]); rimIn.push([E[0] * (0.985 - 0.07 * k), E[1] + 0.012 + 0.04 * k]); }
  out.push(...acc('rim', [...rim, ...rimIn.reverse()], GRAY.light + 6));
  return out;
}
/** Mèches folles : peu, COURTES, qui longent le contour (tangentes) au lieu de se dresser (le premier rendu les montrait en antennes). */
function wisps(S: HimeSpec, g: () => number, first: number): Ribbon[] {
  const out: Ribbon[] = [];
  for (let i = 0; i < 6; i++) {
    const sg: 1 | -1 = i % 2 ? 1 : -1; const a = lerp(0.45, 1.35, g()); const E: P2 = [S.rD * Math.sin(a), S.tSide - (S.tSide - S.domeTop) * Math.cos(a)]; let tx = S.rD * Math.cos(a); let ty = (S.tSide - S.domeTop) * Math.sin(a); const m = Math.hypot(tx, ty); tx /= m; ty /= m; const len = lerp(0.05, 0.11, g()); const bend = (g() < 0.5 ? 1 : -1) * 0.02;
    const pts: [number, number, number][] = []; const gr: number[] = []; for (let j = 0; j <= 8; j++) { const u = j / 8; pts.push([sg * (E[0] + tx * len * u + ty * (-0.012 + bend + 0.03 * u * u)), E[1] + ty * len * u - tx * (-0.012 + bend + 0.03 * u * u), 0.0085 * (1 - 0.6 * u)]); gr.push(lerp(90, 150, u)); }
    out.push(rib(first + out.length, pts, gr));
  }
  return out;
}

export interface Look { readonly accessories: Accessory[]; readonly ribbons: Ribbon[] }
const rib = (id: number, pts: readonly (readonly [number, number, number])[], gray: readonly number[]): Ribbon => ({ id, role: 'hair', p: pts.map(([s, t, w]) => { const [u, v] = toUV(s, t); return [r4(u), r4(v), r4(w)] as const; }), g: gray.map((x) => Math.round(clamp(x, 25, 215))) });

/** Rubans (traits à dégradé) : raie, mèches de la calotte du centre vers la jupe (naissent au-dessus de la frange), mèches folles qui quittent le contour. Les brins DANS les paquets sont des pièces (couches ci-dessus). */
function lines(S: HimeSpec, g: () => number): Ribbon[] {
  const out: Ribbon[] = []; const part: [number, number, number][] = []; const pg: number[] = [];
  for (let j = 0; j <= 14; j++) { const f = j / 14; part.push([S.partOff + 0.011 * (j % 2 ? 1 : -1), lerp(S.domeTop + 0.04, S.domeTop + 0.2, 1 - f), 0.012]); pg.push(j % 2 ? 150 : 70); }
  out.push(rib(0, part, pg));
  for (const sg of [-1, 1] as const) for (let i = 0; i < 9; i++) {
    const f = (i + 0.5) / 9; const a: P2 = [S.partOff + sg * lerp(0.012, 0.06, f), S.domeTop + 0.03 + 0.02 * g()]; const e: P2 = [sg * S.rD * lerp(0.62, 0.97, f), lerp(S.tSide, S.jawT - 0.02, f * f)]; const c: P2 = [sg * S.rD * lerp(0.3, 0.8, f), S.domeTop + 0.02 + 0.05 * g()];
    const pts: [number, number, number][] = []; const gr: number[] = []; for (let j = 0; j <= 18; j++) { const u = j / 18; const q: P2 = [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * c[0] + u * u * e[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * c[1] + u * u * e[1]]; pts.push([q[0], q[1], 0.011 + 0.005 * Math.sin(Math.PI * u)]); gr.push(lerp(150, 78, u) + (i % 2 ? 16 : -8)); }
    out.push(rib(out.length, pts, gr));
  }
  out.push(...wisps(S, g, out.length));
  return out;
}

export function himeLook(S: HimeSpec): Look {
  const g = prng(S.seed * 401 + 7); const bang = bangClumps(S); const curt = curtainClumps(S); const acc2: Accessory[] = []; const LIT = 1;
  for (const c of curt) {   // rideaux d'abord (derrière), du plus lointain au plus proche ; le premier de chaque côté porte le reflet long
    acc2.push(...clumpLayers(c.clump, g, LIT, S.shade, 'curtain', 0.66, 0.1));
    if (c.k === 0) acc2.push(...acc('sheen', slice(c.clump, 0.12, 0.52, 0.3, 0.42, 0), GRAY.sheen - 20), ...acc('sheen', slice(c.clump, 0.62, 0.78, 0.26, 0.42, 0), GRAY.sheen - 40));
  }
  acc2.push(...domeLook(S, g));
  for (const b of bang) acc2.push(...clumpLayers(b.clump, g, LIT, S.shade, 'bang', 0.68, 0.02, 0.3));
  acc2.push(...sheen(S, bang, g));
  return { accessories: acc2, ribbons: lines(S, g) };
}
