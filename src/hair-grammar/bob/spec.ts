import { prng } from '../vec';
import { crossings } from '../puff/kit';
import { slice } from '../hime/clump';
import { curtainLocks } from '../sleek/outline';
import { sampleSleek, type CurtainSpec, type SleekSpec } from '../sleek/spec';
import { BOB_MEASURED } from './refs';
import { sampleHem } from '../sleek/hem';
import { sampleNape46 } from '../sleek/nape46';

/**
 * DESCRIPTEURS ATOMIQUES DE LA FAMILLE « CARRÉ » (passe 31). Une coupe n'est pas un calque : c'est un jeu de descripteurs, chacun sur une plage, que le générateur traduit en mèches (frange, couronne et matière : celles de `sleek`, réutilisées ; rideaux : propres au carré).
 *   hem      t du bas du rideau avant (menton = 1) : MESURÉ 06 (+ 3 lectures) ; hemAsym écart gauche/droite : MESURÉ 06 (0,125 Fh)
 *   layers   couches par côté (volume) ; lenStep allongement relatif par couche (≤ 0,05 : une couche arrière ne dépasse pas l'ourlet visible) ; rootStep écart de racine : DÉDUITS
 *   fanTop   galbe à la racine, ° vers l'extérieur : DÉDUIT (donne la largeur max, vérifiée sur la silhouette produite, pas sur ce paramètre)
 *   fanTip   sens de la pointe, ° : < 0 rentrée (« C » des carrés lisses 56, 02, 25) ; > 0 relevée (« flip » de la 06) : le SIGNE est observé, l'amplitude déduite
 *   flare    évasement du contour du crâne entre tempe et mâchoire (H) : porte le VOLUME latéral sans cran (la silhouette de 06 s'élargit de façon continue jusqu'à la mâchoire : 0,63 → 0,89 → 0,99 de la largeur max à 25 / 50 / 75 %) ; tail longueur de queue effilée (ourlet net : courte)
 *   drift    écart de la pointe vers l'extérieur ; wave amplitude d'ondulation (06 : ondulée ; 56 : lisse) ; lockW largeur d'une mèche
 * Les tirages propres au carré viennent d'un flux séparé (`seed * 7919 + 101`) : ils ne perturbent pas ceux de `sleek` dont frange, couronne et matière sont repris tels quels.
 */
export interface BobSpec {
  readonly seed: number; readonly hem: number; readonly hemAsym: number; readonly layers: number; readonly lenStep: number; readonly rootStep: number;
  readonly lockW: number; readonly fanTop: number; readonly fanTip: number; readonly drift: number; readonly wave: number; readonly tipShade: number;
  readonly flare: number; readonly tail: number;
}
export const BOB_RANGES = {
  hem: BOB_MEASURED.hem, hemAsym: [-0.09, 0.09], layers: [3, 5], lenStep: [-0.04, 0.05], rootStep: [0.022, 0.04], lockW: [0.12, 0.17],
  fanTop: [4, 20], fanTip: [-26, 22], drift: [0.0, 0.08], wave: [0.008, 0.05], tipShade: [-18, -8], flare: [0.06, 0.18], tail: [0.05, 0.14],
} as const;
type R = readonly [number, number] | readonly number[];

export function sampleBob(seed: number): BobSpec {
  const g = prng(seed * 7919 + 101); const u = (r: R): number => (r[0] as number) + g() * ((r[1] as number) - (r[0] as number)); const R_ = BOB_RANGES;
  return { seed, hem: u(R_.hem), hemAsym: u(R_.hemAsym), layers: Math.round(u(R_.layers)), lenStep: u(R_.lenStep), rootStep: u(R_.rootStep), lockW: u(R_.lockW), fanTop: u(R_.fanTop), fanTip: u(R_.fanTip), drift: u(R_.drift), wave: u(R_.wave), tipShade: u(R_.tipShade), flare: u(R_.flare), tail: u(R_.tail) };
}
const CACHE = new WeakMap<BobSpec, SleekSpec>();
/** Traduction descripteurs → spécification de rideaux de `sleek` (les autres pièces sont celles de `sampleSleek(graine)`). Mémoïsée : `buildSleek` met en cache par IDENTITÉ de spécification. */
export function bobToSleek(B: BobSpec): SleekSpec {
  const hit = CACHE.get(B); if (hit) return hit;
  const base = sampleSleek(B.seed); const g = prng(B.seed * 7919 + 211);
  const cur = (side: 0 | 1): CurtainSpec => {
    const hemSide = B.hem + (side === 0 ? -B.hemAsym : B.hemAsym) / 2; const j = (g() - 0.5) * 0.4;   // petit écart propre au côté : deux côtés jamais identiques
    const grow = 1 + Math.max(0, B.lenStep) * (B.layers - 1);   // la couche la plus longue fixe l'ourlet : `hem` est la hauteur du BAS visible (descripteur mesuré sur la sortie), pas celle de la couche avant
    return { n: B.layers, len: Math.max(0.2, (hemSide - base.jawT) / grow), w: B.lockW, drift: B.drift * (1 + j), wave: B.wave * (1 + j), fanTop: B.fanTop * (1 + 0.5 * j), fanTip: B.fanTip * (1 + 0.5 * j), rootStep: B.rootStep, lenStep: B.lenStep, tail: B.tail * (1 + j) };
  };
  const S0: SleekSpec = { ...base, panel45: undefined, sideFlare: B.flare, curtains: [cur(0), cur(1)], mat: { ...base.mat, tipShade: B.tipShade } };
  // `flare` est une BORNE demandée : l'évasement du crâne ne doit pas dépasser le bord extérieur réel des rideaux à la mâchoire (sinon son angle saille en pointe aux tempes : constaté au rendu, 6 graines sur 6)
  const outer = Math.min(...[-1, 1].map((sg) => { let m = 0; for (const c of curtainLocks({ ...S0, p39: undefined })) if (c.sg === sg) for (const dt of [-0.04, 0, 0.04]) for (const x of crossings(slice(c.clump, 0, 1, 1, 0, 0), S0.jawT + dt)) m = Math.max(m, Math.abs(x)); return m; }));
  // passe 41 : `hem` est posé APRÈS cette calibration (elle se lit à la mâchoire, hors de l'ourlet) : retirer `hem` redonne `sideFlare` et donc les octets de la passe 40
  const S: SleekSpec = { ...S0, hem: sampleHem(B.seed), nape46: sampleNape46(B.seed), sideFlare: Math.max(0, Math.min(B.flare, outer - 0.04 - S0.rD - 0.025)) };
  CACHE.set(B, S); return S;
}
