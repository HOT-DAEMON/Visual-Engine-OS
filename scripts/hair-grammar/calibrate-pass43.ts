import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../../src/hair-grammar/sleek/profile';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleWavy, wavyToSleek } from '../../src/hair-grammar/wavy/spec';
import { domeMetrics } from '../../src/hair-grammar/sleek/verify43';
/** Étalonnage de la passe 43 : 60 graines × 4 familles, contenance retirée (avant) puis posée (après). Usage : npx tsx scripts/hair-grammar/calibrate-pass43.ts [graines=60] */
const N = Number(process.argv[2] ?? 60);
const fams: Record<string, (s: number) => any> = { longs: sampleSleek, carré: (s) => bobToSleek(sampleBob(s)), 'carré ondulé': (s) => wavyToSleek(sampleWavy(s, 'bob')), 'long ondulé': (s) => wavyToSleek(sampleWavy(s, 'long')) };
const q = (a: number[], p: number): number => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * (a.length - 1)))]!;
const f3 = (x: number): string => x.toFixed(4);
for (const mode of ['avant', 'après'] as const) for (const [name, f] of Object.entries(fams)) {
  const M: ReturnType<typeof domeMetrics>[] = [];
  for (let s = 1; s <= N; s++) { const S0 = f(s); const S = mode === 'avant' ? { ...S0, contain: undefined } : S0; const B = buildSleek(S); M.push(domeMetrics(S, B, sleekProfileOf(B))); }
  const col = (k: keyof (typeof M)[number]): number[] => M.map((m) => m[k] as number);
  console.log(`${mode.padEnd(6)} ${name.padEnd(13)} outMax max ${f3(Math.max(...col('outMax')))} | outFrac max ${f3(Math.max(...col('outFrac')))} | skullMax max ${f3(Math.max(...col('skullMax')))} | shiftMax max ${f3(Math.max(...col('shiftMax')))} | cover min ${f3(Math.min(...col('cover')))} méd ${f3(q(col('cover'), 0.5))} | côté min ${f3(Math.min(...col('coverL'), ...col('coverR')))}`);
}
