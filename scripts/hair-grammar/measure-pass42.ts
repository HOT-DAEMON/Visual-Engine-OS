/** Mesures de la passe 42 (docs/HAIR-PASS42-MEASURE.md) : écart de tracé des tranches et marche de ton, contour lissé contre coins vifs, 12 graines × sleek / carré / ondulé. Usage : npx tsx scripts/hair-grammar/measure-pass42.ts */
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../../src/hair-grammar/wavy/spec';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../../src/hair-grammar/sleek/profile';
import { pathDeviation, stepStats } from '../../src/hair-grammar/sleek/verify42';
const fams: Record<string, (s: number) => any> = { sleek: sampleSleek, bob: (s) => bobToSleek(sampleBob(s)) };
try { const m: any = { sampleWavy, wavyToSleek }; if (m.sampleWavy) fams.wavy = (s) => m.wavyToSleek(m.sampleWavy(s, 'bob')); } catch {}
const q = (a: number[], p: number): number => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))] as number; };
for (const [name, f] of Object.entries(fams)) {
  for (const crisp of [false, true]) {
    const dev: number[] = []; const med: number[] = []; const p90: number[] = [];
    for (let s = 1; s <= 12; s++) { const S = { ...f(s), crisp: crisp ? true : undefined }; const P: any = sleekProfileOf(buildSleek(S)); const A = (P.accessories as any[]).filter((a) => /-(band|lit|lit2|rim)$/.test(a.kind) && a.ring.length >= 4);
      A.filter((_, i) => i % 9 === 0).forEach((a) => dev.push(pathDeviation(a.ring, crisp))); const st = stepStats(P); med.push(st.med); p90.push(st.p90); }
    console.log(name, crisp ? 'crisp' : 'lissé', 'dev p50', q(dev, .5).toFixed(5), 'p99', q(dev, .99).toFixed(5), 'max', q(dev, 1).toFixed(5), '| marche med(max graines)', q(med, 1), 'p90(max)', q(p90, 1));
  }
}
