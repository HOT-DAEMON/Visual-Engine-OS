import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { eyeLashSet, holeOwners, inkParts, inkPath, openingGeometry, tracedInk } from '../src/geometry/eye';
import { TRACED_INK } from '../src/geometry/eye/envelope-ink.data';
import { readFileSync } from 'node:fs';
import { TRACED_FAMILIES, TRACED_SHAPES } from '../src/geometry/eye/opening-families';
import { applyShapeFamily, shapeFamilyForSeed, SHAPE51_SHARE } from '../src/generation/eye-shape-families51';
import { PHOTO4_IRIS_FAMILIES, photoIrisFamily4 } from '../src/generation/eye-iris-families-photo4';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { openingSilhouette, traceSilhouette } from '../src/verify/eye-shape51';
import { rasterEye, verifyShapeRender } from '../scripts/lib/verify-eye-shape-render';

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const base = (): Obj => ({ kind: 'eye', id: 'e', seed: 7, finish: 'shaded', shape: { width: 240, height: 130 }, iris: { detail: { density: 0.5 } }, lids: { wing: 0, liner: null }, lashes: { upper: { count: 12 }, lower: { count: 4 } } });
const fam = (f: (typeof TRACED_FAMILIES)[number]): Obj => applyShapeFamily(base() as never, f, mulberry32(3)) as Obj;
const changed = (a: Obj, b: Obj): number => { const x = rasterEye(a).px, y = rasterEye(b).px; let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i]! - y[i]!) + Math.abs(x[i + 1]! - y[i + 1]!) + Math.abs(x[i + 2]! - y[i + 2]!) > 12) n++; return n; };

describe('passe 51 : familles de formes tracées', () => {
  it('20 familles acceptées par le schéma, chacune avec son encre relevée ; les cils procéduraux sont remplacés', () => {
    expect(TRACED_FAMILIES.length).toBe(20);
    for (const f of TRACED_FAMILIES) {
      const e = EyeSpec.parse(fam(f)); expect(e.shape.style).toBe(f); expect(TRACED_INK[f].length).toBeGreaterThan(0);
      const g = openingGeometry(e.shape, e.canthi); const set = eyeLashSet(e, g, 8);
      expect(set.upper.length + set.lower.length).toBe(0);
    }
  });
  it('correspondance avec les références : recouvrement ≥ 0,85 et écart moyen ≤ 0,75 px source (références peintes 33 / 36 : bord de pinceau flou) (scripts/eye-refs/compare_envelopes.py)', () => {
    const r = JSON.parse(readFileSync('references/eyes/envelope-fidelity.json', 'utf8')) as Record<string, { iou: number; meanGapPx: number }>;
    expect(Object.keys(r).sort()).toEqual([...TRACED_FAMILIES].sort());
    for (const [f, v] of Object.entries(r)) { expect(v.iou, f).toBeGreaterThanOrEqual(0.85); expect(v.meanGapPx, f).toBeLessThanOrEqual(0.75); }
  });
  it('encre : aux réglages neutres elle EST le relevé (déformation nulle) ; un levier la déplace', () => {
    for (const f of TRACED_FAMILIES) {
      const e = EyeSpec.parse({ kind: 'eye', id: 'n', shape: { style: f, width: 200, height: 200 * TRACED_SHAPES[f].aspect } });
      const g = openingGeometry(e.shape, e.canthi); const ink = tracedInk({ upper: f, lower: f, crease: f }, g)!; const c = TRACED_INK[f][0]!;
      const x = (-g.s * g.w) / 2 + g.s * c[0]! * g.w, y = (c[1]! - 0.5) * g.hEff;
      expect(Math.min(...ink.flat().map((p) => Math.hypot(p.x - x, p.y - y))), f).toBeLessThan(0.5);
      const t = EyeSpec.parse({ ...e, shape: { ...e.shape, tiltDeg: 20 } });
      expect(inkPath(tracedInk({ upper: f, lower: f, crease: f }, openingGeometry(t.shape, t.canthi))!), f).not.toBe(inkPath(ink));
    }
    expect(tracedInk(null, openingGeometry(EyeSpec.parse({ kind: 'eye', id: 'a' }).shape, EyeSpec.parse({ kind: 'eye', id: 'a' }).canthi))).toBeNull();
  });
  it('les silhouettes sont distinctes entre elles (pas deux fois la même forme)', () => {
    for (const [i, a] of TRACED_FAMILIES.entries()) for (const b of TRACED_FAMILIES.slice(i + 1)) {
      const A = traceSilhouette(a), B = traceSilhouette(b); const d = A.reduce((s, p, k) => s + Math.hypot(p.x - B[k]!.x, p.y - B[k]!.y), 0) / A.length;
      const aspect = Math.abs(TRACED_SHAPES[a].aspect - TRACED_SHAPES[b].aspect);
      expect(d + aspect, `${a}/${b}`).toBeGreaterThan(0.045);
    }
  });
  it('verifyEye : aucune erreur, et les règles de forme répondent', () => {
    for (const f of TRACED_FAMILIES) {
      const r = verifyEye(fam(f) as never);
      expect(r.checks.filter((c) => !c.ok && c.severity === 'error').map((c) => c.id), f).toEqual([]);
      expect(r.checks.filter((c) => c.id.startsWith('shape-') && !c.ok).map((c) => c.id), f).toEqual([]);
    }
  });
  it('vérification sur pixels : géométrie, anatomie, style', () => {
    for (const f of TRACED_FAMILIES) expect(verifyShapeRender(fam(f)).filter((c) => !c.ok).map((c) => `${c.id} ${c.value}`), f).toEqual([]);
  });
  it('les leviers communs restent vivants sur une forme tracée (hauteur, ouverture, inclinaison, ligne des canthi, arrondi des coins)', () => {
    const e = fam('flame'); const s = (p: Obj): Obj => ({ ...e, shape: { ...e.shape, ...p } });
    for (const p of [{ height: e.shape.height * 1.3 }, { openness: 0.6 }, { tiltDeg: 18 }, { upperFraction: 0.75 }, { lowerPeak: 0.4 }]) expect(changed(e, s(p)), JSON.stringify(p)).toBeGreaterThan(500);
    for (const side of ['inner', 'outer']) expect(changed(e, { ...e, canthi: { ...e.canthi, [side]: { ...e.canthi?.[side], roundness: 1 } } }), side).toBeGreaterThan(40);
  });
  it('les réglages neutres reproduisent exactement le tracé', () => {
    for (const f of TRACED_FAMILIES) {
      const T = TRACED_SHAPES[f]; const e = EyeSpec.parse({ kind: 'eye', id: 'n', shape: { style: f, width: 200, height: 200 * T.aspect } });
      const A = openingSilhouette(openingGeometry(e.shape, e.canthi)), B = traceSilhouette(f);
      expect(Math.max(...A.map((p, k) => Math.hypot(p.x - B[k]!.x, p.y - B[k]!.y))), f).toBeLessThan(0.01);
    }
  });
  it('tirage : part, déterminisme, toutes les familles sortent ; visages riches sans erreur de forme', () => {
    let n = 0; const seen = new Set<string>();
    for (let s = 1; s <= 600; s++) { const f = shapeFamilyForSeed(s); expect(shapeFamilyForSeed(s)).toBe(f); if (f) { n++; seen.add(f); } }
    expect(Math.abs(n / 600 - SHAPE51_SHARE)).toBeLessThan(0.06); expect(seen.size).toBe(TRACED_FAMILIES.length);
    const seeds = Array.from({ length: 60 }, (_, i) => i + 1).filter((s) => shapeFamilyForSeed(s)).slice(0, 4);
    let worn = 0;   // passe 52 : une famille qui rendrait l'iris illisible RENONCE sur ce visage (les deux yeux ensemble, sans encre)
    for (const s of seeds) {
      const f = generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1 }, eyePreset: 'full' } as never) as Obj;
      expect((compileScene({ width: 800, height: 900, background: '#f4ede6', objects: f.objects } as never) as Obj).ok).toBe(true);
      const eyes = f.objects.filter((x: Obj) => x.kind === 'eye'); const wears = eyes[0].shape.style === shapeFamilyForSeed(s); if (wears) worn++;
      for (const o of eyes) { if (wears) expect(o.shape.style).toBe(shapeFamilyForSeed(s)); else expect(o.shape.ink ?? null).toBeNull(); expect(verifyEye(o).checks.filter((c) => !c.ok && c.severity === 'error' && c.id.startsWith('shape-')).map((c) => c.id)).toEqual([]); }
    }
    expect(worn).toBeGreaterThanOrEqual(3);
  }, 240000);
});

describe('passe 51 : composition des enveloppes', () => {
  it('découpage : les composants d’une même famille recomposent son aire d’encre', () => {
    const area = (cs: readonly (readonly { x: number; y: number }[])[]): number => cs.reduce((s, c) => s + Math.abs(c.reduce((a, p, i) => a + p.x * c[(i + 1) % c.length]!.y - c[(i + 1) % c.length]!.x * p.y, 0) / 2), 0);
    for (const f of TRACED_FAMILIES) {
      const e = EyeSpec.parse({ kind: 'eye', id: 'n', shape: { style: f, width: 200, height: 200 * TRACED_SHAPES[f].aspect } }); const g = openingGeometry(e.shape, e.canthi);
      const all = area(tracedInk({ upper: f, lower: f, crease: f }, g)!);
      const parts = area(tracedInk({ upper: f, lower: 'none', crease: 'none' }, g)!) + area(tracedInk({ upper: f, lower: f, crease: 'none' }, g)!) - area(tracedInk({ upper: f, lower: 'none', crease: 'none' }, g)!) + area(tracedInk({ upper: f, lower: f, crease: f }, g)!) - area(tracedInk({ upper: f, lower: f, crease: 'none' }, g)!);
      expect(Math.abs(parts / all - 1), f).toBeLessThan(0.01);
    }
  });
  it('un jour ne voyage jamais sans son porteur ; sur un visage, aucun regard latéral imposé (pas de strabisme)', () => {
    for (const f of TRACED_FAMILIES) { const roles = inkParts(f); holeOwners(TRACED_INK[f]).forEach((o, i) => { if (o !== null) expect(roles[i], `${f}#${i}`).toBe(roles[o]); }); }
    for (const f of ['keen', 'sidelong'] as const) { expect((applyShapeFamily(base() as never, f, mulberry32(5)) as Obj).gaze.yawDeg).toBe(0); expect(Math.abs((applyShapeFamily(base() as never, f) as Obj).gaze.yawDeg)).toBeGreaterThan(5); }
  });
  it('une enveloppe tracée ne reçoit aucun arc de compression procédural (seuls les plis de la référence)', () => {
    const svg = (o: Obj): string => (compileScene({ width: 400, height: 300, background: '#ffffff', objects: [{ ...o, finish: 'flat', transform: { x: 200, y: 150 } }] } as never) as Obj).svg;
    const lids = { compression: { upper: 0.8, lower: 0.8 }, lower: {} };
    expect(svg({ ...base(), lids })).toContain('-compress-');
    expect(svg({ ...fam('calm'), lids: { ...fam('calm').lids, ...lids } })).not.toContain('-compress-');
  });
  it('chaque composant change le dessin ; une ouverture procédurale peut porter une encre relevée', () => {
    const e = applyShapeFamily(base() as never, 'tareme') as Obj; const mix = (m: Obj): Obj => ({ ...e, shape: { ...e.shape, ink: { upper: 'tareme', lower: 'tareme', crease: 'tareme', ...m } } });   // réf. 14 : pli détaché
    expect(changed(e, mix({}))).toBe(0);
    for (const m of [{ upper: 'fringe' }, { lower: 'wave' }, { crease: 'none' }]) expect(changed(e, mix(m)), JSON.stringify(m)).toBeGreaterThan(150);
    const plain = base(); expect(changed(plain, { ...plain, shape: { ...plain.shape, style: 'round', ink: { upper: 'glamour', lower: 'calm', crease: 'none' } } })).toBeGreaterThan(2000);
  });
  it('tirage : recombinaisons nombreuses, sans erreur, iris visible', () => {
    const seen = new Set<string>(); const bad: string[] = [];
    for (let s = 1; s <= 160; s++) {
      const f = TRACED_FAMILIES[s % TRACED_FAMILIES.length]!; const e = applyShapeFamily(base() as never, f, mulberry32(s)) as Obj;
      seen.add(`${f}|${JSON.stringify(e.shape.ink)}`);
      for (const c of verifyEye(e as never).checks) if (!c.ok && c.severity === 'error') bad.push(`${f} ${JSON.stringify(e.shape.ink)} ${c.id}`);
    }
    expect(bad).toEqual([]); expect(seen.size).toBeGreaterThan(90);
  }, 120000);
});

describe('passe 51 : modelé des iris', () => {
  const eye = (iris: Obj): Obj => ({ ...base(), shape: { width: 240, height: 200, style: 'round' }, iris: { radius: 0.45, ...iris } });
  const flower = { count: 5, gap: 0.4, tint: '#b9dcf2' };
  const ros = { kind: 'rosette', petals: 0, outer: 0.6, fill: '#e8b830' };
  it('striae, shade (fleur) et shade (motifs) : neutres à 0, visibles en pixels sinon', () => {
    const f0 = eye({ detail: { flower } }), m0 = eye({ detail: { motifs: [ros] } });
    expect(changed(f0, eye({ detail: { flower: { ...flower, striae: 0, shade: 0 } } }))).toBe(0);
    expect(changed(f0, eye({ detail: { flower: { ...flower, striae: 7 } } }))).toBeGreaterThan(400);
    expect(changed(f0, eye({ detail: { flower: { ...flower, shade: 1 } } }))).toBeGreaterThan(2000);
    expect(changed(m0, eye({ detail: { motifs: [{ ...ros, shade: 1 }] } }))).toBeGreaterThan(2000);
  });
  it('les 13 familles retravaillées restent valides', () => {
    for (const f of PHOTO4_IRIS_FAMILIES) {
      const e = applyIrisPreset(eye({}) as never, photoIrisFamily4(f, mulberry32(3)), 'round', false) as Obj;
      expect(verifyEye(e as never).checks.filter((c) => !c.ok && c.severity === 'error').map((c) => c.id), f).toEqual([]);
    }
  });
});
