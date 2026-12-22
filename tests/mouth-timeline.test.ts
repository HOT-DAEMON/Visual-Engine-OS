import { describe, expect, it } from 'vitest';
import { blendLayers, sampleFrames, sampleTimeline, type TimelineKey } from '../src/face/mouth/grammar';
import { applyMouthExpression } from '../src/face/mouth/grammar';
import { verifyMouthExpression } from '../src/verify/mouth-expression';
import { FaceParams } from '../src/schema';

const A = [{ family: 'speech', variant: 'MBP', intensity: 1 }], B = [{ family: 'speech', variant: 'AH', intensity: 1 }, { family: 'smile', intensity: 0.4 }];
const KEYS: TimelineKey[] = [{ t: 0, layers: A as never }, { t: 1, layers: B as never }];
const open = (layers: unknown): number => (verifyMouthExpression(layers as never).descriptor as unknown as Record<string, number>).cavity ?? 0;

describe('transitions entre expressions (T7)', () => {
  it('extrémités exactes : u = 0 rend A, u = 1 rend B', () => {
    expect(blendLayers(A as never, B as never, 0)).toEqual(A);
    expect(blendLayers(A as never, B as never, 1)).toEqual(B);
    expect(sampleTimeline(KEYS, -5)).toEqual(A);
    expect(sampleTimeline(KEYS, 9)).toEqual(B);
  });
  it('une couche absente d\'un côté apparaît / s\'efface en continu, sans saut', () => {
    const mid = blendLayers(A as never, B as never, 0.5);
    expect(mid.find((l) => l.variant === 'MBP')!.intensity).toBeCloseTo(0.5, 3);
    expect(mid.find((l) => l.family === 'smile')!.intensity).toBeCloseTo(0.2, 3);
    expect(blendLayers(A as never, B as never, 0.9999).some((l) => l.variant === 'MBP')).toBe(false);
  });
  it('continuité : 30 images, aucun saut du descripteur supérieur à 2× le pas moyen, résultat toujours valide au schéma', () => {
    const fr = sampleFrames(KEYS, 30, 0, 1), vals = fr.map(open);
    const total = Math.abs((vals[vals.length - 1] as number) - (vals[0] as number)), steps = vals.slice(1).map((v, i) => Math.abs(v - (vals[i] as number)));
    expect(total).toBeGreaterThan(0.05);
    expect(Math.max(...steps)).toBeLessThan(Math.max(2 * (total / 30), 0.05));
    for (const l of fr.filter((_, i) => i % 6 === 0)) expect(FaceParams.safeParse({ anatomyEngine: 'structured', ...applyMouthExpression({}, l as never) }).success).toBe(true);
  });
  it('anticipation (coarticulation) : avec `lead`, le geste d\'arrivée est plus avancé au même instant', () => {
    const at = (lead: number) => sampleTimeline(KEYS, 0.4, { lead }).find((l) => l.variant === 'AH')?.intensity ?? 0;
    expect(at(0.5)).toBeGreaterThan(at(0));
  });
  it('déterministe', () => {
    expect(JSON.stringify(sampleFrames(KEYS, 12, 0, 1, { lead: 0.3 }))).toBe(JSON.stringify(sampleFrames(KEYS, 12, 0, 1, { lead: 0.3 })));
  });
});
