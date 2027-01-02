import type { HeadTurnSpec } from '../types';
import { check, type Check } from '../verify-types';
import { noseCel, type NoseCel } from './cel';
import { noseVolume } from './mesh';
import { tipRead, type TipRead } from './tip-read';
import { blobs } from './verify-morph';
import { lightOf, LIT_PATTERN } from './verify-lit';

/**
 * VÉRIFICATION DE L'OMBRE SOUS LE NEZ (`docs/NOSE-P3-TIP-READ.md`) : la forme est relevée sur les fonctions de DESSIN (`cel.cast`), de face, puis comparée
 * à la signature lue sur la géométrie. Géométrie : une seule forme ; anatomie : elle reste sur la lèvre supérieure ; style : elle dit la pointe.
 * Seuils : choix de dessin calibrés sur les 14 familles (graines 102, 31, 7), pas des mesures sur des sujets.
 */
export interface UnderFacts {
  /** Descente du milieu sous ses flancs (demi-hauteurs de lobule ; > 0 : V, U ou goutte). */ readonly drop: number;
  /** Remontée de l'échancrure médiane sous ses deux rondeurs (demi-hauteurs ; > 0 : accolade). */ readonly notch: number;
  /** Nombre de morceaux de l'ombre portée. */ readonly pieces: number;
  /** Point le plus bas de l'ombre, en part du trajet base du nez → bouche. */ readonly reach: number;
}

const STEP = 0.0005, DOWN = 0.07, UP = 0.012;
export function underFacts(s: HeadTurnSpec, cel: Pick<NoseCel, 'cast'>): UnderFacts {
  const A = noseVolume(s).field.anchors, T = A.tip, base = s.nose.baseY, half = A.tipHalf;
  const on = (x: number, y: number): boolean => cel.cast({ x, y, z: 0 }) > 0.5;   // `cast` ne lit que x et y
  const x0 = T.x - 0.08, w = Math.round(0.16 / STEP) + 1, h = Math.round((DOWN + UP) / STEP) + 1, grid = new Uint8Array(w * h);
  let low = base;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const y = base - UP + j * STEP;
    if (on(x0 + i * STEP, y)) { grid[j * w + i] = 1; low = Math.max(low, y); }
  }
  const bottom = (dx: number): number => { for (let y = base + DOWN; y > base - UP; y -= STEP / 2) if (on(T.x + dx * half, y)) return y; return base; };
  const mid = bottom(0), flanks = (bottom(-1) + bottom(1)) / 2, lobes = Math.max(bottom(-0.45), bottom(-0.3)) / 2 + Math.max(bottom(0.45), bottom(0.3)) / 2;
  return { drop: (mid - flanks) / A.tipRy, notch: (lobes - mid) / A.tipRy, pieces: blobs(grid, w), reach: (low - base) / (s.mouth.y - base) };
}

/** Poids à partir duquel un trait de la pointe DOIT se voir dans l'ombre ; descente, échancrure et portée exigées. */
export const TRAIT_FROM = 0.6, DROP_FROM = 0.8, DROP_MIN = 0.25, NOTCH_MIN = 0.1, UPTURN_DROP_MAX = 0.3, REACH_MAX = 0.35, LEVEL_MAX = 0.2;
export function tipChecks(r: TipRead, f: UnderFacts): Check[] {
  const out: Check[] = [
    check('geometry', 'vol.nose.under-one', 'Ombre portée sous le nez : nombre de morceaux', f.pieces, 1, 1),
    check('anatomy', 'vol.nose.under-lip', 'Ombre sous le nez : point le plus bas, en part du trajet base → bouche', f.reach, 0, REACH_MAX),
  ];
  const level = r.flat >= TRAIT_FROM && r.cleft < TRAIT_FROM;
  if (level) out.push(check('style', 'vol.nose.tip-level', 'Nez large et bas : le bord de l’ombre reste à plat (demi-hauteurs)', Math.abs(f.drop), 0, LEVEL_MAX));
  if (!level && Math.max(r.point, r.bulb, r.hang) * (1 - r.upturn) >= DROP_FROM) out.push(check('style', 'vol.nose.tip-drop', 'Pointe effilée, boulue ou tombante : l’ombre descend sous son milieu (demi-hauteurs)', f.drop, DROP_MIN, 3));
  if (r.upturn >= TRAIT_FROM) out.push(check('style', 'vol.nose.tip-lifted', 'Pointe relevée : l’ombre ne pend pas sous son milieu (demi-hauteurs)', f.drop, -3, UPTURN_DROP_MAX));
  if (r.cleft >= TRAIT_FROM) out.push(check('style', 'vol.nose.tip-notch', 'Pointe fendue : échancrure au milieu de l’ombre (demi-hauteurs)', f.notch, NOTCH_MIN, 3));
  return out;
}

/** Règles d'un nez réel ; vide en ombre calculée (aucun dessin à relever). */
export function noseTipChecks(s: HeadTurnSpec, layer: Check['layer']): Check[] {
  const cel = noseCel(s, { yaw: 0, pitch: 0, roll: 0 }, lightOf(LIT_PATTERN));
  return cel && s.nose.regions!.volume!.v.shadow > 0 ? tipChecks(tipRead(s), underFacts(s, cel)).filter((c) => c.layer === layer) : [];
}
