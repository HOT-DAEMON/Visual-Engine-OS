import { describe, expect, it } from 'vitest';
import { noseVolume } from '../src/head-turntable/nose-volume/mesh';
import { noseVolumeAnatomy, noseVolumeGeometry } from '../src/head-turntable/nose-volume/verify';
import { visibleDiff } from '../scripts/nose-3d/kit';
import { noseShot, specOf, volumeCase } from '../scripts/nose-volume/kit';

/**
 * PLAFOND DE LA REMONTÉE DU REBORD ALAIRE (docs/NOSE-VOLUME-RIM-CAP.md). Bornes lues sur les mesures du 19 déc. (`artefacts/nez-volume-rim-plafond/`), pas inventées :
 * montée de la narine (hauteur à 0 − hauteur à ±1, ÷ demi-hauteur de l'aile, côté réglé) avant le plafond / après : bifide 0,38 / 0,27 ; tombant 0,30 / 0,17 ; charnu 0,50 / 0,41.
 */
const rise = (family: string, v: -1 | 1): number => {
  const F = noseVolume(specOf(volumeCase(family, { volume: { alarRim: v } }))).field, base = noseVolume(specOf(volumeCase(family))).field, side = v < 0 ? 0 : 1;
  return (base.nostrils[side]!.c.y - F.nostrils[side]!.c.y) / F.anchors.wings[side]!.ey;
};

describe('rebord alaire : remontée plafonnée, levier vivant', () => {
  for (const [family, max] of [['bifide', 0.3], ['tombant', 0.2], ['charnu', 0.45]] as const) {
    for (const v of [-1, 1] as const) {
      it(`${family} à ${v > 0 ? '+' : ''}${v} : la narine monte (≥ 0,05) sans dépasser ${max} demi-hauteur d'aile, aucune règle bloquante`, () => {
        const r = rise(family, v);
        expect(r).toBeGreaterThan(0.05);
        expect(r).toBeLessThan(max);
        const s = specOf(volumeCase(family, { volume: { alarRim: v } }));
        expect([...noseVolumeGeometry(s), ...noseVolumeAnatomy(s)].filter((c) => !c.ok && c.kind === 'hard').map((c) => c.id)).toEqual([]);
      }, 60_000);
    }
  }
  it('le levier reste lisible en gros plan sur la famille où il est le plus faible (tombant, > 1 % des pixels entre −1 et +1)', () => {
    const shot = (v: number) => noseShot(specOf(volumeCase('tombant', { volume: { alarRim: v } })), { pitch: 25 }, 300, 260);
    expect(visibleDiff(shot(-1), shot(1))).toBeGreaterThan(0.01);
  }, 60_000);
});
