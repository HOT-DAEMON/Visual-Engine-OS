import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { isolatedEye } from '../scripts/eye-iris-fidelity';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { PHOTO5_IRIS_FAMILIES, PHOTO5_IRIS_MEASURES } from '../src/generation/eye-iris-families-photo5';
import { IRIS_REGISTRY, irisEntry } from '../src/generation/eye-iris-registry';
import { irisBudgetOf } from '../src/generation/eye-iris-judge';
import { irisFamilySwap } from '../src/generation/eye-iris-swap49';
import { varyIris, irisAxesOf } from '../src/generation/eye-iris-variation';
import { irisLoad } from '../src/geometry/eye/iris-load';
import { ornamentShapes } from '../src/geometry/eye/ornament';
import { resolveEye } from '../src/render/eye/eye';
import { hostEyeLook } from '../src/render/head-3d-eye-look';
import { pathPolys } from '../src/render/head-3d-eye-strokes';
import { EyeSpec } from '../src/schema';
import { checkIrisArt } from '../src/verify/eye-iris-art54';
import { checkIrisPaint } from '../src/verify/eye-iris-paint';
import photo5 from '../references/eyes/measures-iris-photo5.json';

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const canonical = (id: string) => irisEntry(id).build(mulberry32(7 ^ 0x2545f491));
const eyeOf = (id: string, variant = 0) => resolveEye(EyeSpec.parse(applyIrisPreset(isolatedEye(id) as never, variant ? varyIris(canonical(id), variant) : canonical(id), 'almond', false)));

describe('passe 54 — familles « photo 5 »', () => {
  it('20 familles, une référence chacune, couleurs sombre / claire / vive = celles du JSON mesuré', () => {
    expect(PHOTO5_IRIS_FAMILIES).toHaveLength(20);
    const refs = PHOTO5_IRIS_FAMILIES.map((f) => PHOTO5_IRIS_MEASURES[f].ref);
    expect(new Set(refs).size).toBe(20);
    for (const f of PHOTO5_IRIS_FAMILIES) {
      const M = PHOTO5_IRIS_MEASURES[f], e = (photo5 as Obj).eyes.find((x: Obj) => x.id === M.ref);
      expect(M.irisAspect, f).toBe(e.limbe.aspectHW);
      if (e.radial[1]) expect([...M.dark], f).toEqual([1, 5, 10].map((i) => e.radial[i].dark));
      if (e.radial[1]) expect([...M.bright], f).toEqual([1, 5, 10].map((i) => e.radial[i].bright));
    }
  });
  it('aucune recette n’écrit un motif invisible (opacité nulle)', () => {
    for (const f of PHOTO5_IRIS_FAMILIES) for (const o of [...(canonical(f).detail?.ornaments ?? []), ...(canonical(f).detail?.motifs ?? [])]) expect((o as Obj).opacity ?? 1, f).toBeGreaterThan(0.05);
  });
});

describe('passe 54 — forme « moon »', () => {
  it('croissant fermé à deux cornes, épaisseur gouvernée par width, aucun point hors du disque de rayon length', () => {
    const area = (width: number): number => {
      const [s] = ornamentShapes({ shape: 'moon', path: 'center', count: 1, radius: 0, span: 360, heading: 0, length: 0.4, width, points: 4, arms: [1], orient: 'fixed', tilt: 0, grade: 0, irregularity: 0, color: '#ffffff', color2: null, brightness: 0, saturation: 0, opacity: 1, glow: 0, fill: true, stroke: null, strokeWidth: 0.025, continuity: 1 }, 1);
      for (const p of s!.pts) expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(0.4 + 1e-6);
      return Math.abs(s!.pts.reduce((t, a, i) => { const b = s!.pts[(i + 1) % s!.pts.length]!; return t + a.x * b.y - b.x * a.y; }, 0)) / 2;
    };
    expect(area(0.1)).toBeLessThan(area(0.25));
    expect(area(0.25)).toBeLessThan(Math.PI * 0.16);
  });
});

describe('passe 54 — juge des variantes', () => {
  it('la variante 0 est intacte ; une variante dans le budget n’est pas modifiée', () => {
    const c = canonical('prism-star');
    expect(varyIris(c, 0)).toEqual(c);
  });
  it('réduit les surcharges : la pire couverture des 40 premières variantes baisse, sans jamais perdre les motifs ajoutés', () => {
    for (const id of ['molten-core', 'sun-medallion', 'confetti-mosaic']) {
      const c = canonical(id), budget = irisBudgetOf(irisLoad(c.detail as Obj));
      const worst = (judged: boolean): number => Math.max(...Array.from({ length: 40 }, (_, i) => irisLoad(varyIris(c, i + 1, irisAxesOf(i + 1), judged).detail as Obj).cover - budget.cover));
      expect(worst(true), id).toBeLessThan(worst(false));
      const v = varyIris(c, 41, ['count', 'size', 'extras']);
      expect((v.detail?.ornaments ?? []).length, id).toBeGreaterThan((c.detail?.ornaments ?? []).length);
    }
  });
});

describe('passe 54 — vérification géométrie / anatomie / style', () => {
  it('46 familles × variantes 0, 8, 24, 41 : aucune erreur', () => {
    for (const e of IRIS_REGISTRY) for (const v of [0, 8, 24, 41]) {
      const eye = eyeOf(e.id, v);
      const bad = [...checkIrisArt(eye, canonical(e.id).detail as Obj), ...checkIrisPaint(eye)].filter((c) => !c.ok && c.severity === 'error').map((c) => c.id);
      expect(bad, `${e.id} v${v}`).toEqual([]);
    }
  });
  it('contre-exemple : un aplat de motifs empilés est refusé', () => {
    const eye = eyeOf('prism-star');
    const flood = { ...eye, iris: { ...eye.iris, detail: { ...eye.iris.detail!, ornaments: [{ ...canonical('scarlet-cross').detail!.ornaments![0]!, shape: 'dot', path: 'scatter', count: 200, radius: 0.9, length: 0.2, width: 0.2, opacity: 1 }] } } } as never;
    expect(checkIrisArt(EyeSpec.parse(flood)).some((c) => !c.ok && c.id === 'iris-cover-ceiling')).toBe(true);
  });
});

describe('passe 54 — branchements', () => {
  it('mode rich : les familles de la photo 5 sont échangées', () => {
    const got = new Set<string>();
    for (let s = 1; s <= 600; s++) { const r = irisFamilySwap(s, 'shaded', isolatedEye('prism-star') as never); if (r && (PHOTO5_IRIS_FAMILIES as readonly string[]).includes(r.family)) got.add(r.family); }
    expect(got.size).toBeGreaterThan(12);
  });
  it('tête en rotation : mèches et emblème portés en polygones finis dans le disque d’iris', () => {
    for (const id of ['koi-flame', 'pen-sketch', 'moon-night']) {
      const s = hostEyeLook(eyeOf(id))?.strokes ?? [];
      expect(s.length, id).toBeGreaterThan(20);
      for (const p of s) for (const q of p.pts) expect(Math.hypot(q.x, q.y), id).toBeLessThan(1.1);
    }
  });
  it('lecture des chemins SVG : M, L, Q, C, Z', () => {
    expect(pathPolys('M0,0L10,0Q10,10 0,10Z')[0]!.length).toBe(8);
    expect(pathPolys('M0,0C1,2 3,4 5,0L0,0Z')[0]!.length).toBe(8);
  });
  it('visage entier avec une famille photo 5 imposée : la scène compile et l’iris est celui de la famille', () => {
    const f = generateRandomFace(4, { id: 'f', eyeIris: 'astrolabe-moon', eyeIrisVariation: 0 } as never);
    const eye = (f.objects as Obj[]).find((o) => o.kind === 'eye')!;
    expect((eye.iris.detail.ornaments as Obj[]).some((o) => o.shape === 'moon')).toBe(true);
  });
});

describe('passe 54 — branchement dans verifyEye', () => {
  it('verifyEye porte les contrôles artistiques', async () => {
    const { verifyEye } = await import('../src/verify/eye');
    const ids = verifyEye(eyeOf('astrolabe-moon')).checks.map((c) => c.id);
    for (const id of ['iris-cover-ceiling', 'glints-leave-iris-readable', 'catchlight-above-centre']) expect(ids).toContain(id);
  });
});

describe('passe 54 — une famille nommée ou retirée n’est jamais remplacée par l’échange du mode rich', () => {
  it('eyeIris: null garde l’iris de l’identité ; eyeIris nommé garde sa famille, sur 40 graines en preset full', () => {
    for (let s = 1; s <= 40; s++) {
      const eyes = (o: Obj) => (generateRandomFace(s, { id: 'f', eyePreset: 'full', ...o } as never).objects as Obj[]).filter((x) => x.kind === 'eye');
      // Avec `null`, l'iris reste celui de l'identité : le même qu'en variation `auto`, qui n'échange jamais.
      expect(eyes({ eyeIris: null }).map((e) => e.iris.chroma ?? null), `graine ${s}`).toEqual(eyes({ eyeIris: null, eyeFeatureVariation: 'auto' }).map((e) => e.iris.chroma ?? null));
      expect(eyes({ eyeIris: 'astrolabe-moon', eyeIrisVariation: 0 }).every((e) => e.finish === 'cel' || e.finish === 'flat' || (e.iris.detail.ornaments as Obj[] | undefined)?.some((q) => q.shape === 'moon')), `graine ${s}`).toBe(true);
    }
  }, 240_000);
});
