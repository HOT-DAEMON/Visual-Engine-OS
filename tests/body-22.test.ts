import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { classifyHead, HEAD_SKIN } from '../src/body/head-mask';
import { parseHex } from '../src/core/color';
import { CLAVICLE_EXPOSED_MAX_PX, clavicleExposure } from '../src/verify/body-22';
import { labOf } from '../src/verify/skin-tint';
import { BG } from '../scripts/lib/body-host';
import { backFigure } from '../scripts/lib/figure-back';
import { backTint } from '../scripts/lib/tint-back';

const VB = '40 -10 300 330', bgRgb = [1, 3, 5].map((q) => parseInt(BG.slice(q, q + 2), 16)) as [number, number, number];
const base = { skinAnchor: 'seam' as const, neckForward: 'auto' as const, vol: { torso: { neckLean: 1 } } };
const dE = (a: readonly number[], b: readonly number[]): number => { const p = labOf([a[0]!, a[1]!, a[2]!]), q = labOf([b[0]!, b[1]!, b[2]!]); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

describe('itération 22 — cheveux blancs : la classe PEAU de la couche tête exige la teinte de la peau', () => {
  // Part des pixels classés PEAU dont la chroma est inférieure à la moitié de celle de la peau de l'hôte : ce sont des cheveux gris ou blancs.
  const greyShare = (headSkinAB: number | false): number => {
    const f = backFigure('adultFemale', 11, 180, VB, 900, 'auto', { ...base, persona: { sex: 'female', age: 70 }, headSkinAB }), r = new Resvg(f.compose(false, true)).render(), px = r.pixels as unknown as Uint8Array;
    const cls = classifyHead({ data: px, width: r.width, height: r.height }, bgRgb, 12, 90, parseHex(f.skin), 25, headSkinAB === false ? undefined : headSkinAB), sk = labOf(parseHex(f.skin)), c0 = Math.hypot(sk[1], sk[2]);
    let n = 0, grey = 0; for (let i = 0; i < cls.length; i++) if (cls[i] === HEAD_SKIN) { n++; const l = labOf([px[i * 4]!, px[i * 4 + 1]!, px[i * 4 + 2]!]); if (Math.hypot(l[1], l[2]) < 0.5 * c0) grey++; }
    return n ? grey / n : 0;
  };
  it('femme de 70 ans, hôte 11, 180° : avant (ΔE seul) la peau est faite de cheveux blancs (> 90 %) ; défaut < 10 %', () => {
    expect(greyShare(false)).toBeGreaterThan(0.9);
    expect(greyShare(9)).toBeLessThan(0.1);
  }, 180000);
});

describe('itération 22 — nuque cachée par les cheveux : référence = la même tête sans cheveux', () => {
  it('hôte 3, adultMale, 180° : source `bald`, mesurable, ΔE76 ≤ 3 et contrôle écarté ≤ 3 ; ancien repli (couleur de base) ≥ 5 points plus loin', () => {
    const now = backFigure('adultMale', 3, 180, VB, 900, 'auto', base), old = backFigure('adultMale', 3, 180, VB, 900, 'auto', { ...base, napeFromBald: false });
    expect(now.napeSource).toBe('bald'); expect(old.napeSource).toBe('host');
    const tn = backTint(now, 3, VB), to = backTint(old, 3, VB);
    expect(tn.hiddenNapeRef).toBe(true); expect(tn.dE76!).toBeLessThanOrEqual(3); expect(tn.heldOutDE76!).toBeLessThanOrEqual(3);
    expect(dE(to.bodyRgb!, now.napeTarget)).toBeGreaterThan(5); // négatif réel : même référence, corps de l'ancien rendu
  }, 180000);
  it('nuque visible (homme de 70 ans, hôte 11) : la référence chauve imposée donne le même corps que la vraie nuque (≤ 1 ΔE)', () => {
    const o = { ...base, persona: { sex: 'male' as const, age: 70 } }, a = backTint(backFigure('adultMale', 11, 180, VB, 900, 'auto', o), 11, VB), b = backTint(backFigure('adultMale', 11, 180, VB, 900, 'auto', { ...o, napeFromBald: 'force' }), 11, VB);
    expect(dE(a.bodyRgb!, b.bodyRgb!)).toBeLessThanOrEqual(1);
  }, 180000);
});

describe('itération 22 — bouts de clavicule visibles de dos (G-buffer), adultes', () => {
  it('limite levée à l\'itération 23 : `clavicleFit: false` redonne l\'ancien rendu (`obese` hôte 7 > 50 px) ; clavicleTipAdult 0,22 le réduit sans l\'annuler', () => {
    const ex = (adult?: number) => { const f = backFigure('obese', 7, 180, VB, 900, 'auto', { ...base, clavicleFit: false, vol: { torso: { neckLean: 1, ...(adult === undefined ? {} : { clavicleTipAdult: adult }) } } }); return clavicleExposure(f.set, f.camera, f.skin).max; };
    const d = ex(), r = ex(0.22);
    expect(d).toBeGreaterThan(CLAVICLE_EXPOSED_MAX_PX); expect(r).toBeLessThan(d); expect(r).toBeGreaterThan(0);
  }, 180000);
});
