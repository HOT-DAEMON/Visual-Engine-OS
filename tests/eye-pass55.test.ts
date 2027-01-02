import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { IRIS_REGISTRY } from '../src/generation/eye-iris-registry';
import { samplePaint } from '../src/head-turntable/eye-host-look';
import { resolveEye } from '../src/render/eye/eye';
import { paintShapes } from '../src/render/svg-paint';
import { hostEyeLook } from '../src/render/head-3d-eye-look';
import { irisAtoms } from '../src/head-turntable/eye-host-look';
import { EyeSpec } from '../src/schema';
import { EYE_RELATIONS, eyeRelations, verifyEyeRelations } from '../src/verify/eye-relations';
import { verifyEyePixels } from '../src/verify/eye-pixels';
import { isolatedEye } from '../scripts/eye-iris-fidelity';
import { resvgRaster } from '../scripts/lib/resvg-raster';

const faceEye = (seed: number): Record<string, any> => (generateRandomFace(seed, { id: 'f', transform: { x: 320, y: 420, scale: 1 } } as never).objects as any[]).find((o) => o.kind === 'eye');
const failed = (eye: unknown): string[] => verifyEyePixels(eye, resvgRaster).filter((c) => !c.ok).map((c) => c.id);

describe('passe 55 — graphe des relations (§ 9)', () => {
  it('chaque arête tient et propage la source vers la cible', () => {
    for (const seed of [1, 2, 3, 5, 8, 13]) {
      const e = { ...faceEye(seed), periocular: { visibility: 0.8, volume: 0.6, cheekJoin: {} } };
      for (const r of eyeRelations(e)) {
        if (r.margin !== null) expect(r.margin, `${r.id} graine ${seed}`).toBeGreaterThanOrEqual(0);
        if (r.propagated !== null) expect(r.propagated, `${r.id} graine ${seed}`).toBeGreaterThan(1e-6);
      }
      expect(verifyEyeRelations(e).every((c) => c.ok)).toBe(true);
    }
  }, 120000);
  it('contre-exemple : un sourcil descendu dans l’œil est vu', () => {
    const e = resolveEye(EyeSpec.parse({ ...faceEye(3), eyebrow: {} }));
    const broken = { ...e, eyebrow: { ...e.eyebrow!, gap: -1.5 } };
    expect(EYE_RELATIONS.find((r) => r.id === 'pli-sourcil')!.holds(broken)).toBeLessThan(0);
  });
});

describe('passe 55 — vérification sur pixels', () => {
  const base = (): Record<string, any> => isolatedEye(IRIS_REGISTRY[0]!.id) as Record<string, any>;
  it('un iris du registre passe la géométrie et l’anatomie', () => {
    const bad = verifyEyePixels(base(), resvgRaster).filter((c) => !c.ok && c.layer !== 'style');
    expect(bad).toEqual([]);
  }, 60000);
  it('contre-exemple : sans reflet sur un iris noir, le point de lumière manque', () => {
    const e = base();
    const dark = { ...e, highlights: { primary: { size: 0.24, opacity: 0 }, secondary: { size: 0.11, opacity: 0 }, list: [] }, iris: { radius: 0.4, glow: null, fibers: 0, material: { base: { type: 'solid', color: '#101010' } } } };
    expect(failed(dark)).toContain('pixels-catchlight');
    expect(verifyEyePixels(base(), resvgRaster).find((c) => c.id === 'pixels-probe-bites')!.ok).toBe(true);   // la sonde mord : le confinement n'est pas réussi à vide
  }, 60000);
});

describe('passe 55 — relecture SVG pour les têtes en rotation', () => {
  it('trait, ellipse à dégradé et héritage de groupe sont peints', () => {
    const shapes = paintShapes(['<g fill="none" stroke="#ff0000" stroke-width="2"><path d="M0 0L10 0"/></g>', '<ellipse cx="20" cy="0" rx="5" ry="5" fill="url(#g)"/>'],
      ['<radialGradient id="g"><stop offset="0" stop-color="#0000ff"/><stop offset="1" stop-color="#0000ff" stop-opacity="0"/></radialGradient>']);
    expect(shapes).toHaveLength(2);
    const white: [number, number, number] = [255, 255, 255];
    expect(samplePaint(shapes, 5, 0.5, white)).toEqual([255, 0, 0]);
    expect(samplePaint(shapes, 20, 0, white)[0]).toBeLessThan(20);
    expect(samplePaint(shapes, 24.5, 0, white)[0]).toBeGreaterThan(200);
    expect(samplePaint(shapes, 50, 50, white)).toEqual([255, 255, 255]);
  });
});

describe('passe 55 — calques et constellation en rotation', () => {
  it('ice-star : les calques et la constellation arrivent au peintre et changent les pixels ; un iris sans eux n’en reçoit pas', () => {
    const look = hostEyeLook(resolveEye(EyeSpec.parse(isolatedEye('ice-star'))))!;
    expect(look.layers!.length).toBeGreaterThan(0);
    expect(look.constellation!.length).toBeGreaterThan(0);
    const base: [number, number, number] = [30, 35, 60];
    let changed = 0, total = 0;
    for (let y = -0.9; y <= 0.9; y += 0.1) for (let x = -0.9; x <= 0.9; x += 0.1) { if (x * x + y * y > 0.81) continue; total++; const c = irisAtoms(look, base, x, y, Math.hypot(x, y), base, base); if (Math.abs(c[0] - base[0]) + Math.abs(c[1] - base[1]) + Math.abs(c[2] - base[2]) > 12) changed++; }
    expect(changed / total).toBeGreaterThan(0.5);
    expect(hostEyeLook(resolveEye(EyeSpec.parse({ kind: 'eye', id: 'nu' })))?.layers).toBeUndefined();
  }, 60000);
});
