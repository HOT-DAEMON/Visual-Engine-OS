import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { FIBRE_GROWTH_FIT_MAX, FIBRE_GROWTH_MAX, RELIEF_STRENGTH_NATURAL_MAX, checkIrisFibres } from '../src/verify/eye-iris-fibres';
import { verifyEye } from '../src/verify/eye';
import { resolveEye } from '../src/render/eye/eye';
import { EyeSpec } from '../src/schema';
import { fibreMetric } from '../scripts/lib/eye-iris-atoms';
import { irisTexture, pearson, reliefControlEye } from '../scripts/lib/eye-relief-proof';

/**
 * PASSE 36 — (1) EYE-04O : le « biais angulaire des fibres » n'est pas une propriété des fibres : il SUIT LA LUMIÈRE de la scène (rapport 1,4–1,5 à 330°, ≈ 1 à 60° / 240°) ; les reflets en expliquent UNE PART (≈ 0,2 sur ≈ 0,45 d'excès) ; le reste (ombrage du matériau éclairé, ombre portée des paupières) n'est pas décomposé — docs/EYES-PASS-36.md § 1.
 * (2) EYE-04N ramifications et (3) EYE-04K relief stromal : deux feuilles opt-in de `iris.detail`, lues par `stromaFibers`, prouvées en pixels, vérifiées (`eye-iris-fibres.ts`).
 */
const svgOf = (spec: unknown): string => (compileScene({ width: 600, height: 400, background: '#fff', objects: [{ transform: { x: 300, y: 200 }, ...(spec as object) }] } as never) as { svg: string }).svg;
const gm = (r: number[]): number => Math.exp(r.reduce((a, v) => a + Math.log(v), 0) / r.length);
type Sec = { sectors: number[] };
const ratio = (s: number[]): number => (((s[3]! + s[4]! + s[5]!) / 3) / ((s[7]! + s[8]! + s[9]!) / 3));
const median = (v: number[]): number => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!;

describe('EYE-04O : le biais angulaire des fibres suit la lumière et les reflets (passe 36)', () => {
  it('le détecteur refactoré (masque partagé `exclusion`) redonne à l’identique les secteurs de la passe 35', () => {
    const a = JSON.parse(readFileSync('references/eyes/measures-iris-atoms.json', 'utf8')).eyes as Record<string, { sectors: unknown }>;
    const b = JSON.parse(readFileSync('references/eyes/measures-iris-fibres.json', 'utf8')).eyes as Record<string, { sectors: unknown }>;
    for (const k of Object.keys(a)) expect(b[k]!.sectors).toEqual(a[k]!.sectors);
  });
  it('moteur : biais à la lumière par défaut (330°), absent à 240° et réduit (en partie) sans reflets', () => {
    const rc = extra2Recipes(); const idx = rc.map((r, i) => (r.irisFamily === null ? i : -1)).filter((i) => i >= 0).slice(0, 10);
    const noH = (e: any) => ({ ...e, highlights: { primary: { size: 0.03, opacity: 0 }, secondary: null, list: [] } });
    const at = (az: number, f: (e: any) => any) => gm(idx.map((i) => ratio(fibreMetric<Sec>(f(generateExtra2Eye(i)) as never, 'sectors', { azimuthDeg: az, elevationDeg: 55 }).sectors)));
    const g330 = at(330, (e) => e); const g240 = at(240, (e) => e); const g330noH = at(330, noH);
    expect(g330).toBeGreaterThan(1.2);                 // biais net sous la lumière par défaut (10 yeux sur 12 en passe 35)
    expect(g240).toBeLessThan(g330 - 0.2);             // il suit la lumière : à 240° il disparaît
    expect(g330noH).toBeLessThan(g330 - 0.1);          // et il baisse sans reflets : les reflets en sont une cause établie, pas la seule
  }, 280_000);
});

describe('EYE-04N : ramifications des fibres', () => {
  const growth = (d: object, seed: number): number => fibreMetric<{ growth: number }>(reliefControlEye(seed, d), 'rings').growth;
  it('références : la densité de fibres par degré ne croît pas avec le rayon (médiane ≈ 1) ; maximum = FIBRE_GROWTH_MAX', () => {
    const s = JSON.parse(readFileSync('references/eyes/measures-iris-fibres.json', 'utf8')).summary as { n: number; growthMedian: number; growthMax: number; growthEndsMax: number };
    expect(s.n).toBe(8); expect(s.growthMedian).toBeGreaterThan(0.8); expect(s.growthMedian).toBeLessThan(1.2); expect(Math.abs(s.growthEndsMax - FIBRE_GROWTH_MAX)).toBeLessThan(0.05); expect(Math.abs(s.growthMax - FIBRE_GROWTH_FIT_MAX)).toBeLessThan(0.05);
  });
  it('rendu : `rate` 1 augmente la croissance mesurée ; `rate` 0 est neutre octet pour octet', () => {
    const seeds = [11, 22, 33, 44, 55]; const off = median(seeds.map((s) => growth({}, s))); const on = median(seeds.map((s) => growth({ branching: { rate: 1, reach: 0.4, spreadDeg: 10 } }, s)));
    expect(on - off).toBeGreaterThan(0.4);
    expect(svgOf({ kind: 'eye', id: 'x', ...reliefControlEye(5, { branching: { rate: 0, reach: 0.4, spreadDeg: 10 } }) })).toBe(svgOf({ kind: 'eye', id: 'x', ...reliefControlEye(5, {}) }));
  }, 120_000);
});

describe('EYE-04K : relief stromal', () => {
  it('rendu : la texture fine dépend de la lumière avec relief (corrélation basse), pas sans (≈ 1) ; `strength` 0 neutre', () => {
    const corr = (d: object): number => { const e = reliefControlEye(22, d); return pearson(irisTexture(e, 330).tex, irisTexture(e, 150).tex); };
    expect(corr({})).toBeGreaterThan(0.95);
    expect(corr({ relief: { strength: 0.5, width: 0.7 } })).toBeLessThan(0.8);
    expect(corr({ relief: { strength: 1, width: 0.7 } })).toBeLessThan(corr({ relief: { strength: 0.5, width: 0.7 } }));
    expect(svgOf({ kind: 'eye', id: 'x', ...reliefControlEye(5, { relief: { strength: 0, width: 0.7 } }) })).toBe(svgOf({ kind: 'eye', id: 'x', ...reliefControlEye(5, {}) }));
  }, 120_000);
});

describe('vérification des fibres (géométrique / anatomique / style)', () => {
  const eyeWith = (d: object) => resolveEye(EyeSpec.parse(reliefControlEye(1, d) as never));
  it('sans ramification ni relief : aucun contrôle ajouté', () => { expect(checkIrisFibres(eyeWith({}))).toEqual([]); });
  it('fourche : géométrie tenue (après la pupille, dans l’iris) ; anatomie signale `rate` au-dessus de la croissance mesurée', () => {
    const ok = checkIrisFibres(eyeWith({ branching: { rate: 0.5, reach: 0.4, spreadDeg: 40 } })); expect(ok.every((c) => c.ok)).toBe(true);
    const hi = checkIrisFibres(eyeWith({ branching: { rate: 1, reach: 0.4, spreadDeg: 12 } })); expect(hi.filter((c) => !c.ok).map((c) => c.id)).toEqual(['fibre-branching-growth']);
  });
  it('relief : le style signale un biseau au-delà du seuil ; verifyEye embarque les contrôles', () => {
    expect(checkIrisFibres(eyeWith({ relief: { strength: RELIEF_STRENGTH_NATURAL_MAX + 0.1, width: 0.7 } })).some((c) => !c.ok && c.layer === 'style')).toBe(true);
    const v = verifyEye(reliefControlEye(1, { relief: { strength: 0.5, width: 0.7 }, branching: { rate: 0.5, reach: 0.4, spreadDeg: 12 } }));
    expect(v.checks?.some((c) => c.id === 'fibre-daughter-in-iris')).toBe(true); expect(v.checks?.some((c) => c.id === 'relief-strength-natural')).toBe(true);
  });
});
