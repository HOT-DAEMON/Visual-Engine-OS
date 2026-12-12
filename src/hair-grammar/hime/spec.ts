import { prng } from '../vec';
import { BUNS_RANGES } from '../buns/buns';
import { FAN_TIP, FAN_TOP, HIME_MEASURED, toH } from './refs';

/**
 * SPÉCIFICATION DE LA FAMILLE « FRANGE EN PAQUETS + RIDEAUX EFFILÉS » (passe 29). Les contrôles sont des GRANDEURS que la famille mesure (docs/HAIR-HIME-FAMILY.md) :
 * fentes (position, profondeur, largeur au bas), hauteur de frange, ligne de reflet ; la forme de chaque paquet (chemin, largeur, effilement) en est DÉDUITE par `clump.ts`.
 * Unités : H = hauteur de tête ; t = 0 au sommet du crâne, 1 au menton ; s = écart à l'axe du visage.
 * Ce qui n'est PAS mesuré (les rideaux : aucune des références ne montre le bas de la coiffure assez net) est tiré dans des plages LARGES et marqué `deduced` dans les docs.
 */
export interface SlitSpec { readonly s: number; readonly depth: number; readonly w: number }          // position, profondeur depuis le bord (fraction de la hauteur de frange), largeur au bas
export interface CurtainSpec { readonly n: number; readonly len: number; readonly w: number; readonly drift: number; readonly wave: number }   // nombre de paquets, longueur sous la mâchoire, largeur du premier, dérive vers l'extérieur, ondulation
export interface HimeSpec {
  readonly domeTop: number; readonly rD: number; readonly tSide: number; readonly jawT: number;
  readonly fringeT: number; readonly bangHalf: number; readonly partOff: number; readonly bevel: number;
  readonly slits: readonly SlitSpec[]; readonly bodies: number; readonly lead: number;
  readonly curtains: readonly [CurtainSpec, CurtainSpec];
  readonly glossT: number; readonly ringAmp: number; readonly glossCover: number; readonly shade: number;
  readonly seed: number;
}
/** Plages (H sauf mention). Mesurées : `fringeT`, `slit*`, `gloss*` (refs.ts) ; empruntées aux chignons jumeaux : `domeTop`, `rD`, `tSide`, `jawT` (même repère de calotte, mêmes références 04 / 47) ; libres : `curtain*`, `bevel`, `lead`. */
export const HIME_RANGES = {
  domeTop: BUNS_RANGES.domeTop, rD: BUNS_RANGES.rD, fringeT: BUNS_RANGES.fringeT, jawT: BUNS_RANGES.jawT,
  tSide: [0.26, 0.34], bangHalf: [0.27, 0.36], partOff: [-0.05, 0.05], bevel: [-0.1, 0.1], lead: [-0.25, 0.25],
  slitDepth: HIME_MEASURED.depthT, slitBottomW: HIME_MEASURED.bottomW, slitSpacing: HIME_MEASURED.spacing,
  glossT: HIME_MEASURED.glossT, ringAmp: [0.1, 0.22], glossCover: [0.5, 0.9], shade: [-0.16, -0.08],
  curtainLen: [0.45, 1.05], curtainW: [0.14, 0.2], curtainN: [1, 3], curtainDrift: [-0.1, 0.06], curtainWave: [0.01, 0.04],
} as const;

/** Écart minimal entre deux fentes (H) : en dessous, le paquet entre elles n'a plus la place d'une pointe (47 : plus petit écart lu 0,074 W = 0,051 H). */
export const MIN_SLIT_GAP = 0.055;
type R = readonly [number, number] | readonly number[];
export function sampleHime(seed: number): HimeSpec {
  const g = prng(seed * 7919 + 31); const u = (r: R): number => (r[0] as number) + g() * ((r[1] as number) - (r[0] as number)); const sgn = (): 1 | -1 => (g() < 0.5 ? -1 : 1);
  const R = HIME_RANGES; const bangHalf = u(R.bangHalf); const fringeT = u(R.fringeT); const sp = u(R.slitSpacing);
  // fentes : espacées de `sp` (± 30 %), centrées sur une position aléatoire de la frange ; aucune au-delà de 0,9 de la demi-largeur
  const slits: SlitSpec[] = []; let s = -bangHalf * 0.9 + g() * sp * 0.8;
  for (let i = 0; i < 12 && s < bangHalf * 0.9; i++) { const miss = g() < 0.12; if (!miss) slits.push({ s, depth: u(R.slitDepth), w: u(R.slitBottomW) }); s += Math.max(MIN_SLIT_GAP, sp * (0.8 + 0.4 * g())); }   // les fentes REMPLISSENT la frange (04 et 47 : une toutes les 0,14-0,2 W) ; une fente manque parfois (47 : écart 0,314 W)
  const curtain = (): CurtainSpec => ({ n: Math.round(u(R.curtainN)), len: u(R.curtainLen), w: u(R.curtainW), drift: u(R.curtainDrift), wave: u(R.curtainWave) });
  return { domeTop: u(R.domeTop), rD: u(R.rD), tSide: u(R.tSide), jawT: u(R.jawT), fringeT, bangHalf, partOff: u(R.partOff), bevel: sgn() * Math.abs(u(R.bevel)) * 0.7, slits, bodies: g() < 0.5 ? 1 : 2, lead: u(R.lead), curtains: [curtain(), curtain()], glossT: u(R.glossT), ringAmp: u(R.ringAmp), glossCover: u(R.glossCover), shade: u(R.shade), seed };
}
/** Éventail des directions (°) : divergence en haut, convergence à la pointe ; mesurés (refs.ts). */
export const FAN = { top: FAN_TOP, tip: FAN_TIP } as const;
export { toH };
