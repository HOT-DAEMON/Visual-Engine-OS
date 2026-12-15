import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { visibleNostrils } from '../src/head-turntable/nose-nostril-visible';
import { nose3dStyle } from '../src/head-turntable/verify-nose3d';
import { cachedRenderer } from '../src/head-turntable/verify';
import type { HeadTurnSpec } from '../src/head-turntable/types';
import { head3dSubject } from '../src/render/head-3d';
import { Head3dSpec } from '../src/schema/head-3d';
import { SceneSpec } from '../src/schema/scene';

/** `nose3d.nostril-side` mesure les pixels VISIBLES de chaque narine : plus de faux positif par couleur, et un vrai défaut reste détecté. */
const subject = (variety: 'wide' | 'extreme', seed: number): HeadTurnSpec => {
  const F = generateRandomFace(seed, { id: 'f', variety, hair: { style: 'bald' } as never });
  const host = SceneSpec.parse({ width: 100, height: 100, objects: F.objects } as never).objects.find((x: { id: string }) => x.id === 'f') as never;
  return head3dSubject(host, Head3dSpec.parse({ kind: 'head_3d', id: 'h', host: 'f' })).spec;
};
const side = (s: HeadTurnSpec) => nose3dStyle(s, cachedRenderer(s, 360)).find((c) => c.id === 'nose3d.nostril-side')!;

describe('narine dominante : côté visible = côté 2D', () => {
  for (const [variety, seed] of [['extreme', 201], ['wide', 264]] as const) {
    it(`${variety}/${seed} : ancien faux positif`, () => {
      const s = subject(variety, seed), v = visibleNostrils(s);
      expect(v.right).toBeGreaterThan(v.left);
      expect(side(s).ok).toBe(true);
    }, 60_000);
  }
  it('défaut injecté : la grande narine cachée hors de la tête → détecté', () => {
    const s = subject('extreme', 201), r = s.nose.regions!;
    const hidden = { ...r, nostrils: { ...r.nostrils, right: r.nostrils.right.map((q) => ({ x: q.x + 2, y: q.y })) } };
    const bad = { ...s, nose: { ...s.nose, regions: hidden } };
    expect(visibleNostrils(bad).right).toBe(0);
    expect(side(bad).ok).toBe(false);
  }, 60_000);
});
