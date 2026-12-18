import { prng } from '../vec';
import { clamp, lerp, type P2 } from '../puff/kit';
import { normalAt } from '../strand/geometry';
import type { Clump } from '../hime/clump';
import type { CastSpec } from './cast';
import M from './measures-pass39.json';
import M40 from './measures-pass40.json';   // passe 40 : largeur et forme des fentes (observé sur 60)

/**
 * IRRÉGULARITÉ ORGANISÉE DES FAMILLES LISSES (passe 39). Les quatre signes « mécaniques » restants de la passe 38 (HAIR-PASS38-REMAINING §1) avaient une cause COMMUNE : des descripteurs à variation légère (cv ≈ 0,2) là où la référence en a une forte et STRUCTURÉE.
 * Mesuré sur 60 et 06 (`scripts/hair-grammar/measure-pass39.py` → `measures-pass39.json`, méthode corrigée deux fois après recouvrement visuel : docs/HAIR-PASS39-MEASURE.md) :
 *   — reflets de calotte : ~40 FRAGMENTS (longueur médiane 0,025 H, largeur cv 0,69, gain cv 0,40, écart à l'arc 0,13 H), pas un anneau ;
 *   — frange : un bord bas presque PLAT entaillé de quelques FENTES étroites, profondeur à QUEUE LOURDE (max 0,049 H, médiane 0,016 H, cv 0,87) — le moteur posait des dents de 0,06-0,13 H, toutes semblables (la queue effilée des mèches FINES isolées, 0,08-0,22 H, avait été transférée à la frange) ;
 *   — contour extérieur d'un carré : 06 (ondulée) s'écarte d'une parabole de 0,025-0,038 H et n'est « verticale » que 4-10 % de sa hauteur ;
 *   — profondeur : ombre de la frange sur la peau mesurée en 35 (×0,66 au bord, 0,01-0,02 H) mais jamais branchée sur `sleek` / `bob` ; ombre entre mèches (`cast.ts`) réservée aux ondulés.
 * Chaque champ est OPTIONNEL : `SleekSpec.p39` absent ⇒ sortie de la passe 38 octet pour octet. Tirages dans un flux NEUF (`seed × 6007 + 2999`). Statut : tout ce qui est « observed » ci-dessus est mesuré ; les plages en sont dérivées par un facteur DÉCLARÉ ; le reste est DÉDUIT et dit tel.
 */
export interface CapRough { readonly clusters: number; readonly cover: number; readonly wobble: number; readonly widthCv: number; readonly gainCv: number }
export interface FringeRough { readonly slitMax: number; readonly deep: number; readonly tiny: number }
export interface EdgeRough { readonly amp: number; readonly cycles: number; readonly from: number }
export interface SkinCast { readonly s2: number; readonly a1: number; readonly a2: number; readonly gray: number }
export interface DepthRough { readonly cast: CastSpec; readonly plane: number; readonly skin: SkinCast }
/** Passe 40 : BOUT COUPÉ de la frange. `gapMed` : largeur médiane (H) du jour entre deux paquets, au bord (observé : 0,014) ; `gapSig` : étalement log-normal de ce jour (observé : min / méd. 0,64, max / méd. 2,4) ; `flat` : écart-type (H) de l'ondulation LENTE de la ligne de coupe (observé : 0,007, longueur d'onde ≈ 0,35 H déduite) ; `jit` : grain de la coupe d'une mèche à l'autre (observé : ≤ 0,005, borne : le JPEG y contribue). */
export interface CutRough { readonly gapMed: number; readonly gapSig: number; readonly flat: number; readonly jit: number }
export interface RoughSpec { readonly cap: CapRough; readonly fringe: FringeRough; readonly edge: EdgeRough; readonly depth: DepthRough; readonly cut?: CutRough }   // `cut` absent ⇒ sortie de la passe 39 octet pour octet

const A06 = ((M.outer_silhouette_06.left.resid_std_H + M.outer_silhouette_06.right.resid_std_H) / 2) * Math.SQRT2;   // amplitude crête d'un contour ondulé (06) : borne haute d'un carré lisse
const CAP = M.cap_highlight; const SL = M.fringe_slits;
export const ROUGH_RANGES = {
  clusters: [3, 6] as const,                                                   // DÉDUIT (gaps cv 0,97 : paquets) ; wobble : DÉDUIT (écart observé 0,13 H sur le patch 2D de la calotte, la bande reste bornée à ± 0,08 de l'arc)
  cover: [0.5, 0.78] as const, wobble: [0.01, 0.032] as const,
  widthCv: [CAP.width_cv * 0.5, CAP.width_cv * 1.1] as const,                  // OBSERVÉ 0,69 × facteur déclaré
  gainCv: [CAP.gain_gray.cv * 0.5, CAP.gain_gray.cv * 1.15] as const,         // OBSERVÉ 0,40 × facteur déclaré
  slitMax: [SL.depth_H.max * 0.7, SL.depth_H.max * 1.5] as const,              // OBSERVÉ 0,049 H × facteur déclaré
  deep: [SL.heavy_tail.share_deep_ge_0_8 * 0.7, SL.heavy_tail.share_deep_ge_0_8 * 1.35] as const, tiny: [SL.heavy_tail.share_tiny_le_0_2 * 0.75, SL.heavy_tail.share_tiny_le_0_2 * 1.2] as const,
  edgeAmp: [A06 * 0.35, A06 * 0.7] as const, edgeCycles: [0.8, 1.5] as const, edgeFrom: [0.04, 0.14] as const,   // amplitude : DÉDUITE (fraction de la borne haute observée sur 06, ondulée) ; cycles, départ : DÉDUITS
  castD: [0.02, 0.036] as const, castA: [0.42, 0.58] as const, castGray: [14, 30] as const, castMax: [2, 3] as const, plane: [6, 14] as const,   // mêmes plages que les ondulés (compatibles avec 0,031 H observé sur 06)
  gapMed: [M40.width_at_10pct_H.median * 0.7, M40.width_at_10pct_H.median * 1.35] as const,   // OBSERVÉ 0,014 H (60, n = 9) × facteur déclaré
  gapSig: [0.4, 0.7] as const,                                                                  // DÉDUIT de l'étalement observé des 9 jours (min / méd. 0,64 ; max / méd. 2,4 → σ ≈ 0,55)
  flat: [M.fringe_slits.edge_flatness.base_residual_std_H * 0.6, M.fringe_slits.edge_flatness.base_residual_std_H * 1.5] as const,   // OBSERVÉ 0,007 H (passe 39) × facteur déclaré
  jit: [M40.edge_grain.hf_residual_std_H * 0.2, M40.edge_grain.hf_residual_std_H * 0.6] as const,   // OBSERVÉ ≤ 0,005 H (BORNE haute : le bruit JPEG et l'échantillon à 2 px y contribuent) × facteur déclaré 0,2-0,6 ; le 0,4-1,0 de la 1re version fabriquait des creux larges peu profonds (largeur au bord 0,032 H contre 0,012-0,021 observé)
  skinS2: [0.014, 0.022] as const, skinA1: [0.18, 0.28] as const, skinA2: [0.08, 0.14] as const, skinGray: [14, 28] as const,   // OBSERVÉ 35/06 : ×0,66 au bord, ×0,89 à 0,009 H, ×0,98 à 0,018 H → deux couches (0,009 H : 0,23 ; 0,018 H : 0,11)
} as const;
type R = readonly [number, number];
export function sampleRough(seed: number): RoughSpec {
  const g = prng(seed * 6007 + 2999); const u = (r: R): number => r[0] + g() * (r[1] - r[0]); const K = ROUGH_RANGES;
  const cap: CapRough = { clusters: Math.round(u(K.clusters)), cover: u(K.cover), wobble: u(K.wobble), widthCv: u(K.widthCv), gainCv: u(K.gainCv) };
  const fringe: FringeRough = { slitMax: u(K.slitMax), deep: u(K.deep), tiny: u(K.tiny) };
  const edge: EdgeRough = { amp: u(K.edgeAmp), cycles: u(K.edgeCycles), from: u(K.edgeFrom) };
  const depth: DepthRough = { cast: { d: u(K.castD), a: u(K.castA), gray: u(K.castGray), max: Math.round(u(K.castMax)) }, plane: u(K.plane), skin: { s2: u(K.skinS2), a1: u(K.skinA1), a2: u(K.skinA2), gray: u(K.skinGray) } };
  const gc = prng(seed * 7919 + 4217); const uc = (r: R): number => r[0] + gc() * (r[1] - r[0]);   // passe 40 : flux NEUF, tirages APRÈS tous les autres : cap, fringe, edge, depth restent ceux de la passe 39
  const cut: CutRough = { gapMed: uc(K.gapMed), gapSig: uc(K.gapSig), flat: uc(K.flat), jit: uc(K.jit) };
  return { cap, fringe, edge, depth, cut };
}

/** Bruit lisse déterministe de moyenne 0 et d'amplitude ≈ ±1 (trois sinus, longueurs d'onde wl, wl/2,3, wl/4,1). */
export function smoothNoise(seed: number, wl: number): (x: number) => number {
  const g = prng(seed * 977 + 13); const ph = [g() * 6.2832, g() * 6.2832, g() * 6.2832]; const A = [0.55, 0.3, 0.15]; const Kk = [1, 2.3, 4.1];
  return (x) => A.reduce((a, v, i) => a + v * Math.sin((6.2832 * (Kk[i] as number) * x) / wl + (ph[i] as number)), 0);
}
const sm = (x: number): number => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };

/**
 * Tirage de PROFONDEUR DE FENTE d'une mèche de frange (queue lourde observée) : part `deep` de fentes profondes (0,8-1 × max), part `tiny` de fentes minuscules (0,04-0,2 × max), le reste entre 0,2 et 0,8 × max.
 * Rend la LONGUEUR DE QUEUE qui produit cette profondeur (fente ≈ queue × écart / largeur de la mèche voisine ; `peakW / sp` mesure ce rapport), jamais plus longue que la queue de la passe 38.
 */
export function slitDepth(F: FringeRough, g: () => number): number {   // passe 40 : le tirage seul (deux appels de `g` au plus, comme avant)
  const q = g(); const dk = q < F.deep ? 0.8 + 0.2 * g() : q < F.deep + F.tiny ? 0.04 + 0.16 * g() : 0.2 + 0.6 * g();
  return F.slitMax * dk;
}
export const slitTailOf = (D: number, nominal: number, peakW: number, sp: number): number => clamp(D * (peakW / Math.max(0.02, sp)) * SLIT_CAL, 0.012, nominal);
export function slitTail(F: FringeRough, g: () => number, nominal: number, peakW: number, sp: number): number { return slitTailOf(slitDepth(F, g), nominal, peakW, sp); }
/** Largeur maximale d'une mèche de rideau après balancement : sous la limite « un paquet, pas une mèche » (0,2 H) du vérificateur d'anatomie (`verify38`). */
const MAX_W = 0.185;
export const SLIT_CAL = 0.6;   // facteur d'étalonnage fente / queue, mesuré sur la sortie du moteur (docs/HAIR-PASS39.md)

/**
 * CONTOUR EXTÉRIEUR VIVANT d'un rideau : le bord EXTÉRIEUR se déplace de d(u) (balancement S à deux harmoniques, nul à la racine et dans l'effilement), le bord INTÉRIEUR ne bouge pas (le dégagement du visage est donc conservé tel quel).
 Largeur += d, centre déplacé de d / 2 vers l'extérieur. Évite les bords parallèles et droits du haut des rideaux et du carré (06 : vertical 4-10 % de la hauteur ; moteur : ≈ 60 %).
 */
export function swayOuter(cl: Clump, sg: 1 | -1, E: EdgeRough, ph: readonly number[]): Clump {   // `ph` : trois tirages (phases, sens), fournis par l'appelant pour pouvoir réessayer à amplitude réduite sans nouveau tirage
  const n = cl.c.length - 1; const p1 = (ph[0] as number) * 6.2832; const p2 = (ph[1] as number) * 6.2832; const k = (ph[2] as number) < 0.5 ? -1 : 1;
  const c: P2[] = []; const w: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n; const ramp = sm((u - E.from) / 0.25) * (1 - sm((u - 0.78) / 0.17));
    const wi = cl.w[i] as number; const x = u - E.from;
    let d = k * E.amp * ramp * (0.65 * Math.sin(6.2832 * E.cycles * x + p1) + 0.35 * Math.sin(6.2832 * E.cycles * 2.3 * x + p2)); d = Math.min(Math.max(d, -0.4 * wi), Math.max(0, MAX_W - wi));
    const nm = normalAt(cl, i); const out = Math.sign(nm[0] * sg) || 1; const p = cl.c[i] as P2;
    c.push([p[0] + nm[0] * out * (d / 2), p[1] + nm[1] * out * (d / 2)]); w.push(Math.max(0, wi + d));
  }
  return { c, w, len: cl.len };
}
void lerp;
