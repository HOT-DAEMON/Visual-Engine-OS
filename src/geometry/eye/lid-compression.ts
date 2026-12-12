import { clamp } from '../../core/math';
import type { EyeSpec } from '../../schema';
import { creaseCurve } from './crease';
import { subCubic } from './crease-span';
import type { Frame, OpeningGeometry } from './opening';
import { COMPRESSED_CLOSURE, lowerFrame } from './opening';
import type { Cubic, Vec } from './primitives';
import { lidTension } from './lid-tension';
import { lowerLidGeometry, type LowerLidGeometry } from './lower-lid';
import { LOWER_FOLD_FIRST_W, UPPER_FOLD_STEP_W } from './periocular-ref';

/**
 * « Compression des paupières » (passe 30, `lids.compression`). Source UNIQUE des facteurs et des tracés, lue par le rendu (render/eye/compression-render.ts) et la vérification.
 *   squeeze : fermeture de l'œil lue sur `shape.openness` (et le style `compressed`) — `follow` branche la compression sur elle : une expression qui ferme l'œil plisse la peau ;
 *   lower   : bourrelet gonflé (× 1 + 0,5 c) + 1 à 3 PLIS DU RACCORD PAUPIÈRE-JOUE (arcs fins entre le bourrelet et la joue, de moins en moins longs et de plus en plus pâles) ;
 *   upper   : 1 pli de peau repoussée au-dessus du pli palpébral (2 au-delà de 0,66) ; la peau entre les deux plis est un peu plus sombre (cale).
 * La normale sortante du bord inférieur pointe vers le BAS (joue) : les plis inférieurs ne sont jamais dans l'ouverture.
 */
export interface LidCompressionFactors { readonly upper: number; readonly lower: number }
export const NO_COMPRESSION: LidCompressionFactors = { upper: 0, lower: 0 };
/** `openness` à laquelle la compression `follow` est pleine : 1 − 0,6 = 0,4. */
export const SQUEEZE_SPAN = 0.6;
export const COMPRESSION_MIN = 0.02;   // en deçà, rien n'est dessiné (le facteur reste continu : opacité ∝ c)
/** Passe 40 : 1 pli de compression par paupière (avant 3 sous l'œil et 2 au-dessus). Anatomie : pli palpébral + UN pli de peau repoussée + la crête osseuse = 3 lignes au plus au-dessus ; sous l'œil, pli inférieur + UN pli du raccord. Le nombre de plis empilés n'a jamais été mesuré sur les références (seule la distance du 1er pli l'est). */
export const LOWER_FOLDS_MAX = 1; export const UPPER_FOLDS_MAX = 1;
export const LOWER_FOLD_STEP = 0.06;   // pas entre plis du raccord (fraction de h) : NON mesuré (1 seul écart exploitable sur 4 réfs, `LOWER_FOLD_STEP_W` = 0,058 w n'est pas adopté) ; le 1er pli est MESURÉ (`LOWER_FOLD_FIRST_W`, passe 31)
/** Course (t) du pli de compression k : de moins en moins long, jamais jusqu'aux canthi (la peau repoussée ne referme pas l'œil d'un anneau). */
export const upperFoldSpan = (k: number): readonly [number, number] => [0.2 + 0.1 * k, 0.9 - 0.06 * k];
/** Hauteur du pli secondaire au-dessus du pli palpébral : MESURÉE en largeur d'ouverture (`UPPER_FOLD_STEP_W`, passe 31, 9 écarts sur 4 réfs ; avant : 0,075 h ≈ 0,034 w, deux fois trop serré), convertie en h ici, × (0,7 + 0,6 c) normalisé à c = 0,5. */
export const upperFoldStepH = (g: Pick<OpeningGeometry, 'w' | 'h'>): number => (UPPER_FOLD_STEP_W * g.w) / Math.max(g.h, 1e-6);

export const squeezeOf = (shape: Pick<EyeSpec['shape'], 'openness' | 'style'>): number => clamp((1 - shape.openness * (shape.style === 'compressed' ? COMPRESSED_CLOSURE : 1)) / SQUEEZE_SPAN, 0, 1);
export const lidCompression = (eye: Pick<EyeSpec, 'lids' | 'shape'>): LidCompressionFactors => {
  const c = eye.lids.compression; if (!c) return NO_COMPRESSION;
  const q = squeezeOf(eye.shape) * c.follow;
  return { upper: clamp(c.upper + q, 0, 1), lower: clamp(c.lower + q, 0, 1) };
};
export const lowerFoldCount = (c: number): number => (c < COMPRESSION_MIN ? 0 : Math.min(LOWER_FOLDS_MAX, 1));
export const upperFoldCount = (c: number): number => (c < COMPRESSION_MIN ? 0 : Math.min(UPPER_FOLDS_MAX, 1));

type LowerLidSpec = NonNullable<EyeSpec['lids']['lower']>;
export interface CompressionGeometry {
  /** Plis du raccord paupière-joue : polylignes du canthus interne vers l'externe, du plus proche du bord libre au plus loin. */
  readonly lowerFolds: Vec[][];
  /** Pli palpébral principal (même courbe que le rendu du pli) et plis de compression au-dessus, du plus proche au plus loin. */
  readonly upperMain: Cubic | null;
  readonly upperFolds: Cubic[];
  /** Part du pli principal en regard du premier pli de compression (même course) : bord de la cale d'ombre. */
  readonly upperWedge: Cubic | null;
}
export interface CompressionCtx {
  readonly lower: LowerLidSpec | null;
  readonly creaseHeight: number;
  /** `lids.tension.lower` : la même valeur que le rendu du bourrelet (le pli part du bourrelet réel). */
  readonly tensionLower?: number;
  readonly frames?: { readonly lower: (t: number) => Frame };
  readonly edgeShift?: (t: number) => Vec;
}

export function compressionFolds(g: OpeningGeometry, c: LidCompressionFactors, o: CompressionCtx): CompressionGeometry {
  const at = (t: number): Frame => (o.frames ? o.frames.lower(t) : lowerFrame(g, t));
  const sine = (t: number): number => Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t)))) ** 0.8;
  const lowerFolds: Vec[][] = [];
  const n = o.lower ? lowerFoldCount(c.lower) : 0;
  if (o.lower && n > 0) {
    const bulge = lowerLidGeometry(g, o.lower, o.frames, o.tensionLower ?? 0, c.lower).bulgeHeight;
    for (let k = 0; k < n; k++) {
      const t0 = 0.2 + 0.05 * k; const t1 = 0.9 - 0.07 * k; const line: Vec[] = [];
      const base = Math.max(g.h * 0.06, g.w * LOWER_FOLD_FIRST_W - bulge);   // 1er pli : distance TOTALE au bord libre ≈ LOWER_FOLD_FIRST_W × w (mesurée), jamais collé au bourrelet
      const dist = (t: number): number => bulge * sine(t) + (base + g.h * LOWER_FOLD_STEP * k) * sine((t - t0) / (t1 - t0));
      for (let i = 0; i <= 12; i++) { const t = t0 + ((t1 - t0) * i) / 12; const f = at(t); const d = dist(t); line.push({ x: f.pos.x + f.N.x * d, y: f.pos.y + f.N.y * d }); }
      lowerFolds.push(line);
    }
  }
  const upperMain = creaseCurve(g, o.creaseHeight, o.edgeShift);
  const upperFolds: Cubic[] = [];
  if (upperMain) for (let k = 0; k < upperFoldCount(c.upper); k++) { const cv = creaseCurve(g, o.creaseHeight + upperFoldStepH(g) * (0.7 + 0.6 * c.upper) * (k + 1), o.edgeShift); if (cv) upperFolds.push(subCubic(cv, ...upperFoldSpan(k))); }
  return { lowerFolds, upperMain, upperFolds, upperWedge: upperMain && upperFolds.length ? subCubic(upperMain, ...upperFoldSpan(0)) : null };
}

/** Paupière inférieure EFFECTIVE (tension ET compression) : l'appel unique que lisent le rendu des paupières, le raccord à la joue, les plis de compression et la vérification. `null` sans `lids.lower`. */
export const effectiveLowerLid = (eye: Pick<EyeSpec, 'lids' | 'shape'>, g: OpeningGeometry, frames?: { readonly lower: (t: number) => Frame }): LowerLidGeometry | null =>
  eye.lids.lower ? lowerLidGeometry(g, eye.lids.lower, frames, lidTension(eye).lower, lidCompression(eye).lower) : null;
