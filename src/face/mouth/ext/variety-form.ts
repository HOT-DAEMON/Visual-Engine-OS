import { mulberry32 } from '../../../core/prng';
import { SHAPE_PRESETS } from '../shape';

/**
 * Variété de silhouette : flux de tirage SÉPARÉ (graine propre), pour ne déplacer aucune graine existante.
 * Chaque tirage = un preset, un dosage et des écarts continus autour du preset : une famille, pas sept copies.
 */
export function mouthFormDraw(seed: number): { mouth: { shape: Record<string, unknown>; cheek: Record<string, unknown> } } {
  const r = mulberry32((seed ^ 0x6d2b79f5) >>> 0);
  const names = Object.keys(SHAPE_PRESETS) as (keyof typeof SHAPE_PRESETS)[];
  const preset = names[Math.floor(r() * names.length)] as keyof typeof SHAPE_PRESETS;
  const base = SHAPE_PRESETS[preset];
  const near = (v: number): number => Math.min(1, Math.max(0, v + (r() - 0.5) * 0.3));
  return {
    mouth: {
      shape: { preset, amount: 0.6 + 0.4 * r(), upperFull: near(base.upperFull), lowerFull: near(base.lowerFull), bow: near(base.bow), sharp: near(base.sharp), keel: near(base.keel), round: near(base.round) },
      cheek: { mode: 'on', apple: 0.4 + 0.5 * r(), dimple: r() < 0.25 ? 0.4 + 0.6 * r() : 0, seed: Math.floor(r() * 1e9) },
    },
  };
}
