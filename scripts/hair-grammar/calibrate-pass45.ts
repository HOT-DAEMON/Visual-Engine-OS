import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleWavy, wavyToSleek } from '../../src/hair-grammar/wavy/spec';
import { sleekProfileOf } from '../../src/hair-grammar/sleek/profile';
import { verifySleek } from '../../src/hair-grammar/sleek/verify';
import { panel45Metrics } from '../../src/hair-grammar/sleek/verify45';
/** Étalonnage de la passe 45 : métriques de `verify45` et problèmes de `verifySleek` sur N graines × 4 familles. Usage : npx tsx scripts/hair-grammar/calibrate-pass45.ts [graines=60] */
const N = Number(process.argv[2] ?? 60);
const fams: Record<string, (s: number) => any> = { longs: sampleSleek, carré: (s) => bobToSleek(sampleBob(s)), 'carré ondulé': (s) => wavyToSleek(sampleWavy(s, 'bob')), 'long ondulé': (s) => wavyToSleek(sampleWavy(s, 'long')) };
const f3 = (x: number): string => x.toFixed(3);
for (const [name, f] of Object.entries(fams)) {
  const iss = new Map<string, number>(); const M: ReturnType<typeof panel45Metrics>[] = [];
  for (let s = 1; s <= N; s++) { const S0 = f(s); const S = process.env.BASE ? { ...S0, panel45: undefined, blade45: undefined } : S0; const B = buildSleek(S); if (S.panel45) M.push(panel45Metrics(B)); for (const i of verifySleek(S, sleekProfileOf(B)) as any) { const k = `${i.layer}: ${String(i.detail).replace(/[0-9.]+/g, '#').slice(0, 90)}`; iss.set(k, (iss.get(k) ?? 0) + 1); } }
  console.log(`== ${name} : panel45 ${M.length}/${N}`);
  if (M.length) for (const k of Object.keys(M[0]!) as (keyof (typeof M)[0])[]) { const c = M.map((m) => m[k]); console.log(`  ${String(k).padEnd(11)} min ${f3(Math.min(...c))} max ${f3(Math.max(...c))}`); }
  for (const [k, v] of iss) console.log(`  ! ${v}× ${k}`);
}
