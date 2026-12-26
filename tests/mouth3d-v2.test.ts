import { describe, expect, it } from 'vitest';
import { animateSaliva, assemble, checkLegibility, chew, envelopeFromWav, express, fromFaceMouth, Mouth3D, renderMouth, tremor, verifyMouth } from '../src/mouth3d';
import { rasterize } from '../src/mouth3d/render/raster';
import { generateRandomProfile } from '../src/generation/random-skull';
import { LIP_REPRESENTATIONS } from '../src/schema/face-mouth-ext';

const small = { width: 160, height: 130 } as const;
const bytes = (q: Parameters<typeof renderMouth>[0]): string => Buffer.from(renderMouth(q, small).rgba).toString('base64');

describe('bouche 3D : art et anatomie', () => {
  it('les contrôles d’art passent en bouche ouverte et en sourire', () => {
    for (const q of [{ jaw: { open: 0.55 } }, express({}, [{ name: 'broadSmile' }])]) {
      const v = verifyMouth(q, { width: 420, height: 340 });
      expect(v.checks.filter((c) => !c.ok)).toEqual([]);
      expect(v.checks.some((c) => c.id === 'clarte-incisives-sup-sur-inf')).toBe(true);
    }
  }, 60_000);
  it('reste lisible à l’échelle d’une tête entière', () => expect(checkLegibility(express({}, [{ name: 'broadSmile' }])).every((c) => c.ok)).toBe(true), 30_000);
  it('le nez n’existe qu’en gros plan', () => {
    expect(assemble({}).meshes.some((m) => m.name === 'nose')).toBe(true);
    expect(assemble({}, { surface: { z: () => -3, top: -20, bottom: 40, halfW: 50, relief: 1 } }).meshes.some((m) => m.name === 'nose')).toBe(false);
  });
  it('32 dents avec les troisièmes molaires', () => {
    const A = assemble({ teeth: { wisdom: true } });
    expect(A.arches.upper.teeth.length + A.arches.lower.teeth.length).toBe(32);
  });
  it('la fente relève le bord supérieur du côté choisi seulement', () => {
    const at = (s: number, amount: number): number => assemble({ lips: { cleft: { amount, offset: -1 } } }).rig.at(s).yU;
    const x = -4.6 / assemble({}).rig.halfW;
    expect(at(x, 0.8)).toBeLessThan(at(x, 0) - 3);
    expect(at(-x, 0.8)).toBeCloseTo(at(-x, 0), 5);
  });
});

describe('bouche 3D : fonctions portées du 2D', () => {
  it('les huit modes graphiques donnent huit images distinctes sans toucher la géométrie', () => {
    const seen = new Set(LIP_REPRESENTATIONS.map((mode) => bytes({ repr: { mode }, look: { style: 'cel' } })));
    expect(seen.size).toBe(LIP_REPRESENTATIONS.length);
    const P = (mode: (typeof LIP_REPRESENTATIONS)[number]) => assemble({ repr: { mode } }).meshes.map((m) => m.P);
    expect(P('minimal')).toEqual(P('volumetric'));
  }, 60_000);
  it('finition, palette, sécheresse, liner et visibilité changent le rendu', () => {
    const base = bytes({});
    for (const q of [{ finish: { preset: 'matte' } }, { finish: { palette: 'plum' } }, { finish: { surface: { dryness: 1 } } }, { finish: { liner: { color: '#3a0d18' } } }, { vis: { gloss: { geo: 0 } } }] as const) expect(bytes(q)).not.toBe(base);
  }, 60_000);
  it('le pont FaceParams transmet fente, affaissement et mode, et reste valide', () => {
    const p = generateRandomProfile(21).face.params;
    const q = fromFaceMouth({ ...p, mouth: { ...p.mouth, lips: { ...p.mouth.lips, sag: 0.6, cleft: { amount: 0.4, offset: -1, scar: 0.5 } }, repr: { ...p.mouth.repr, mode: 'illustrative' } } });
    const m = Mouth3D.parse(q);
    expect([m.lips.sag, m.lips.cleft.amount, m.repr.mode]).toEqual([0.6, 0.4, 'illustrative']);
  });
});

describe('bouche 3D : perspective et temps', () => {
  it('perspective : ce qui est proche grandit, l’interpolation reste exacte en profondeur', () => {
    const o = renderMouth({ jaw: { open: 0.4 } }, small), p = renderMouth({ jaw: { open: 0.4 } }, { ...small, distance: 200 });
    const tip = { x: 0, y: -27, z: 14 };
    expect(Math.abs(p.camera.project(tip).y - p.camera.project({ ...tip, z: -10 }).y)).toBeGreaterThan(1);
    expect(Buffer.from(o.rgba).equals(Buffer.from(p.rgba))).toBe(false);
    // Aller-retour projection / reconstruction.
    const c = p.camera.project(tip), back = p.camera.unproject!(c.x, c.y, c.z);
    expect([back.x, back.y, back.z].map((v) => Math.round(v * 100) / 100)).toEqual([0, -27, 14]);
    expect(rasterize([p.assembly.aperture], p.camera, 320, 260).id.some((v) => v > 0)).toBe(true);
  });
  it('salive : le filament rompt en ouvrant, reste rompu, se reforme lèvres closes ; résultat rejouable', () => {
    const at = (open: number) => ({ jaw: { open }, saliva: { state: 'strings' as const, breakLength: 16 } });
    const frames = [0, 0.1, 0.25, 0.7, 0.9, 0.3, 0, 0.1].map(at), A = animateSaliva(frames, 10), B = animateSaliva(frames, 10);
    expect(A).toEqual(B);
    const broken = (i: number): number => A[i]!.strands.filter((s) => s.broken).length, n = A[0]!.strands.length;
    expect([broken(0), broken(4), broken(5), broken(7)]).toEqual([0, n, n, 0]);
  }, 30_000);
  it('salive réglable, lumière des dents et lèvre supérieure immobile ont un effet mesurable', () => {
    const wet = { jaw: { open: 0.6 }, saliva: { state: 'strings' as const } }, base = bytes(wet);
    for (const extra of [{ glint: { size: 1 } }, { stringAnchor: 'palate' as const }, { dropletsAt: [{ s: 0, t: 0.5, size: 2.5 }] }]) expect(bytes({ ...wet, saliva: { ...wet.saliva, ...extra } })).not.toBe(base);
    for (const look of [{ bounce: 1 }, { enamelLight: 1 }, { preset: 'backlit' as const }]) expect(bytes({ ...wet, look })).not.toBe(base);
    const top = (open: number, upperFollow: number): number => assemble({ jaw: { open }, lips: { upperFollow } }).rig.at(0).yU;
    expect(top(1, 0)).toBeCloseTo(top(0, 0), 1);
    expect(top(1, 1)).toBeLessThan(top(0, 1) - 0.5);
  }, 30_000);
  it('mastication et tremblement restent dans les bornes du contrat', () => {
    for (let t = 0; t < 2; t += 0.13) { expect(() => Mouth3D.parse(chew({}, t))).not.toThrow(); expect(() => Mouth3D.parse(tremor({}, t, 1))).not.toThrow(); }
    expect(tremor({}, 0.4, 1)).toEqual(tremor({}, 0.4, 1));
  });
  it('enveloppe audio : silence puis son', () => {
    const n = 1600, b = Buffer.alloc(44 + n * 2);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = n / 2; i < n; i++) b.writeInt16LE(Math.round(12000 * Math.sin(i)), 44 + 2 * i);
    const e = envelopeFromWav(b);
    expect(e(0.02)).toBe(0);
    expect(e(0.18)).toBeGreaterThan(0.8);
    expect(() => envelopeFromWav(Buffer.from('nope'))).toThrow();
  });
});

describe('bouche 3D : maquillage', () => {
  it('un rouge ne déteint pas sur la peau autour des lèvres', () => {
    const skinOf = (palette: 'blue' | null): number[] => {
      const R = renderMouth({ finish: { palette } }, small), { gb, rgb } = R.shaded, M = R.assembly.meshes, sum = [0, 0, 0];
      let n = 0;
      for (let i = 0; i < gb.w * gb.h; i++) if (gb.id[i] && M[gb.id[i]! - 1]!.name === 'skin' && gb.uv[2 * i + 1]! < 0.12) { n++; for (let c = 0; c < 3; c++) sum[c]! += rgb[3 * i + c]!; }
      return sum.map((s) => s / n);
    };
    const a = skinOf(null), b = skinOf('blue');
    expect(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!)).toBeLessThan(3);
  }, 20_000);
});
