import { describe, expect, it } from 'vitest';
import { merge2 } from '../scripts/lib/mouth-boards-2';
import { mouthPixelChecks } from '../scripts/lib/mouth-pixels';

/** Rendu rasterisé réel (resvg) : la cohérence lumière ↔ ombres de la cavité est mesurée sur les PIXELS, pas sur le balisage. */
const spec = (light: object, mouth: object = {}) => ({ seed: 321, focus: 'mouth', light, patch: { anatomyEngine: 'structured', ...merge2({ mouth: { open: 1, ...mouth } }) } }) as never;
const fails = (c: ReturnType<typeof mouthPixelChecks>): string[] => c.filter((x) => !x.ok && x.severity === 'error').map((x) => `${x.id} ${x.value.toFixed(4)}`);

describe('vérification de rendu au niveau des pixels', () => {
  it('lumière à droite : l\'ombre de la cavité est plus forte à gauche ; à gauche : l\'inverse', () => {
    expect(fails(mouthPixelChecks(spec({ azimuthDeg: 90, elevationDeg: 40 }), { lightSide: 1 }))).toEqual([]);
    expect(fails(mouthPixelChecks(spec({ azimuthDeg: 270, elevationDeg: 40 }), { lightSide: -1 }))).toEqual([]);
  });
  it('lumière du haut : la voûte reçoit plus d\'ombre que le plancher', () => {
    expect(fails(mouthPixelChecks(spec({ azimuthDeg: 0, elevationDeg: 28 }), { lightTop: true }))).toEqual([]);
  });
  it('CONTRÔLE NÉGATIF : une lumière à droite jugée « à gauche » doit échouer (le contrôle discrimine)', () => {
    expect(fails(mouthPixelChecks(spec({ azimuthDeg: 90, elevationDeg: 40 }), { lightSide: -1 })).some((f) => f.startsWith('mouth-px-shadow-opposite-light'))).toBe(true);
  });
  it('style : dents nettement plus claires que la cavité, cavité non plate, couche perceptible', () => {
    const c = mouthPixelChecks(spec({ azimuthDeg: 330, elevationDeg: 55 }));
    for (const id of ['mouth-px-teeth-lighter-than-cavity', 'mouth-px-cavity-has-depth', 'mouth-px-light-layer-visible', 'mouth-px-cavity-not-black']) expect(c.find((x) => x.id === id)!.ok, id).toBe(true);
  });
  it('lumière de cavité coupée : le contrôle de visibilité de la couche le signale (avertissement)', () => {
    const c = mouthPixelChecks(spec({ azimuthDeg: 330, elevationDeg: 55 }, { cavityLight: { mode: 'off' } }));
    expect(c.find((x) => x.id === 'mouth-px-light-layer-visible')!.ok).toBe(false);
  });
});
