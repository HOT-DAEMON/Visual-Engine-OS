import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { agingOf } from '../src/generation/persona';
import { COLLAR_STEP_MAX, collarMeasure } from '../src/verify/body-12';
import { shoulderSpecks } from '../src/verify/body-21';
import { CLAVICLE_EXPOSED_MAX_PX, clavicleChecks, clavicleExposure } from '../src/verify/body-22';
import { BG } from '../scripts/lib/body-host';
import { backFigure } from '../scripts/lib/figure-back';
import { backTint } from '../scripts/lib/tint-back';

const params = (seed: number, persona?: { sex: 'female' | 'male'; age: number }): Record<string, any> => generateRandomFace(seed, { id: 'f', ...(persona ? { persona } : {}) }).params as never;
const lum = (hex: string): number => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number], VB = '40 -10 300 330';
const probe = (arch: string, seed: number, w: number, o: Parameters<typeof backFigure>[6]): Parameters<typeof collarMeasure>[0] => { const f = backFigure(arch, seed, 180, VB, w, 0.12, o), r = new Resvg(f.svg).render(); return { img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: w / 300, originY: -10, clipY: f.clipY, cx: 0 }; };

describe('itération 21 — persona (sexe, âge) du générateur de visages', () => {
  it.each([3, 11, 42])('hôte %i : sans persona le visage est identique, et un persona ne touche ni les yeux ni le nez (flux de tirage non perturbé)', (s) => {
    const a = params(s), b = params(s, { sex: 'female', age: 30 }), c = params(s, { sex: 'male', age: 70 });
    expect(JSON.stringify(params(s))).toBe(JSON.stringify(a));
    for (const k of ['eyeLine', 'eyeGap', 'nose', 'ears', 'templeY', 'jawY']) { expect(JSON.stringify(b[k]), k).toBe(JSON.stringify(a[k])); expect(JSON.stringify(c[k]), k).toBe(JSON.stringify(a[k])); }
  }, 60000);
  it.each([3, 11, 42])('hôte %i, femme de 30 ans : mâchoire et menton plus étroits, cou plus fin, aucune pilosité, coiffure du lot féminin', (s) => {
    const a = params(s), f = params(s, { sex: 'female', age: 30 });
    expect(f.jawWidth).toBeLessThan(a.jawWidth); expect(f.chinWidth).toBeLessThan(a.chinWidth); expect(f.neck.width).toBeLessThan(0.9 * a.neck.width);
    expect([f.facialHair.mustache, f.facialHair.beard]).toEqual(['none', 'none']); expect(['long', 'bob', 'ponytail', 'bun', 'braids']).toContain(f.hair.style);
  }, 60000);
  it.each([3, 11, 42])('hôte %i, 70 ans : cheveux nettement plus clairs, cou plus long ; 30 ans : cheveux et cou inchangés', (s) => {
    const a = params(s), o = params(s, { sex: 'male', age: 70 }), y = params(s, { sex: 'male', age: 30 });
    expect(lum(o.hair.color)).toBeGreaterThan(lum(a.hair.color) + 40); expect(o.neck.length / a.neck.length).toBeGreaterThan(1.15); expect(o.neck.length / a.neck.length).toBeLessThan(1.3);
    expect(y.hair.color).toBe(a.hair.color); expect(y.neck.length).toBe(a.neck.length);
  }, 60000);
  it('agingOf : 0 jusqu\'à 35 ans, 1 à partir de 75 ans, linéaire entre', () => { expect([agingOf(20), agingOf(35), agingOf(55), agingOf(75), agingOf(90)]).toEqual([0, 0, 0.5, 1, 1]); });
  it('surcharge explicite l\'emporte : hair.color imposé est conservé à 70 ans', () => {
    const p = generateRandomFace(11, { id: 'f', persona: { sex: 'male', age: 70 }, hair: { color: '#112233' } }).params as Record<string, any>;
    expect(p.hair.color).toBe('#112233');
  }, 60000);
});

describe('itération 21 — teinte à 135° : cible = nuque de la tête, gain calé sur la bande mesurée (hôte 3)', () => {
  it('elderMale : NÉGATIF RÉEL (ancienne cible, napeTargetFrom 999) ΔE76 > 3 ; défaut ≤ 3, contrôle écarté ≤ 3', () => {
    const o = { skinAnchor: 'seam' as const, neckForward: 'auto' as const, vol: { torso: { neckLean: 1 } } }, VBt = VB;
    const old = backTint(backFigure('elderMale', 3, 135, VBt, 900, 'auto', { ...o, napeTargetFrom: 999 }), 3, VBt), now = backTint(backFigure('elderMale', 3, 135, VBt, 900, 'auto', o), 3, VBt);
    expect(old.dE76).toBeGreaterThan(3); expect(now.dE76!).toBeLessThanOrEqual(3); expect(now.heldOutDE76!).toBeLessThanOrEqual(3);
  }, 180000);
});

describe('itération 21 — éclat blanc de la clavicule des enfants à la jonction épaule / bras de dos (hôte 7)', () => {
  const o = { bodyOutline: 1.2, skinAnchor: 'seam' as const, neckForward: 'auto' as const };
  // Itération 22 : le détecteur d'images (`shoulderSpecks`, seuil de luminance 170) devenait faux positif avec la teinte de nuque réelle de l'hôte 7 (reflet de 16 px) et était aveugle sur les hôtes 3 et 11 ; le critère de ces deux cas est maintenant l'os visible dans le G-buffer (`clavicleExposure`, indépendant de la couleur).
  it.each(['toddler', 'child'])('%s : défaut → clavicule non visible (≤ 50 px) ; ancienne portée 0,38 → visible (négatif réel par paramètre)', (a) => {
    const f = backFigure(a, 7, 180, VB, 900, 0.12, { ...o, vol: { torso: { neckLean: 1 } } }), g = backFigure(a, 7, 180, VB, 900, 0.12, { ...o, vol: { torso: { neckLean: 1, clavicleTipChild: 0.38 } } });
    expect(clavicleChecks(clavicleExposure(f.set, f.camera, f.skin)).every((c) => c.ok)).toBe(true);
    expect(clavicleExposure(g.set, g.camera, g.skin).max).toBeGreaterThan(CLAVICLE_EXPOSED_MAX_PX);
  }, 180000);
  it('LIMITE DOCUMENTÉE : le détecteur signale encore 1 fragment (sterno-cléido-mastoïdien, pas la clavicule) sur teenMale hôte 7', () => {
    expect(shoulderSpecks(probe('teenMale', 7, 900, { ...o, vol: { torso: { neckLean: 1 } } })).count).toBeGreaterThan(0);
  }, 120000);
});

describe('itération 21 — marge de la marche du col, hôte 7 (rendu ×2 : heightPx 2800)', () => {
  it('adultMale : marche ≤ seuil à 3 et à 6 px/unité, marge ≥ 1 point à 6 px/unité', () => {
    const a = collarMeasure(probe('adultMale', 7, 900, {})).step, b = collarMeasure(probe('adultMale', 7, 1800, { heightPx: 2800 })).step;
    expect(a).toBeLessThanOrEqual(COLLAR_STEP_MAX); expect(b).toBeLessThanOrEqual(COLLAR_STEP_MAX - 0.01);
  }, 240000);
});
