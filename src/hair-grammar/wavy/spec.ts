import { prng } from '../vec';
import { sampleBob, bobToSleek, type BobSpec } from '../bob/spec';
import type { SleekSpec, SweepSpec, WaveSpec } from '../sleek/spec';
import type { CastSpec } from '../sleek/cast';
import { STRAY_RANGES, type StraySpec } from '../sleek/strays';
import { WAVY_MEASURED as WM } from './refs';

/**
 * FAMILLE « ONDULÉS À FRANGE RIDEAU » (passe 33) : carré ondulé (réf. 06 MESURÉE sur pixels, 53 contour) et longs ondulés (19, 24 : statistiques de contour seulement, tête inclinée de 22° / 3/4).
 * Une coiffure = descripteurs ATOMIQUES (aucun calque) : `sleek` (calotte, matière) + `bob` (rideaux, nuque) + TROIS ajouts propres à la famille :
 *   raie (offset) et rideau de frange `SweepSpec` ; champ d'ondes `WaveSpec` partagé par les mèches ; croissance du contraste racine → pointe (`cgrow`, mesurée ×1,7 sur 06) et gris de profondeur (`depth`).
 * Tirages propres à la famille dans un flux séparé (`seed × 9973 + 331`) : la base (`sampleBob` / `sampleSleek`) est TELLE QUELLE.
 * Statut des descripteurs : voir `refs.ts` (observé / déduit / inconnu).
 */
/** Reflet de la famille : `len` demi-longueur du halo (fraction de la mèche), `kw` largeur relative du halo, `step` marche de postérisation du corps (gris ; 8 = passes 30-35, qui faisait un damier). */
export interface GlossSpec { readonly len: number; readonly kw: number; readonly step: number }
export type WavyLength = 'bob' | 'long';
export interface WavySpec {
  readonly seed: number; readonly length: WavyLength; readonly bob: BobSpec;
  readonly partOff: number;   // raie (H, + = à droite de l'axe du visage)
  readonly open: number; readonly wingL: number; readonly wingR: number; readonly edgeL: number; readonly edgeR: number; readonly angle: number;
  readonly waveAmp: number; readonly waveCycles: number; readonly coherence: number; readonly flick: number; readonly waveFrom: number;
  readonly cgrow: number; readonly depth: number; readonly hlLen: number;
  readonly strays: StraySpec;   // passe 35 : fils volants qui se retournent, MESURÉS sur 06 (sleek/strays.ts)
  readonly gloss: GlossSpec;   // passe 36 : reflet en rubans le long de la mèche + finesse du modelé, DÉDUITS (jugement visuel sur 06 : reflets longs qui suivent l'onde ; aucune mesure par mèche)
  readonly cast: CastSpec;   // passe 34 : ombre portée entre mèches (sleek/cast.ts), DÉDUITE (aucune référence ne la mesure : docs/HAIR-PASS34-DEPTH.md)
}
export const WAVY_RANGES = {
  partOff: WM.partOff, open: WM.open, reach: WM.reach, edge: WM.edge, angle: [40, 66], waveAmp: WM.waveAmp, waveCycles: WM.waveCycles, coherence: [0.55, 0.9], flick: [0.012, 0.045], waveFrom: [0.2, 0.42],
  cgrow: WM.cgrow, depth: [10, 22], hlLen: [3, 4.5], hemBob: WM.hemBob, hemLong: WM.hemLong,
  // passe 34, DÉDUITES : décalage (H), opacité, gris palette, nombre de mèches de derrière ombrées par mèche
  glossLen: [0.14, 0.24], glossKw: [0.28, 0.40], glossStep: [3, 5],
  castD: [0.020, 0.036], castA: [0.42, 0.58], castGray: [14, 30], castMax: [2, 3],
} as const;
type R = readonly [number, number] | readonly number[];
export function sampleWavy(seed: number, length: WavyLength = 'bob'): WavySpec {
  const g = prng(seed * 9973 + 331); const u = (r: R): number => (r[0] as number) + g() * ((r[1] as number) - (r[0] as number)); const K = WAVY_RANGES;
  const b0 = sampleBob(seed); const hem = length === 'bob' ? u(K.hemBob) : u(K.hemLong);
  const bob: BobSpec = { ...b0, hem, layers: length === 'long' ? 5 : b0.layers, wave: Math.min(b0.wave, 0.02), tipShade: b0.tipShade };   // l'onde est portée par `wavy` ; `wave` (ancien) reste faible pour ne pas la doubler
  const partOff = u(K.partOff); const open = u(K.open);
  const wingL = u(K.reach) + partOff; const wingR = u(K.reach) - partOff;   // `reach` : s de la pointe la plus externe, par côté ; la portée d'une aile est mesurée DEPUIS la raie (06 : 0,49 H à gauche, 0,31 H à droite pour une raie à +0,09 : les deux ailes finissent aux tempes)
  const e = (): number => u([Math.max(K.edge[0], open + 0.12), K.edge[1]]);   // le bord à la tempe est au moins 0,12 H plus bas qu'au centre : le front s'ouvre
  return { seed, length, bob, partOff, open, wingL, wingR, edgeL: e(), edgeR: e(), angle: u(K.angle), waveAmp: u(K.waveAmp), waveCycles: u(K.waveCycles), coherence: u(K.coherence), flick: u(K.flick), waveFrom: u(K.waveFrom), cgrow: u(K.cgrow), depth: u(K.depth), hlLen: u(K.hlLen),
    cast: { d: u(K.castD), a: u(K.castA), gray: u(K.castGray), max: Math.round(u(K.castMax)) },
    strays: { n: Math.round(u(STRAY_RANGES.n)), len: u(STRAY_RANGES.len), curl: u(STRAY_RANGES.curl), skew: u(STRAY_RANGES.skew), hem: u(STRAY_RANGES.hem) },
    gloss: { len: u(K.glossLen), kw: u(K.glossKw), step: u(K.glossStep) } };   // passe 36 : tirés après les fils   // passe 35 : tirés APRÈS `cast`, donc tout ce qui précède (géométrie des graines) est inchangé   // tirés EN DERNIER : les tirages précédents (donc la géométrie des graines de la passe 33) ne bougent pas
}
const CACHE = new WeakMap<WavySpec, SleekSpec>();
export function wavyToSleek(W: WavySpec): SleekSpec {
  const hit = CACHE.get(W); if (hit) return hit;
  const base = bobToSleek(W.bob);
  const sweep: SweepSpec = { open: W.open, wing: [W.wingL, W.wingR], edge: [W.edgeL, W.edgeR], angle: W.angle };
  const wavy: WaveSpec = { amp: W.waveAmp, cycles: W.waveCycles, coherence: W.coherence, flick: W.flick, from: W.waveFrom };
  const S: SleekSpec = { ...base, blade45: undefined, p39: undefined, finish: undefined, partOff: W.partOff, sweep, wavy, strays: W.strays, mat: { ...base.mat, cgrow: W.cgrow, depth: W.depth, hlLen: W.hlLen, cast: W.cast, step: W.gloss.step, along: { len: W.gloss.len, kw: W.gloss.kw } } };
  CACHE.set(W, S); return S;
}
