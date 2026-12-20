import { describe, expect, it } from 'vitest';
import { NOSE_FAMILIES } from '../src/face/nose/grammar';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';
import { noseField } from '../src/head-turntable/nose-volume/sdf';
import { breakDepth, noseVolumeTransition, transitionChecks, transitionFacts } from '../src/head-turntable/nose-volume/verify-transition';

/** docs/NOSE-VOLUME-BREAK.md : cassure sous la pointe (`volume.infratip`) et seuil narinaire (`volume.sill`). */
const field = (family: string, volume: Record<string, unknown>) => { const s = specOf(volumeCase(family, { volume })); return noseField(s, s.nose.regions!, s.nose.regions!.volume!); };
const by = (c: ReturnType<typeof noseVolumeTransition>, id: string) => c.find((q) => q.id === id)!;

describe('cassure sous la pointe : mesure sur le champ, 14 familles', () => {
  it('sans levier le dessous n\'a pas d\'inflexion ; à 0,5 (recommandé) il y a un creux de profil', () => {
    for (const family of Object.keys(NOSE_FAMILIES)) {
      const off = breakDepth(field(family, { infratip: 0 })), on = breakDepth(field(family, { infratip: 0.5 }));
      expect(off, `${family} sans levier`).toBeLessThan(0.0015);   // tombant : 0,94 mm U de courbure naturelle du plan de base
      expect(on, `${family} à 0,5`).toBeGreaterThan(0.003);
      expect(on, `${family} à 0,5`).toBeLessThan(0.0075);
    }
  });
  it('le creux suit le levier et reste une cassure à 1 (≤ 0,35 de la hauteur du lobule)', () => {
    const d = [0, 0.5, 1].map((k) => breakDepth(field('charnu', { infratip: k })));
    expect(d[1]).toBeGreaterThan(d[0]! + 0.003); expect(d[2]).toBeGreaterThan(d[1]! + 0.002);
    for (const family of Object.keys(NOSE_FAMILIES)) { const s = specOf(volumeCase(family, { volume: { infratip: 1 } })), F = noseField(s, s.nose.regions!, s.nose.regions!.volume!); expect(breakDepth(F) / F.anchors.tipRy, family).toBeLessThan(0.35); }
  });
});

describe('transition : couche de vérification', () => {
  it('droit à 0,5 et 0,8 (recommandés) : les trois règles passent ; sans levier aussi', () => {
    const c = noseVolumeTransition(specOf(volumeCase('droit', { volume: { infratip: 0.5, sill: 0.8 } })));
    for (const id of ['vol.nose.infratip-depth', 'vol.nose.infratip-bite', 'vol.nose.sill-lip']) expect(by(noseVolumeTransition(specOf(volumeCase('droit'))), id).ok, `${id} sans levier`).toBe(true);
    for (const id of ['vol.nose.infratip-depth', 'vol.nose.infratip-bite', 'vol.nose.sill-lip']) expect(by(c, id).ok, id).toBe(true);
  });
  it('défaut injecté : levier commandé sans creux mesuré (infratip 0,5 annoncé, 0 rendu) fait échouer la profondeur', () => {
    const f = transitionFacts(specOf(volumeCase('droit', { volume: { infratip: 0 } })));
    expect(by(transitionChecks({ ...f, commanded: 0.0035 }), 'vol.nose.infratip-depth').ok).toBe(false);
    expect(by(transitionChecks(f), 'vol.nose.infratip-depth').ok).toBe(true);
  });
  it('défaut injecté : seuil annoncé mais absent fait échouer la saillie', () => {
    const f = transitionFacts(specOf(volumeCase('droit', { volume: { sill: 0 } })));
    expect(by(transitionChecks({ ...f, sill: 1 }), 'vol.nose.sill-lip').ok).toBe(false);
    expect(by(transitionChecks(f), 'vol.nose.sill-lip').ok).toBe(true);
  });
});
