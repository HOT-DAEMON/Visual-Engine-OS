/** Calibrage des bornes de `sleek/verify42.ts` (docs/HAIR-PASS42-MEASURE.md) : écart de tracé p99 et marches de ton PAR TÊTE, 60 graines × 4 familles, lissé contre coins vifs. Usage : npx tsx scripts/hair-grammar/calibrate-pass42.ts */
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../../src/hair-grammar/wavy/spec';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../../src/hair-grammar/sleek/profile';
import { pathDeviation, stepStats } from '../../src/hair-grammar/sleek/verify42';
const fams: Record<string, (s: number) => any> = { longs: sampleSleek, carré: (s) => bobToSleek(sampleBob(s)), 'carré ondulé': (s) => wavyToSleek(sampleWavy(s, 'bob')), 'long ondulé': (s) => wavyToSleek(sampleWavy(s, 'long')) };
const q = (a: number[], p: number): number => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))] as number; };
for (const [name, f] of Object.entries(fams)) for (const crisp of [true, false]) {
  const p99s: number[] = []; const meds: number[] = []; const p90s: number[] = [];
  for (let s = 1; s <= 60; s++) { const P: any = sleekProfileOf(buildSleek({ ...f(s), crisp: crisp ? true : undefined })); const dev = (P.accessories as any[]).filter((a) => /-(band|lit|lit2|rim|fibre|halo|hl|core|streak)$/.test(a.kind) && a.ring.length >= 4).filter((_, i) => i % 9 === 0).map((a) => pathDeviation(a.ring, crisp)); p99s.push(q(dev, .99)); const st = stepStats(P); meds.push(st.med); p90s.push(st.p90); }
  console.log(name.padEnd(13), crisp ? 'coins vifs' : 'lissé     ', 'p99 par tête : min', q(p99s, 0).toFixed(4), 'médiane', q(p99s, .5).toFixed(4), 'max', q(p99s, 1).toFixed(4), '| marche med max', q(meds, 1), 'min', q(meds, 0), '| p90 max', q(p90s, 1), 'min', q(p90s, 0));
}
