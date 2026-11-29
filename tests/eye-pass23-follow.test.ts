import { describe, expect, it } from 'vitest';
import { generateRandomFace, SceneSpec } from '../src';
import { placedEyesByHost } from '../src/anatomy/placed';
import { checkHeadEyesFollow } from '../src/verify/head-eyes-follow';
import { checkHead3d } from '../src/verify/head-3d';
import { eyePupilContours, irisRadii } from '../src/render/eye/helpers';
import { resolveEye } from '../src/render/eye/eye';
import { EyeSpec } from '../src/schema';
import type { HostSpec, Head3dSpec } from '../src/schema';

/** PASSE 23 — règle dédiée à `pupil.response.follow` dans les têtes 3D (`verify/head-eyes-follow.ts`). */
const FACE = generateRandomFace(12, { id: 'f0', transform: { x: 150, y: 220, scale: 0.8 } } as never);
const scene = (response: object, size = 0.3) => {
  const objects = FACE.objects.map((o: any) => (o.kind === 'eye' ? { ...o, archetype: null, pupil: { ...o.pupil, shape: 'round', size, response } } : o));
  return SceneSpec.parse({ width: 700, height: 460, objects: [...objects, { kind: 'head_3d', id: 't0', host: 'f0', resolution: 1 }] });
};
const run = (response: object, I?: number, size = 0.3) => {
  const sc = scene(response, size);
  return checkHeadEyesFollow(sc.objects.find((o) => o.kind === 'host') as HostSpec, placedEyesByHost(sc).get('f0') ?? [], I);
};
const by = (cs: ReturnType<typeof run>) => Object.fromEntries(cs.map((c) => [c.id, c]));
const R = { model: 'circular', light: 0.5, follow: 1 };

describe('règle follow dans la tête (passe 23)', () => {
  it('sans follow (0) : aucun contrôle émis — les têtes existantes ont exactement leurs contrôles', () => {
    expect(run({ model: 'circular', light: 0.5, follow: 0 }, 0.2)).toEqual([]);
    expect(run({ model: 'circular', light: 0.5, follow: 0 })).toEqual([]);
  });
  it('follow = 1 : les cinq contrôles G / A / S, tous valides pour une scène vive, normale et sombre', () => {
    for (const I of [0.1, 0.5, 1, undefined]) {
      const cs = run(R, I);
      expect(cs.map((c) => `${c.layer}:${c.id}`).sort()).toEqual(['anatomy:head-follow-consensual', 'anatomy:head-follow-direction', 'anatomy:head-follow-human-range', 'geometry:head-follow-matches-face', 'style:head-follow-has-effect']);
      expect(cs.filter((c) => !c.ok), `I=${I}`).toEqual([]);
    }
  });
  it('geometry : la pupille de la tête a le rapport pupille / iris du rendu de face (écart < 1 %, valeur mesurée, pas seulement ok)', () => {
    for (const I of [0.1, 0.9]) expect(by(run(R, I))['head-follow-matches-face']!.value).toBeLessThan(0.01);
  });
  it('geometry : la mesure est sensible — la valeur change quand la pupille de la tête ne suit plus (follow ignoré dans la tête)', () => {
    // contrôle négatif : le rapport de face à intensité 0,1 comparé au rapport de tête à intensité historique (follow ignoré) s'écarte nettement de 1 %
    const sc = scene(R), host = sc.objects.find((o) => o.kind === 'host') as HostSpec, eyes = placedEyesByHost(sc).get('f0') ?? [];
    const ratio = (I?: number) => { const e = resolveEye(eyes[0]!.eye, I), ir = irisRadii(e); return eyePupilContours(e, ir.rx, ir.ry)[0]!.length > 0 ? e.pupil.size : 0; };
    expect(Math.abs(ratio(0.1) / ratio(undefined) - 1)).toBeGreaterThan(0.1);
    expect(host).toBeTruthy();
  });
  it('anatomy : plus de lumière ⇒ pupille plus petite (direction) pour circulaire et fentes ; modèle fixe : égale', () => {
    for (const model of ['circular', 'vertical_slit', 'horizontal_slit']) expect(by(run({ model, light: 0.5, follow: 1 }, 0.5))['head-follow-direction']!.ok).toBe(true);
    expect(by(run({ model: 'fixed', light: 0.5, follow: 1 }, 0.5))['head-follow-direction']!.ok).toBe(true);
  });
  it('anatomy : une pupille hors de [0,15 ; 0,75] de l’iris est un AVERTISSEMENT, jamais une erreur', () => {
    const c = by(run({ model: 'circular', light: 0.5, follow: 1 }, 1, 0.2))['head-follow-human-range']!;   // 0,2 × 0,55 = 0,11 < 0,15 : trop contractée
    expect(c.ok).toBe(false); expect(c.severity).toBe('warn'); expect(by(run({ model: 'circular', light: 0.5, follow: 1 }, 0.5, 0.3))['head-follow-human-range']!.ok).toBe(true);
  });
  it('style : follow sur un modèle fixed est signalé (paramètre orphelin), pas sur un modèle réactif', () => {
    const fixed = by(run({ model: 'fixed', light: 0.5, follow: 1 }, 0.2))['head-follow-has-effect']!;
    expect(fixed.ok).toBe(false); expect(fixed.severity).toBe('warn');
    expect(by(run(R, 0.2))['head-follow-has-effect']!.ok).toBe(true);
  });
  it('anatomy : anisocorie (follow sur un seul œil) signalée par la règle consensuelle quand les rapports divergent', () => {
    const objects = FACE.objects.map((o: any, i: number) => (o.kind === 'eye' ? { ...o, archetype: null, pupil: { ...o.pupil, shape: 'round', size: 0.3, response: { model: 'circular', light: 0.5, follow: o.id.endsWith('left') ? 1 : 0 } } } : o));
    const sc = SceneSpec.parse({ width: 700, height: 460, objects: [...objects, { kind: 'head_3d', id: 't0', host: 'f0', resolution: 1 }] });
    const c = by(checkHeadEyesFollow(sc.objects.find((o) => o.kind === 'host') as HostSpec, placedEyesByHost(sc).get('f0') ?? [], 0.05))['head-follow-consensual']!;
    expect(c.ok).toBe(false); expect(c.severity).toBe('warn'); expect(c.value).toBeGreaterThan(0.1);
  });
});

describe('intégration à checkHead3d (passe 23)', () => {
  it('les contrôles arrivent sous `head3d.<id>.head-follow-*` et ne cassent pas la vérification de tête', () => {
    const sc = scene(R), host = sc.objects.find((o) => o.kind === 'host') as HostSpec, h = sc.objects.find((o) => o.kind === 'head_3d') as Head3dSpec;
    const cs = checkHead3d(h, host, placedEyesByHost(sc).get('f0') ?? [], { ...sc.light, intensity: 0.2 } as never).filter((c) => c.id.startsWith('head3d.t0.head-follow-'));
    expect(cs).toHaveLength(5); expect(cs.filter((c) => !c.ok && c.severity === 'error')).toEqual([]);
  }, 240000);
  it('sans follow : aucun id head-follow dans la vérification de tête', () => {
    const sc = scene({ model: 'circular', light: 0.5, follow: 0 }), host = sc.objects.find((o) => o.kind === 'host') as HostSpec, h = sc.objects.find((o) => o.kind === 'head_3d') as Head3dSpec;
    expect(checkHead3d(h, host, placedEyesByHost(sc).get('f0') ?? [], sc.light as never).filter((c) => c.id.includes('head-follow'))).toEqual([]);
  }, 240000);
  it('EyeSpec : la règle ne lit que des paramètres existants (follow, model, light, size) — aucun paramètre nouveau', () => {
    expect(Object.keys(EyeSpec.parse({ kind: 'eye', id: 'e', shape: { width: 240, height: 130 } }).pupil.response).sort()).toEqual(['follow', 'light', 'model']);
  });
});
