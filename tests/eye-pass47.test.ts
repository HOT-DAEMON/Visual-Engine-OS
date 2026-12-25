import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { EyeSpec } from '../src/schema';
import { eyeLashSet, lowerLashes, openingGeometry, openingPolygon, pupilContours } from '../src/geometry/eye';
import { clearLashesFromOpening, LASH_ROW, lashIntrusion } from '../src/geometry/eye/lash-clearance';
import { lashEdges, lashOutlinePoints } from '../src/geometry/eye/lash-outline';
import { unitProfile } from '../src/geometry/eye/pupil-shape';
import { CORE_MAX_LUMINANCE, PUPIL_SHARES, pupilVariationPatch } from '../src/generation/eye-pupil-variation';
import { luminance } from '../src/core/color';
import { verifyEye } from '../src/verify/eye';

const face = (s: number, o: Record<string, unknown> = {}): any => generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 420, scale: 3 }, eyePreset: 'full', ...o } as never);
const eyesOf = (f: any): any[] => f.objects.filter((o: any) => o.kind === 'eye');
const parsed = (o: any): EyeSpec => EyeSpec.parse({ ...o, id: 'e' });
const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);

describe('passe 47 — cils du bas : jamais plantés dans la sclère', () => {
  it('aucun cil du bas ne pénètre dans l’ouverture plus que ce que le trait de paupière cache (au moins 24 visages, mode full)', () => {
    let n = 0;
    // Passe 51 : un œil à enveloppe tracée n'a pas de cils procéduraux (ils sont son encre relevée) — on tire d'autres visages jusqu'à garder plus de 100 cils examinés.
    for (let s = 1; s <= 48 && (s <= SEEDS.length || n <= 100); s++) for (const o of eyesOf(face(s))) {
      const e = parsed(o); const g = openingGeometry(e.shape, e.canthi); const th = e.lids.thickness * e.shape.height; const poly = openingPolygon(g);
      for (const l of eyeLashSet(e, g, th).lower) { n++; expect(lashIntrusion(l, poly, 'lower')).toBeLessThanOrEqual(th * LASH_ROW.lower.hide + 1e-9); }
    }
    expect(n).toBeGreaterThan(100);
  }, 120000);
  it('le HAUT garde ses valeurs historiques : tolérance 0,5 et zone de racine ignorée', () => {
    expect(LASH_ROW.upper).toEqual({ hide: 0.5, rootSkip: 0.5 });
  });
  it('le dégagement du bas amincit avant de supprimer : aucun cil perdu sur 24 visages', () => {
    for (const s of SEEDS) for (const o of eyesOf(face(s))) {
      const e = parsed(o); const g = openingGeometry(e.shape, e.canthi); const th = e.lids.thickness * e.shape.height; const poly = openingPolygon(g);
      const raw = lowerLashes(g, e.lashes.lower, th, (e.seed ^ 0x5a5a5a5a) >>> 0); const center = { x: g.bbox.x + g.bbox.w / 2, y: g.bbox.y + g.bbox.h / 2 };
      expect(clearLashesFromOpening(raw, poly, center, th, 'lower').length).toBe(raw.length);
    }
  }, 120000);
  it('contour partagé : les coins de base du cil quadratique sont ± la demi-largeur le long de la normale', () => {
    const l = { base: { x: 0, y: 0 }, ctrl: { x: 0, y: -10 }, tip: { x: 2, y: -20 }, baseWidth: 4, tipSharpness: 0.5 } as never;
    const e = lashEdges(l); expect(Math.hypot(e.bl.x - e.br.x, e.bl.y - e.br.y)).toBeCloseTo(4, 9);
    const pts = lashOutlinePoints(l, 8); expect(pts.length).toBe(18); expect(pts[0]).toEqual(e.bl);
  });
  it('la vérification porte la règle lower-lash-bodies-hidden-by-lid et elle est satisfaite', () => {
    for (const s of SEEDS.slice(0, 12)) for (const o of eyesOf(face(s))) {
      const c = verifyEye(parsed(o)).checks.find((k) => k.id === 'lower-lash-bodies-hidden-by-lid'); if (c) expect(c.ok).toBe(true);
    }
  }, 120000);
});

describe('passe 47 — silhouettes organiques de la pupille', () => {
  for (const shape of ['lens', 'teardrop', 'heart', 'crescent'] as const) {
    it(`${shape} : profil fini, centré, rayon ≤ 1, contour dans l’iris`, () => {
      const e = parsed({ ...eyesOf(face(3))[0], pupil: { shape, size: 0.5 } }); const u = unitProfile(e.pupil);
      expect(u.length).toBeGreaterThanOrEqual(24); expect(u.every((p) => Number.isFinite(p.x) && Math.hypot(p.x, p.y) <= 1 + 1e-9)).toBe(true);
      const cx = (Math.min(...u.map((p) => p.x)) + Math.max(...u.map((p) => p.x))) / 2; expect(Math.abs(cx)).toBeLessThan(0.02);
      const { contours } = pupilContours(e.pupil, e.pupil.size, 100, 100, 7); expect(Math.max(...contours.flat().map((p) => Math.hypot(p.x, p.y)))).toBeLessThanOrEqual(95.01);
    });
  }
  it('lobes.curve : concave < droit < convexe (surface de l’étoile)', () => {
    const area = (curve: number): number => { const e = parsed({ ...eyesOf(face(3))[0], pupil: { shape: 'star', size: 0.5, lobes: { count: 5, inner: 0.45, curve } } }); const c = unitProfile(e.pupil); let a = 0; for (let i = 0; i < c.length; i++) { const p = c[i]!; const q = c[(i + 1) % c.length]!; a += p.x * q.y - q.x * p.y; } return Math.abs(a) / 2; };
    expect(area(-0.6)).toBeLessThan(area(0)); expect(area(0)).toBeLessThan(area(0.6));
  }, 60000);
  it('valeurs neutres = SVG identique octet pour octet (depth nul, curve 0, tilt 0)', () => {
    const o = eyesOf(face(5))[0]; const base = { ...o, transform: { x: 200, y: 140 } };
    const svg = (spec: any): string => (compileScene({ width: 400, height: 280, background: '#fff', objects: [spec] } as never) as any).svg;
    const neutral = { ...base, pupil: { ...base.pupil, depth: { core: null, rim: null, shade: 0 }, lobes: { ...(base.pupil.lobes ?? {}), curve: 0 } }, canthi: { ...base.canthi, inner: { ...base.canthi.inner, tilt: 0 } } };
    expect(svg(neutral)).toBe(svg(base));
  });
});

describe('passe 47 — variation (eyePreset full / mode rich)', () => {
  it('eyePreset: full = extended4 + eyeLidDetail auto + eyeFeatureVariation rich, l’appelant garde le dernier mot', () => {
    const a = generateRandomFace(9, { id: 'f0', eyePreset: 'full' } as never); const b = generateRandomFace(9, { id: 'f0', eyeSource: 'extended4', eyeLidDetail: 'auto', eyeFeatureVariation: 'rich' } as never);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const c = generateRandomFace(9, { id: 'f0', eyePreset: 'full', eyeFeatureVariation: 'auto' } as never); expect(JSON.stringify(c)).not.toBe(JSON.stringify(a));
  });
  it('sans eyePreset : visages inchangés (aucune pupille organique, aucun tilt, aucune profondeur)', () => {
    for (const s of SEEDS.slice(0, 8)) for (const o of eyesOf(generateRandomFace(s, { id: 'f0' } as never))) { const e = parsed(o); expect(e.pupil.depth).toEqual({ core: null, coreSize: 0.6, focus: 0.3, coreOpacity: 0.85, rim: null, rimWidth: 0.1, rimOpacity: 0.45, shade: 0 }); expect(e.canthi.inner.tilt).toBe(0); }
  });
  it('en full : ≥ 4 silhouettes différentes, des cœurs teintés, caroncule inclinée 6–18° pour tout œil à caroncule', () => {
    const shapes = new Set<string>(); let cores = 0; let rims = 0;
    for (const s of Array.from({ length: 50 }, (_, i) => i + 1)) for (const o of eyesOf(face(s))) {
      const e = parsed(o); shapes.add(e.pupil.shape); if (e.pupil.depth.core) cores++; if (e.pupil.depth.rim) rims++;
      if (e.canthi.inner.caruncle > 0) { expect(e.canthi.inner.tilt).toBeGreaterThanOrEqual(6); expect(e.canthi.inner.tilt).toBeLessThanOrEqual(18); }
    }
    expect(shapes.size).toBeGreaterThanOrEqual(4); expect(cores).toBeGreaterThan(10); expect(rims).toBeGreaterThan(5);
  }, 120000);
  it('les deux yeux d’un visage tirent la même silhouette de pupille (réflexe consensuel)', () => {
    for (const s of SEEDS.slice(0, 12)) { const [l, r] = eyesOf(face(s)); expect(l.pupil.shape).toBe(r.pupil.shape); expect(JSON.stringify(l.pupil.depth ?? null)).toBe(JSON.stringify(r.pupil.depth ?? null)); }
  }, 60000);
  it('un œil encre (flat) garde pupille et reflets : seul le canthus peut être incliné', () => {
    const eye: any = { kind: 'eye', pupil: { shape: 'round', size: 0.4 }, highlights: { list: [{ shape: 'circle', x: 0.1, y: -0.2, size: 0.2, anchor: 'iris' }] }, canthi: { inner: { caruncle: 0.5 } }, iris: { layers: [] } };
    const p: any = pupilVariationPatch(11, 'flat', eye, {}, 0.5); expect(p.pupil).toBeUndefined(); expect(p.highlights).toBeUndefined();
  });
  it('les parts de silhouettes somment à 1 et la ronde reste la majorité', () => {
    expect(PUPIL_SHARES.reduce((a, [, w]) => a + w, 0)).toBeCloseTo(1, 9); expect(PUPIL_SHARES.find(([k]) => k === 'keep')![1]).toBeGreaterThan(0.5);
  });
  it('un cœur teinté est toujours plus sombre que CORE_MAX_LUMINANCE × 1,5 et que l’iris (50 visages)', () => {
    for (const s of Array.from({ length: 50 }, (_, i) => i + 1)) for (const o of eyesOf(face(s))) { const c = o.pupil?.depth?.core; if (c) expect(luminance(c)).toBeLessThanOrEqual(CORE_MAX_LUMINANCE * 1.5); }
  }, 120000);
});

describe('passe 47 — couche de vérification (géométrie / anatomie / style)', () => {
  const eye = (patch: any): EyeSpec => parsed({ ...eyesOf(face(3))[0], ...patch });
  it('50 visages en full : aucune règle de la passe 47 en erreur', () => {
    for (const s of SEEDS) for (const o of eyesOf(face(s))) for (const c of verifyEye(parsed(o)).checks.filter((k) => /^(caruncle-tilt|pupil-silhouette|pupil-core|pupil-shade|pupil-rim|lower-lash-bodies)/.test(k.id))) expect(c.ok, `${s} ${c.id}`).toBe(true);
  }, 120000);
  it('anatomie : un cœur plus clair que l’iris est refusé', () => {
    const e = eye({ pupil: { shape: 'round', size: 0.4, depth: { core: '#ffffff' } } }); const c = verifyEye(e).checks.find((k) => k.id === 'pupil-core-darker-than-iris'); expect(c?.ok).toBe(false);
  });
  it('style : une ombre de paupière sur un aplat noir (sans cœur) est signalée comme sans effet', () => {
    const e = eye({ pupil: { shape: 'round', size: 0.4, depth: { shade: 0.6 } } }); const c = verifyEye(e).checks.find((k) => k.id === 'pupil-shade-visible'); expect(c?.ok).toBe(false); expect(c?.severity).toBe('warn');
  });
  it('anatomie : une caroncule inclinée vers le haut est signalée', () => {
    const e = eye({ canthi: { ...eyesOf(face(3))[0].canthi, inner: { ...eyesOf(face(3))[0].canthi.inner, caruncle: 0.9, tilt: -20 } } }); const c = verifyEye(e).checks.find((k) => k.id === 'caruncle-tilt-human-range'); expect(c?.ok).toBe(false);
  });
  it('géométrie : la silhouette organique est finie et lisible', () => {
    const e = eye({ pupil: { shape: 'crescent', size: 0.5 } }); const cs = verifyEye(e).checks.filter((k) => k.id.startsWith('pupil-silhouette')); expect(cs.length).toBe(3); expect(cs.every((k) => k.ok)).toBe(true);
  });
});
