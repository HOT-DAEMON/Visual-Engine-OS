import { writeFileSync, mkdirSync } from 'node:fs';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../../src/hair-grammar/sleek/profile';
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { hlContinuity } from '../../src/hair-grammar/sleek/continuity';

/**
 * Mesure AVANT / APRÈS de la continuité du reflet de calotte (passe 32) sur les graines 1..N de `sleek` : lentille par mèche (`legacyLens`) contre bande commune au groupe.
 * Usage : npx tsx scripts/hair-grammar/measure-hl-continuity.ts [N=40] [sortie.json]
 */
const N = Number(process.argv[2] ?? 40); const out = process.argv[3];
const q = (a: number[], p: number): number => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] as number; };
type Row = { coverage: number[]; alignment: number[]; height: number[] }; const rows: Record<'legacy' | 'band', Row> = { legacy: { coverage: [], alignment: [], height: [] }, band: { coverage: [], alignment: [], height: [] } };
for (let seed = 1; seed <= N; seed++) for (const mode of ['legacy', 'band'] as const) {
  const base = sampleSleek(seed); const S = mode === 'legacy' ? { ...base, mat: { ...base.mat, legacyLens: true } } : base;
  const c = hlContinuity(S, sleekProfileOf(buildSleek(S))); const r = rows[mode]; r.coverage.push(c.coverage); if (Number.isFinite(c.alignment)) r.alignment.push(c.alignment); r.height.push(c.medianHeight);
}
const c3 = (a: number[]): number[] => [q(a, 0.1), q(a, 0.5), q(a, 0.9)].map((x) => Math.round(x * 1000) / 1000);
const summary = Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, { coverage: c3(r.coverage), alignment: c3(r.alignment), medianPieceHeight: c3(r.height) }]));
console.log('centiles 10 / 50 / 90 sur', N, 'graines ; coverage = part de l\'arc avec reflet ; alignment = écart quadratique des centres à une parabole / épaisseur médiane (0 = alignés) ; hauteur en H');
console.log(JSON.stringify(summary));
if (out) { mkdirSync(out.replace(/\/[^/]+$/, ''), { recursive: true }); writeFileSync(out, JSON.stringify({ seeds: N, summary, rows }, null, 1)); }
