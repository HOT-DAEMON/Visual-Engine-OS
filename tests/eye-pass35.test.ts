import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { atomMetrics } from '../scripts/lib/eye-iris-atoms';

/**
 * PASSE 35 — EYE-04O (variation de densité des fibres d'iris). Détecteur unique `fibre_sectors` (scripts/eye-refs/extract_iris_atoms.py ; pupille et reflets exclus) appliqué aux références ET aux rendus du moteur.
 * Établi : le moteur n'a PAS un pas angulaire uniforme (sa variation est dans la plage des références). Non établi : un biais angulaire commun aux yeux du moteur (9 yeux sur 12 plus riches vers 45–105°,
 * 3 références sur 10) dont six ablations n'ont pas isolé la cause → `it.todo` plus bas, rien de corrigé (docs/EYES-PASS-35.md § 1).
 */
const ref = JSON.parse(readFileSync('references/eyes/measures-iris-atoms.json', 'utf8')).eyes as Record<string, { sectors: { cv: number; minOverMax: number; sectors: number[] } }>;
const refCv = Object.values(ref).map((r) => r.sectors.cv).sort((a, b) => a - b);

/** Iris synthétique de contrôle : `n` rayons fins ; `keep` filtre les angles tracés (écran, degrés). */
function syntheticCv(keep: (deg: number) => boolean): number {
  const lines: string[] = [];
  for (let k = 0; k < 120; k++) { const deg = k * 3 + 1.5;   // pas de 3° : 5 traits par secteur de 15° (un pas de 1° bat avec l'échantillonnage polaire à 0,5°)
    if (!keep(deg)) continue; const a = (deg * Math.PI) / 180; lines.push(`<line x1="${500 + 40 * Math.cos(a)}" y1="${350 + 40 * Math.sin(a)}" x2="${500 + 200 * Math.cos(a)}" y2="${350 + 200 * Math.sin(a)}" stroke="#101010" stroke-width="2.4"/>`); }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700"><rect width="1000" height="700" fill="#7a8f55"/>${lines.join('')}</svg>`;
  const dir = mkdtempSync(join(tmpdir(), 'sect-')); const f = join(dir, 's.png'); writeFileSync(f, Buffer.from(new Resvg(svg).render().asPng()));
  return (JSON.parse(execFileSync('python3', ['scripts/eye-refs/extract_iris_atoms.py', '--png', f, '500', '350', '200', '200'], { encoding: 'utf8' })) as { sectors: { cv: number } }).sectors.cv;
}

describe('EYE-04O : variation angulaire de la densité des fibres (passe 35)', () => {
  it('références : 10 iris mesurés, 10 secteurs chacun, cv dans la plage physique', () => {
    expect(refCv.length).toBe(10);
    for (const r of Object.values(ref)) { expect(r.sectors.sectors.length).toBe(10); expect(r.sectors.cv).toBeGreaterThan(0.05); expect(r.sectors.cv).toBeLessThan(0.6); }
  });
  it('détecteur : contrôle négatif (fibres uniformes → cv faible) et positif (fibres dans une moitié des secteurs → cv fort)', () => {
    const uniform = syntheticCv(() => true);
    const half = syntheticCv((d) => (Math.floor(d / 15) % 2) === 0);
    expect(uniform).toBeLessThan(0.1); expect(half).toBeGreaterThan(0.4); expect(half).toBeGreaterThan(4 * uniform);
  }, 60_000);
  it('moteur : la variation angulaire des yeux standards (sans famille photo) est dans la plage des références, pas plus uniforme', () => {
    const rc = extra2Recipes(); const idx = rc.map((r, i) => (r.irisFamily === null ? i : -1)).filter((i) => i >= 0).slice(0, 10);
    const cv = idx.map((i) => atomMetrics(generateExtra2Eye(i) as never).sectors.cv).sort((a, b) => a - b); const med = cv[Math.floor(cv.length / 2)]!;
    expect(med).toBeGreaterThanOrEqual(refCv[0]!); expect(med).toBeLessThanOrEqual(refCv[refCv.length - 1]!);
  }, 120_000);
  // Biais angulaire commun (45–105°) : cause en partie isolée en passe 36 (tests/eye-pass36.test.ts : il suit la lumière de la scène ; les reflets en expliquent une part) ; aucune propriété des fibres en cause, aucune correction du moteur.
  it('le détecteur est déterministe (même œil, même mesure)', () => {
    const e = generateExtra2Eye(0) as never; expect(atomMetrics(e).sectors).toEqual(atomMetrics(e).sectors);
  }, 60_000);
});
