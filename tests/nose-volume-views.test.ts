import { describe, expect, it } from 'vitest';
import { LIT, specOf, volumeCase } from '../scripts/nose-volume/kit';
import { noseVolume } from '../src/head-turntable/nose-volume/mesh';
import { CONTACT_FAR, CONTACT_NEAR, noseFaceShadowHit, type CastHit } from '../src/head-turntable/nose-volume/light';
import { noseCore, CREASE_HI, CREASE_LO } from '../src/head-turntable/nose-volume/core';
import { noseVolumeViews, viewFacts } from '../src/head-turntable/nose-volume/verify-views';
import { withRig } from '../src/head-turntable/roll';

/** docs/NOSE-VOLUME-SHADOW.md et NOSE-VOLUME-VIEWS.md : cœur d'ombre du nez et vérification des vues. */
const by = (c: ReturnType<typeof noseVolumeViews>, id: string): ReturnType<typeof noseVolumeViews>[number] => c.find((q) => q.id === id)!;

describe('cœur d\'ombre : fonction pure', () => {
  it('rien sans levier, rien en pleine lumière, rien sans contact ni pli', () => {
    expect(noseCore(0, 1, 1, 0, false)).toBe(0);
    expect(noseCore(0.6, 1, 1, 1, false)).toBe(0);
    expect(noseCore(0.6, 0, 0, 0, false)).toBe(0);
  });
  it('contact plein ou pli profond dans l\'ombre : cœur = levier ; bord net en cel, progressif en soft', () => {
    expect(noseCore(0.6, 1, 0, 0, false)).toBeCloseTo(0.6, 6);
    expect(noseCore(0.6, 0, CREASE_HI + 0.05, 0, false)).toBeCloseTo(0.6, 6);
    expect(noseCore(0.6, 0, CREASE_LO - 0.01, 0, false)).toBe(0);
    expect(noseCore(0.6, 0, (CREASE_LO + CREASE_HI) / 2 - 0.05, 0, true)).toBeGreaterThan(0);   // soft : le pli s'amorce plus tôt
    expect(noseCore(0.6, 0, (CREASE_LO + CREASE_HI) / 2 - 0.05, 0, false)).toBe(0);
  });
  it('la part de cœur décroît avec la lumière reçue', () => {
    expect(noseCore(0.6, 1, 0, 0.5, false)).toBeCloseTo(0.3, 6);
  });
});

describe('proximité du contact de l\'ombre portée (light.ts)', () => {
  const spec = specOf(volumeCase('droit')), F = noseVolume(spec).field, view = withRig({ yaw: 0, pitch: 0, roll: 0 }, spec), hit = noseFaceShadowHit(spec, view, LIT, 0.24), out: CastHit = { s: 0, near: 0 };
  it('`near` reste dans 0 … 1 et n\'existe que dans l\'ombre pleine', () => {
    const y = F.box.y1 - 0.03; let near = 0, lit = 0;
    for (let i = 0; i < 80; i++) {
      const x = F.anchors.tip.x - 0.01 - i * 0.0018; hit({ x, y, z: F.face(x, y) }, out);
      expect(out.near).toBeGreaterThanOrEqual(0); expect(out.near).toBeLessThanOrEqual(1);
      if (out.near > 0) { near++; expect(out.s).toBe(1); } else if (out.s === 0) lit++;
    }
    expect(near).toBeGreaterThan(5);   // il y a bien des points de contact sur la joue ombrée
    expect(lit + near).toBeGreaterThan(0);
  });
  it('plus le point est loin de l\'occulteur, moins il y a de cœur (distances du contact)', () => {
    expect(CONTACT_NEAR).toBeLessThan(CONTACT_FAR);
    const y = F.box.y1 - 0.03, xs = Array.from({ length: 80 }, (_, i) => F.anchors.tip.x - 0.01 - i * 0.0018), nears = xs.map((x) => { hit({ x, y, z: F.face(x, y) }, out); return out.s === 1 ? out.near : -1; }).filter((v) => v >= 0);
    expect(Math.max(...nears)).toBeGreaterThan(Math.min(...nears));
  });
});

describe('vérification des vues sur le nez droit (graine 102)', () => {
  it('le cœur d\'ombre par défaut passe les trois règles', () => {
    const c = noseVolumeViews(specOf(volumeCase('droit', { volume: { material: { shading: 'computed' } } })));
    for (const id of ['vol.nose.creases-in-shadow', 'vol.nose.shadow-tones', 'vol.nose.view-coherence']) expect(by(c, id).ok, `${id} = ${by(c, id).value}`).toBe(true);
  }, 120_000);
  it('défaut injecté : sans cœur d\'ombre, les plis se perdent dans l\'ombre et le profil s\'aplatit', () => {
    const c = noseVolumeViews(specOf(volumeCase('droit', { volume: { material: { shading: 'computed', core: 0 } } })));
    expect(by(c, 'vol.nose.creases-in-shadow').ok).toBe(false);
    // LIMITE CONNUE (docs/NOSE-TRANSITIONS-2.md) : depuis les raccords de la base, la vue la moins marquée sur `droit` est la FACE et non plus le profil, et
    // `vol.nose.view-coherence` ne détecte plus ce défaut (0,78 sain, 0,81 injecté). La règle est inchangée ; l'aplatissement du profil est vérifié à la source.
    const sound = specOf(volumeCase('droit', { volume: { material: { shading: 'computed' } } })), hurt = specOf(volumeCase('droit', { volume: { material: { shading: 'computed', core: 0 } } }));
    expect(viewFacts(hurt, 90, 0).edge).toBeLessThan(viewFacts(sound, 90, 0).edge * 0.85);
  }, 120_000);
});
