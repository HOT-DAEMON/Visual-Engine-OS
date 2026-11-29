import { describe, expect, it } from 'vitest';
import { generateRandomFace, SceneSpec } from '../src';
import { placedEyesByHost } from '../src/anatomy/placed';
import { hostEyesOf } from '../src/render/head-3d';
import { pupilResponseFactor } from '../src/geometry/eye';
import { checkEyeAppearance } from '../src/verify/eye-appearance';
import { EyeSpec } from '../src/schema';
import type { HostSpec } from '../src/schema';

/** PASSE 22 — `pupil.response.follow` dans le rendu des têtes en rotation (`head-3d-eyes.ts`) et dans `checkEyeAppearance`. */
const FACE = generateRandomFace(12, { id: 'f0', transform: { x: 150, y: 220, scale: 0.8 } } as never);
/** Étendue en x du contour de pupille de l'œil gauche de la tête 3D (en U) : proportionnelle à `size` pour toutes les formes (une fente verticale ne réagit que sur son axe étroit). */
const pupilReach = (response: object, sceneIntensity?: number, shape = 'round'): number => {
  const objects = FACE.objects.map((o: any) => (o.kind === 'eye' ? { ...o, archetype: null, pupil: { ...o.pupil, shape, size: 0.3, response } } : o));
  const sc = SceneSpec.parse({ width: 700, height: 460, objects: [...objects, { kind: 'head_3d', id: 't0', host: 'f0', resolution: 1 }] });
  const e = hostEyesOf(sc.objects.find((o) => o.kind === 'host') as HostSpec, placedEyesByHost(sc).get('f0') ?? [], sceneIntensity)!;
  return Math.max(...e.left.pupil.contours[0]!.map((q) => Math.abs(q.x)));
};

describe('follow dans les têtes en rotation (passe 22)', () => {
  it('follow = 0 : la pupille de la tête ne dépend pas de l’intensité de la scène', () => {
    const r = { model: 'circular', light: 0.5, follow: 0 };
    expect(pupilReach(r, 0.15)).toBe(pupilReach(r, 1));
    expect(pupilReach(r, 0.15)).toBe(pupilReach(r));
  });
  it('follow = 1 : dilatée en scène sombre, contractée en scène vive, valeur historique sans intensité', () => {
    const r = { model: 'circular', light: 0.5, follow: 1 };
    const dark = pupilReach(r, 0.15), bright = pupilReach(r, 1), none = pupilReach(r);
    expect(dark).toBeGreaterThan(none); expect(bright).toBeLessThan(none);
    expect(dark / bright).toBeCloseTo(pupilResponseFactor('circular', 0.15) / pupilResponseFactor('circular', 1), 2);
  });
  it('modèle fixed : inerte quelle que soit la scène', () => {
    const r = { model: 'fixed', light: 0.5, follow: 1 };
    expect(pupilReach(r, 0.15)).toBe(pupilReach(r, 1));
  });
  // Pupille NON ronde : `pupilContours` lit `size` (la pupille ronde par défaut lit `pupil.size` déjà résolu, elle ne voyait pas le défaut) ; `archetype: null` : l'archétype des visages générés impose une pupille ronde de 0,32.
  for (const shape of ['star', 'diamond', 'slit_vertical'] as const) it(`la réponse lumineuse n’est appliquée qu’UNE fois (pupille ${shape} ; double application corrigée)`, () => {
    const neutral = pupilReach({ model: 'circular', light: 0.5, follow: 0 }, undefined, shape);
    const dim = pupilReach({ model: 'circular', light: 0.2, follow: 0 }, undefined, shape);
    expect(dim / neutral).toBeCloseTo(pupilResponseFactor('circular', 0.2), 1);   // 1,27 — et non 1,27² = 1,61
  });
});

describe('checkEyeAppearance lit l’intensité de scène (passe 22)', () => {
  const eye = (follow: number) => EyeSpec.parse({ kind: 'eye', id: 'e', shape: { width: 240, height: 130 }, pupil: { size: 0.5, response: { model: 'circular', light: 0.5, follow } }, appearance: { shading: { highlightBand: 1 } } });
  const gap = (follow: number, I?: number) => checkEyeAppearance(eye(follow), 40, 60, 1, I).find((c) => c.id === 'band-clear-of-pupil')!.value;
  it('follow = 0 : marge de bande identique pour toute intensité', () => { expect(gap(0, 0.1)).toBe(gap(0, 1)); expect(gap(0, 1)).toBe(gap(0)); });
  it('follow = 1 : la pupille dilatée en scène sombre réduit la marge de la bande', () => { expect(gap(1, 0.1)).toBeLessThan(gap(1, 1)); });
});

import { clearHighlightOfPupil, pupilKeepOut } from '../src/geometry/eye';
import { highlightOffsets, irisRadii } from '../src/render/eye/helpers';
import { lightVector } from '../src';

describe('reflet primaire quand la pupille ne laisse aucune place (passe 22)', () => {
  const L = lightVector({ azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: 1 });
  const reachIn = (c: readonly (readonly { x: number; y: number }[])[], u: { x: number; y: number }): number => Math.max(...c.flatMap((k) => k.map((q) => q.x * u.x + q.y * u.y)));
  const mk = (shape: string, size: number) => EyeSpec.parse({ kind: 'eye', id: 'e', shape: { width: 240, height: 130 }, pupil: { shape, size } });
  /** Recouvrement du disque par la pupille (> 0 = chevauche) pour une position donnée. */
  const overlap = (e: ReturnType<typeof mk>, at: { x: number; y: number }): number => {
    const { rx, ry } = irisRadii(e), ko = pupilKeepOut(e, rx, ry)!, d = Math.hypot(at.x, at.y), u = { x: at.x / d, y: at.y / d };
    return reachIn(ko, u) + e.highlights.primary.size * rx - d;
  };
  for (const [shape, size] of [['star', 0.7], ['cross', 0.6], ['cross', 0.7]] as const) it(`${shape} ${size} : le disque reste dans l’iris et la pupille a bien une étendue dans la direction du reflet`, () => {
    const e = mk(shape, size), { rx, ry } = irisRadii(e), ko = pupilKeepOut(e, rx, ry)!, r = e.highlights.primary.size * rx, o = highlightOffsets(e, L).primary, d = Math.hypot(o.x, o.y), u = { x: o.x / d, y: o.y / d };
    expect(d + r).toBeLessThanOrEqual(1 / Math.hypot(u.x / rx, u.y / ry) + 1e-6);
    expect(reachIn(ko, u)).toBeGreaterThan(0);
  });
  it('jamais plus de recouvrement que la position demandée, jamais plus près du centre (balayage de 6 formes × 8 tailles × 12 directions)', () => {
    for (const shape of ['slit_vertical', 'slit_horizontal', 'star', 'cross', 'diamond', 'keyhole']) for (const size of [0.2, 0.3, 0.4, 0.5, 0.6, 0.65, 0.7, 0.7]) {
      const e = mk(shape, size), { rx, ry } = irisRadii(e), ko = pupilKeepOut(e, rx, ry)!, r = e.highlights.primary.size * rx;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * 2 * Math.PI, at = { x: Math.cos(a) * 0.5 * rx, y: Math.sin(a) * 0.5 * ry };
        const out = clearHighlightOfPupil(at, r, ko, rx, ry);
        expect(overlap(e, out)).toBeLessThanOrEqual(overlap(e, at) + 1e-6);
        expect(Math.hypot(out.x, out.y)).toBeGreaterThanOrEqual(Math.hypot(at.x, at.y) - 1e-6);
      }
    }
  });
  it('étoile 0,7 et croix 0,6 / 0,7 à la lumière de référence : recouvrement réduit d’au moins 80 % (mesuré : 39 → 1,8 ; 39 → 1,5 ; 45 → 7,4)', () => {
    for (const [shape, size, before] of [['star', 0.7, 39.3], ['cross', 0.6, 38.6], ['cross', 0.7, 45.4]] as const) {
      const e = mk(shape, size), o = highlightOffsets(e, L).primary;
      expect(overlap(e, o)).toBeLessThan(0.2 * before);
    }
  });
});
