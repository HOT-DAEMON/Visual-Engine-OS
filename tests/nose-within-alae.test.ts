import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { alaeWithinCrest, alaWithinCrest, dorsumWithinAlae, tipWithinAlae, TIP_ROOM } from '../src/face/nose/within-alae';
import type { NoseAlaGeo, NoseDorsumGeo, NoseTipGeo } from '../src/face/nose/types';
import { nose3dAnatomy } from '../src/head-turntable/verify-nose3d';
import { head3dSubject } from '../src/render/head-3d';
import { Head3dSpec } from '../src/schema/head-3d';
import { SceneSpec } from '../src/schema/scene';

/** LES AILES SONT LA PARTIE LA PLUS LARGE DU NEZ (`face/nose/within-alae.ts`, fini `sculpted`) : contrainte, identité des cas sains, cas extrêmes de la campagne. */
const ala = (side: -1 | 1, crest: number, junction = crest): NoseAlaGeo => ({ side, poly: [{ x: side * junction, y: 0 }], crest: { x: side * crest, y: 1 }, outerX: side * junction, base: { x: side * 2, y: 2 }, thicknessPx: 1, outerEdge: [{ x: side * junction, y: 0 }, { x: side * crest, y: 1 }] });
const alae = { left: ala(-1, 20), right: ala(1, 20) };
const tip = (x: number, rx: number): NoseTipGeo => ({ c: { x, y: 0 }, rx, ry: 5, poly: [{ x: x - rx, y: 0 }, { x: x + rx, y: 0 }], projectionPx: 10 });
const dorsum: NoseDorsumGeo = { axis: [{ x: 0, y: 0 }, { x: 8, y: 1 }], half: [3, 3], wallHalf: [6, 16], deviationPx: 8 };

describe('contrainte', () => {
  it('rien ne dépasse → les objets d’entrée eux-mêmes (têtes saines inchangées)', () => {
    const t = tip(1, 8), d = { ...dorsum, wallHalf: [6, 8] };
    expect(tipWithinAlae(t, 0, alae)).toBe(t);
    expect(dorsumWithinAlae(d, alae)).toBe(d);
    expect(alaeWithinCrest(alae)).toBe(alae);
  });
  it('écart sous la tolérance (3 %) → rien ne bouge', () => {
    const a = ala(1, 20, 20.5);
    expect(alaWithinCrest(a)).toBe(a);
  });
  it('pointe déviée et fendue → demi-emprise ramenée entre les crêtes', () => {
    const t = tipWithinAlae(tip(10, 14), 1, alae);
    expect(Math.abs(t.c.x) + t.rx * 1.18).toBeLessThanOrEqual(TIP_ROOM * 20 + 1e-9);
    expect(Math.max(...t.poly.map((q) => Math.abs(q.x)))).toBeLessThan(20);
  });
  it('arête déviée trop large → axe et paroi contenus', () => {
    const d = dorsumWithinAlae(dorsum, alae);
    d.axis.forEach((q, i) => expect(Math.abs(q.x) + d.wallHalf[i]!).toBeLessThanOrEqual(20));
  });
  it('jonction d’aile au-delà de sa crête → bornée, des deux côtés', () => {
    for (const side of [-1, 1] as const) {
      const a = alaWithinCrest(ala(side, 20, 26));
      for (const q of [...a.outerEdge, ...a.poly]) expect(Math.abs(q.x)).toBeLessThanOrEqual(20);
    }
  });
});

describe('cas extrêmes de la campagne (`variety: extreme`)', () => {
  for (const seed of [197, 207, 216, 277, 298]) {
    it(`graine ${seed} : pointe entre les ailes et emprise 3D = silhouette 2D`, () => {
      const F = generateRandomFace(seed, { id: 'f', variety: 'extreme', hair: { style: 'bald' } as never, anatomy: { nose: { finish: 'sculpted' } } as never });
      const host = SceneSpec.parse({ width: 100, height: 100, objects: F.objects } as never).objects.find((x: { id: string }) => x.id === 'f') as never;
      const { spec } = head3dSubject(host, Head3dSpec.parse({ kind: 'head_3d', id: 'h', host: 'f' }));
      expect(nose3dAnatomy(spec).filter((c) => !c.ok && c.kind === 'hard')).toEqual([]);
    });
  }
});
