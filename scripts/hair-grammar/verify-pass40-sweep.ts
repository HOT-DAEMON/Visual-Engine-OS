// Balaye N graines (mèche longue et carré), compte les remarques du vérificateur ; usage : npx tsx scripts/hair-grammar/verify-pass40-sweep.ts 100
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { verifySleek } from '../../src/hair-grammar/sleek/verify';
const N = Number(process.argv[2] ?? 100);
for (const [name, mk] of [['sleek', (s: number) => sampleSleek(s)], ['carré', (s: number) => bobToSleek(sampleBob(s))]] as const) {
  const cnt = new Map<string, number>(); let bad = 0;
  for (let s = 1; s <= N; s++) { const is = verifySleek(mk(s)); if (is.length) { bad++; for (const i of is) { const k = `${i.layer}: ${i.detail.replace(/[0-9.]+/g, '#')}`; cnt.set(k, (cnt.get(k) ?? 0) + 1); } } }
  console.log(`${name}: ${bad}/${N} graines avec remarque`); for (const [k, v] of [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log('  ', v, k);
}
