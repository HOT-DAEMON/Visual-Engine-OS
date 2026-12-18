// Mesure des bornes de verify39 sur N graines (sleek + carré) : `npx tsx scripts/hair-grammar/measure-pass39-bounds.ts 120`
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../../src/hair-grammar/sleek/profile';
import { slitStats, capStats } from '../../src/hair-grammar/sleek/verify39';
const N = Number(process.argv[2] ?? 120); const q = (v: number[], p: number): number => [...v].sort((a, b) => a - b)[Math.floor(p * (v.length - 1))] as number;
for (const [name, mk] of [['sleek', sampleSleek], ['carré', (s: number) => bobToSleek(sampleBob(s))]] as const) {
  const R: Record<string, number[]> = { n: [], max: [], maxOff: [], cv: [], spCv: [], pieces: [], gainCv: [], hCv: [] };
  for (let s = 1; s <= N; s++) { const S = mk(s); if (S.sweep || S.wavy) continue; const B = buildSleek(S); const L = slitStats(B.op, S.partOff); const C = capStats(sleekProfileOf(B)); (R.n as number[]).push(L.n); (R.max as number[]).push(L.max); (R.maxOff as number[]).push(L.maxOffPart); if (L.n >= 4) { (R.cv as number[]).push(L.cv); (R.spCv as number[]).push(L.spacingCv); } (R.pieces as number[]).push(C.pieces); (R.gainCv as number[]).push(C.gainCv); (R.hCv as number[]).push(C.heightCv); }
  for (const k of Object.keys(R)) { const v = R[k] as number[]; console.log(name.padEnd(6), k.padEnd(7), 'n', v.length, 'min', q(v, 0).toFixed(3), 'p10', q(v, .1).toFixed(3), 'med', q(v, .5).toFixed(3), 'p90', q(v, .9).toFixed(3), 'max', q(v, 1).toFixed(3)); }
}
