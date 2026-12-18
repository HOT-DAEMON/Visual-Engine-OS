/** Forme des fentes de la SORTIE du moteur (sleek et carré) sur N graines, à comparer à l'observé de la réf. 60 (measures-pass40.json). Usage : npx tsx scripts/hair-grammar/measure-pass40-bounds.ts [N=60] [nocut] */
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { slitShape } from '../../src/hair-grammar/sleek/verify40';
import { slitStats } from '../../src/hair-grammar/sleek/verify39';
import type { SleekSpec } from '../../src/hair-grammar/sleek/spec';
const N = Number(process.argv[2] ?? 60); const nocut = process.argv.includes('nocut');
const q = (v: number[], p: number): number => { const s = [...v].filter(Number.isFinite).sort((a, b) => a - b); return s[Math.floor(p * (s.length - 1))] ?? NaN; };
const strip = (S: SleekSpec): SleekSpec => (nocut && S.p39 ? ({ ...S, p39: { ...S.p39, cut: undefined } } as SleekSpec) : S);
for (const [name, mk] of [['sleek', (s: number) => sampleSleek(s)], ['carré', (s: number) => bobToSleek(sampleBob(s))]] as const) {
  const A: Record<string, number[]> = { n: [], depthMed: [], depthMax: [], cv: [], wMed: [], realN: [], realW: [], shape: [], share: [] }; const allD: number[] = []; const allW: number[] = [];
  for (let s = 1; s <= N; s++) {
    const S = strip(mk(s)); if (S.sweep || S.wavy) continue; const op = buildSleek(S).op; const L = slitStats(op, S.partOff); const H = slitShape(op);
    A.n!.push(L.n); A.depthMed!.push(H.depthMed); A.depthMax!.push(L.max); A.cv!.push(L.cv); A.wMed!.push(H.wMed); A.realN!.push(H.realN); A.realW!.push(H.realWMed); A.shape!.push(H.shapeMed); A.share!.push(H.share); allD.push(...H.depths); allW.push(...H.w10);
  }
  console.log(`${nocut ? 'SANS cut' : 'AVEC cut'} — ${name}`);
  for (const k of Object.keys(A)) { const v = A[k] as number[]; console.log('  ', k.padEnd(9), 'p10', q(v, 0.1).toFixed(3), 'méd', q(v, 0.5).toFixed(3), 'p90', q(v, 0.9).toFixed(3), 'max', q(v, 1).toFixed(3)); }
  console.log('   toutes fentes : profondeur méd', q(allD, 0.5).toFixed(3), 'p90', q(allD, 0.9).toFixed(3), '| largeur au bord méd', q(allW, 0.5).toFixed(3), 'p90', q(allW, 0.9).toFixed(3), `(${allD.length} fentes)`);
}
console.log('OBSERVÉ réf. 60 (n = 9) : profondeur méd 0,016 max 0,049 cv 0,87 | largeur au bord méd 0,014 (0,009-0,033) ; fentes ≥ 0,01 H : 6, largeur méd 0,0155 (0,009-0,033) | w50/w10 0,56 | part du bord 0,18 | 9 fentes');
