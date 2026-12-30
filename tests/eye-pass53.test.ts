import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { isolatedEye, renderIsolated } from '../scripts/eye-iris-fidelity';
import { IRIS_CHROMA } from '../src/generation/eye-iris-chroma.data';
import { IRIS_FAMILY_IDS, IRIS_REGISTRY } from '../src/generation/eye-iris-registry';
import { irisFamilyForSeed, IRIS53_RARE } from '../src/generation/eye-iris-pipeline';
import { applyLashFamily, LASH_FAMILY_IDS } from '../src/generation/eye-lash-families';
import { applyShapeFamily } from '../src/generation/eye-shape-families51';
import { openingGeometry } from '../src/geometry/eye';
import { closedParts } from '../src/geometry/eye/closed';
import { eyeLashSet } from '../src/geometry/eye/lashes';
import { TRACED_FAMILIES } from '../src/geometry/eye/opening-families';
import { placedEyesByHost } from '../src/anatomy/placed';
import { hostEyesOf } from '../src/render/head-3d';
import { SceneSpec, type HostSpec } from '../src/schema';
import { hostEyeLook } from '../src/render/head-3d-eye-look';
import { resolveEye } from '../src/render/eye/eye';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const eyesOf = (seed: number, o: Obj = {}): Obj[] => (generateRandomFace(seed, o as never).objects as Obj[]).filter((x) => x.kind === 'eye');
const pixels = (spec: Obj): Buffer => {
  const r = compileScene({ width: 300, height: 300, background: '#ffffff', objects: [{ ...spec, transform: { x: 150, y: 150 } }] } as never) as { ok: boolean; svg: string; issues: string[] };
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return new Resvg(r.svg, {}).render().pixels;
};
const changed = (a: Buffer, b: Buffer): number => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 6) n++; return n; };

const chroma = { upper: ['#301010', '#a04020', '#e0a040'], lower: ['#103050', '#2080c0', '#a0e0ff'], from: 0.1, to: 0.9, split: 0.4, opacity: 1 };
const filaments = { count: 120, from: 0.25, to: 0.9, width: 0.012, curl: 0, clump: 0.3, light: 0.6, delta: 0.6, branch: 0.3, volute: 0.3, opacity: 0.9, color: null };
const grain = { count: 80, size: 0.03, spread: 0.5, zone: 'all', tone: 'light', delta: 0.7, opacity: 0.9, soft: 0.3, ragged: 0.4, cluster: 0.3, color: null };
const base = (iris: Obj, lids: Obj = {}): Obj => ({ kind: 'eye', id: 't', seed: 5, shape: { width: 260, height: 220, style: 'round' }, eyebrow: null, lids, iris: { radius: 0.42, ...iris } });

describe('passe 53 — chaque paramètre nouveau change des pixels', () => {
  const ref = base({ chroma, detail: { filaments: [filaments], grain: [grain] } });
  const R = pixels(ref);
  const vary = (path: 'chroma' | 'filaments' | 'grain', patch: Obj): number => changed(R, pixels(base({
    chroma: path === 'chroma' ? { ...chroma, ...patch } : chroma,
    detail: { filaments: [path === 'filaments' ? { ...filaments, ...patch } : filaments], grain: [path === 'grain' ? { ...grain, ...patch } : grain] },
  })));
  const cases: [Parameters<typeof vary>[0], Obj][] = [
    ['chroma', { upper: ['#00ff00', '#00aa00', '#005500'] }], ['chroma', { lower: null }], ['chroma', { from: 0.5 }], ['chroma', { to: 0.5 }], ['chroma', { split: 0 }], ['chroma', { opacity: 0.3 }],
    ['filaments', { count: 30 }], ['filaments', { from: 0.6 }], ['filaments', { to: 0.55 }], ['filaments', { width: 0.03 }], ['filaments', { curl: 1 }], ['filaments', { clump: 1 }], ['filaments', { light: 0 }],
    ['filaments', { delta: 0 }], ['filaments', { branch: 1 }], ['filaments', { volute: 1 }], ['filaments', { opacity: 0.2 }], ['filaments', { color: '#00ff00' }],
    ['grain', { count: 20 }], ['grain', { size: 0.08 }], ['grain', { spread: 1 }], ['grain', { zone: 'rim' }], ['grain', { tone: 'dark' }], ['grain', { delta: 0 }], ['grain', { opacity: 0.2 }],
    ['grain', { soft: 1 }], ['grain', { ragged: 1 }], ['grain', { cluster: 1 }], ['grain', { color: '#ff00ff' }],
  ];
  it.each(cases)('%s %j', (path, patch) => expect(vary(path, patch)).toBeGreaterThan(15));

  it('perles « wedge » et humeurs de l’œil fermé changent l’image', () => {
    const beads = { kind: 'beads', count: 6, rho: 0.45, size: 0.14, elong: 1.2, taper: -0.4, fill: '#101010' };
    expect(changed(pixels(base({ detail: { motifs: [beads] } })), pixels(base({ detail: { motifs: [{ ...beads, shape: 'wedge' }] } })))).toBeGreaterThan(50);
    const shut = (mood: string): Buffer => pixels(base({}, { closed: { mood } }));
    const open = pixels(base({}));
    expect(changed(open, shut('rest'))).toBeGreaterThan(2000);
    expect(changed(shut('rest'), shut('smile'))).toBeGreaterThan(100);
    expect(changed(shut('rest'), shut('tight'))).toBeGreaterThan(100);
  });
});

describe('passe 53 — familles d’iris : registre, références, vérification', () => {
  const measures = JSON.parse(readFileSync('references/eyes/measures-iris-polar.json', 'utf8')) as { iris: Record<string, Record<'upper' | 'lower', { color: string }[]>> };
  const lab = (hex: string): [number, number, number] => {
    const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92; }) as [number, number, number];
    const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };

  it('46 familles (26 + 20 de la passe 54), identifiants uniques, chaque référence mesurée ; fond peint partout sauf les aplats opaques et les 5 familles « photo 2 » déjà calibrées (passes 11 à 42)', () => {
    expect(IRIS_FAMILY_IDS).toHaveLength(46);
    expect(new Set(IRIS_FAMILY_IDS).size).toBe(46);
    for (const e of IRIS_REGISTRY) expect(measures.iris[e.ref], e.ref).toBeDefined();
    expect(IRIS_FAMILY_IDS.filter((id) => !IRIS_CHROMA[id]).sort()).toEqual(['emerald-facets', 'fire-halo', 'ice-star', 'lime-cyan', 'prism-star', 'snow-dots', 'sun-medallion', 'wheel']);
    for (const id of IRIS53_RARE) expect(IRIS_FAMILY_IDS).toContain(id);
  });

  it('style : le fond peint reste dans les bornes autour des couleurs mesurées sur sa référence', () => {
    for (const e of IRIS_REGISTRY) {
      const ch = IRIS_CHROMA[e.id]; if (!ch) continue;
      for (const half of ['upper', 'lower'] as const) (ch[half] as string[]).forEach((c, i) => {
        const a = lab(c), b = lab(measures.iris[e.ref]![half][i]!.color);
        expect(Math.abs(a[0] - b[0]), `${e.id} ${half} ${i} L`).toBeLessThan(22);
        expect(Math.hypot(a[1] - b[1], a[2] - b[2]), `${e.id} ${half} ${i} ab`).toBeLessThan(42);   // borne du calibrateur (±24 en a et en b) plus l’écrêtage de gamut
      });
    }
  });

  it('style (pixels) : la couleur rendue de chaque iris reste proche de sa référence (bas de l’iris, médiane par anneau)', () => {
    const errors: Record<string, number> = {};
    for (const e of IRIS_REGISTRY) {
      const { png, ellipse } = renderIsolated(isolatedEye(e.id));
      const img = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="520" height="500"><image width="520" height="500" href="data:image/png;base64,${png.toString('base64')}"/></svg>`).render().pixels;
      let total = 0;
      for (let ring = 0; ring < 12; ring++) {
        const rho = 0.16 + (ring + 0.5) * 0.065, px: number[][] = [[], [], []];
        for (let k = 0; k <= 60; k++) {
          const a = ((20 + (140 * k) / 60) * Math.PI) / 180;
          const i = (Math.round(ellipse.cy + Math.sin(a) * ellipse.ry * rho) * 520 + Math.round(ellipse.cx + Math.cos(a) * ellipse.rx * rho)) * 4;
          for (let c = 0; c < 3; c++) px[c]!.push(img[i + c]!);
        }
        const med = `#${px.map((v) => v.sort((x, y) => x - y)[30]!.toString(16).padStart(2, '0')).join('')}`;
        const a = lab(med), b = lab(measures.iris[e.ref]!.lower[ring]!.color);
        total += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      }
      errors[e.id] = Math.round(total / 12);
    }
    const all = Object.values(errors);
    expect(Math.max(...all), JSON.stringify(errors)).toBeLessThan(48);
    expect(all.reduce((s, v) => s + v, 0) / all.length, JSON.stringify(errors)).toBeLessThan(24);
  }, 60_000);

  it('géométrie / anatomie : aucune famille n’a d’erreur de vérification', () => {
    for (const id of IRIS_FAMILY_IDS) expect(verifyEye(isolatedEye(id)).checks.filter((c) => !c.ok && c.severity === 'error').map((c) => `${id}:${c.id}`)).toEqual([]);
  }, 60_000);

  it('tête en rotation : le fond peint et le grain sont transmis au peintre', () => {
    const look = hostEyeLook(resolveEye(EyeSpec.parse(isolatedEye('frost-sparkle'))));
    expect(look?.chroma?.upper.length).toBe(12);
    expect(look?.grain?.length).toBeGreaterThan(400);
  });
});

describe('passe 53 — pipeline de visage', () => {
  it('une part des graines reçoit une famille, la même aux deux yeux ; `eyeIris: null` la retire', () => {
    const seeds = Array.from({ length: 400 }, (_, i) => i + 1);
    const share = seeds.filter((s) => irisFamilyForSeed(s)).length / 400;
    expect(share).toBeGreaterThan(0.33);
    expect(share).toBeLessThan(0.47);
    const seed = seeds.find((s) => irisFamilyForSeed(s) && IRIS_CHROMA[irisFamilyForSeed(s)!] && eyesOf(s)[0]!.iris.chroma)!;
    const [l, r] = eyesOf(seed);
    expect(l!.iris.chroma).toEqual(r!.iris.chroma);
    expect(eyesOf(seed, { eyeIris: null }).every((e) => !e.iris.chroma)).toBe(true);
    expect(eyesOf(seed, { eyeIris: 'wheel' }).every((e) => e.iris.detail.motifs.length > 0)).toBe(true);
  }, 240_000);   // passe 54 : ~100 s sur un cœur depuis la diversité par défaut (délai de 30 s dépassé)

  it('un œil en aplats ou `cel` garde son iris', () => {
    expect(eyesOf(3, { eyeIris: 'camellia', eyeFinish: 'cel' }).every((e) => !e.iris.chroma)).toBe(true);
  });

  it('une famille inconnue est refusée', () => expect(() => eyesOf(3, { eyeIris: 'nimporte' })).toThrow(/inconnue/));

  it('yeux fermés : repos aux deux yeux, clin d’œil sur le droit seulement, aucun globe, aucune erreur', () => {
    const both = eyesOf(10, { eyeClosed: 'rest' });
    expect(both.every((e) => e.lids.closed.mood === 'rest')).toBe(true);
    const [l, r] = eyesOf(10, { eyeClosed: 'wink' });
    expect(l!.lids.closed ?? null).toBeNull();
    expect(r!.lids.closed.mood).toBe('smile');
    for (const e of both) {
      const report = verifyEye(e);
      expect(report.checks.filter((c) => !c.ok && c.severity === 'error')).toEqual([]);
      expect(report.checks.map((c) => c.id)).toContain('closed-globe-hidden');
    }
  });
});

describe('passe 53 — œil fermé : la forme des cils est conservée', () => {
  const eyeOf = (e: Obj): { eye: ReturnType<typeof resolveEye>; g: ReturnType<typeof openingGeometry> } => {
    const eye = resolveEye(EyeSpec.parse(e));
    return { eye, g: openingGeometry(eye.shape, eye.canthi) };
  };
  const plain: Obj = { kind: 'eye', id: 'c', seed: 9, shape: { width: 260, height: 160 }, eyebrow: null };
  const closed = (e: Obj, mood = 'rest'): Obj => ({ ...e, lids: { ...(e.lids ?? {}), closed: { mood } } });
  const families = LASH_FAMILY_IDS.map((f) => applyLashFamily(plain, f) as unknown as Obj);

  it('chaque famille de cils donne un œil fermé distinct', () => {
    const shots = families.map((e) => pixels(closed(e)));
    for (let i = 0; i < shots.length; i++) for (let j = i + 1; j < shots.length; j++) expect(changed(shots[i]!, shots[j]!), `${LASH_FAMILY_IDS[i]} / ${LASH_FAMILY_IDS[j]}`).toBeGreaterThan(40);
  }, 60_000);

  it('même jeu de cils qu’œil ouvert, à la même longueur près (retombé, jamais redessiné)', () => {
    for (const [i, e] of families.entries()) {
      const { eye, g } = eyeOf(e);
      const open = eyeLashSet(eye, g, eye.lids.thickness * eye.shape.height).upper;
      const shut = closedParts(eye, g, 'rest').upper;
      expect(shut.length, LASH_FAMILY_IDS[i]).toBe(open.length);
      const len = (l: { base: { x: number; y: number }; tip: { x: number; y: number } }): number => Math.hypot(l.tip.x - l.base.x, l.tip.y - l.base.y);
      const ratios = shut.map((l, k) => len(l) / len(open[k]!)).sort((a, b) => a - b);
      const med = ratios[Math.floor(ratios.length / 2)]!;
      expect(med).toBeGreaterThan(0.85);
      expect(ratios[Math.floor(ratios.length * 0.9)]! / med).toBeLessThan(1.25);
    }
  });

  it('les formes tracées gardent leur encre, distincte d’une forme à l’autre', () => {
    const shots = TRACED_FAMILIES.map((f) => {
      const e = applyShapeFamily(plain as never, f) as unknown as Obj;
      const { eye, g } = eyeOf(e);
      expect(closedParts(eye, g, 'rest').traced.length, f).toBeGreaterThan(0);
      return pixels(closed(e));
    });
    for (let i = 1; i < shots.length; i++) expect(changed(shots[i]!, shots[i - 1]!), `${TRACED_FAMILIES[i]}`).toBeGreaterThan(100);
  }, 60_000);

  it('sans cils, pas de cils ; en tête tournée, l’encre close est transmise au peintre', () => {
    const none = { ...plain, lashes: { upper: { count: 0 }, lower: { count: 0 } } };
    const { eye, g } = eyeOf(none);
    expect(closedParts(eye, g, 'rest').upper).toHaveLength(0);
    const face = generateRandomFace(10, { id: 'f0', eyeClosed: 'rest', eyeShapes: null });   // œil procédural : un groupe d’encre par cil
    const sc = SceneSpec.parse({ width: 640, height: 820, objects: face.objects });
    const host = hostEyesOf(sc.objects.find((o) => o.kind === 'host') as HostSpec, placedEyesByHost(sc).get('f0') ?? []);
    expect(host!.right.shutInk!.length).toBeGreaterThan(5);
  });
});

describe('passe 53 — ornements : chaque axe change des pixels', () => {
  const layer = { shape: 'star', path: 'ring', count: 5, radius: 0.55, length: 0.22, width: 0.09, points: 4, arms: [1.4, 0.8, 1, 0.8], orient: 'radial', color: '#e0a030', stroke: '#ffffff', strokeWidth: 0.04, opacity: 0.9 };
  const eye = (o: Obj): Obj => ({ ...base({ material: { base: { type: 'solid', color: '#0c1020' } }, detail: { ornaments: [o] } }), pupil: { size: 0.1 }, highlights: { list: [] } });
  const R = pixels(eye(layer));
  const axes: Obj[] = [{ shape: 'heart' }, { path: 'spiral', span: 720 }, { count: 11 }, { radius: 0.3 }, { length: 0.34 }, { width: 0.18 }, { points: 8 }, { arms: [1.5, 0.5] }, { orient: 'tangent' }, { tilt: 45 },
    { heading: 90 }, { grade: 1 }, { irregularity: 0.9 }, { color: '#30d0ff' }, { color2: '#ff3080' }, { brightness: 0.6 }, { saturation: -0.8 }, { opacity: 0.4 }, { glow: 0.9 }, { fill: false }, { stroke: '#ff0000' }, { strokeWidth: 0.1 }, { continuity: 0.2 }];
  it.each(axes)('%j', (patch) => expect(changed(R, pixels(eye({ ...layer, ...patch })))).toBeGreaterThan(20));

  it('haut / bas / gauche / droite donnent quatre images distinctes', () => {
    const shots = [0, 90, 180, 270].map((heading) => pixels(eye({ ...layer, path: 'arc', span: 100, heading })));
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(changed(shots[i]!, shots[j]!)).toBeGreaterThan(100);
  });
});
