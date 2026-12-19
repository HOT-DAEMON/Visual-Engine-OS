/**
 * Exporte le CONTOUR BAS de la chevelure du moteur (famille × graine), dans le repère H des références (t : sommet du crâne = 0, menton = 1 ; s : écart à l'axe), pour l'estimateur
 * `scripts/hair-grammar/hem_stats.py` (le même que pour les références : un seul instrument). Contour = enveloppe basse des anneaux de rideaux (+ sous-mèches fourchues) et de la masse de nuque.
 * Usage : npx tsx scripts/hair-grammar/hem-engine.ts <sortie.json> [N=60] [all|curtains|nape]
 */
import { writeFileSync } from 'node:fs';
import { crossings, type P2 } from '../../src/hair-grammar/puff/kit';
import { slice } from '../../src/hair-grammar/hime/clump';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../../src/hair-grammar/wavy/spec';
import { napeRing } from '../../src/hair-grammar/bob/profile';
import type { SleekSpec } from '../../src/hair-grammar/sleek/spec';

const [out, nArg, mode] = process.argv.slice(2);   // mode : « all » (défaut) | « curtains » (sans nuque) | « nape » (nuque seule)
const N = Number(nArg ?? 60);
if (!out) throw new Error('usage : hem-engine.ts <sortie.json> [N]');
const STEP = 0.003; const SMAX = 1.0;
export function hemContour(S: SleekSpec, nape: boolean): { s: number[]; b: (number | null)[] } {
  const B = buildSleek(S); const polys: P2[][] = [];
  if (mode !== 'nape') for (const c of [...B.curt, ...B.fork]) polys.push(slice(c.clump, 0, 1, 1, 0, 0) as P2[]);
  if (nape && mode !== 'curtains') polys.push(napeRing(B));
  const s: number[] = []; const b: (number | null)[] = [];
  for (let x = -SMAX; x <= SMAX + 1e-9; x += STEP) {
    let m = -Infinity; for (const p of polys) { const ts = crossings(p.map((q) => [q[1], q[0]] as P2), x); for (const t of ts) if (t > m) m = t; }
    s.push(Math.round(x * 1e4) / 1e4); b.push(Number.isFinite(m) ? Math.round(m * 1e5) / 1e5 : null);
  }
  return { s, b };
}
const rows: { family: string; seed: number; s: number[]; b: (number | null)[] }[] = [];
for (let seed = 1; seed <= N; seed++) {
  rows.push({ family: 'bob', seed, ...hemContour(bobToSleek(sampleBob(seed)), true) });
  rows.push({ family: 'wavybob', seed, ...hemContour(wavyToSleek(sampleWavy(seed, 'bob')), true) });
  rows.push({ family: 'sleek', seed, ...hemContour(sampleSleek(seed), false) });
}
writeFileSync(out, JSON.stringify(rows)); console.log('ok', rows.length, 'contours ->', out);
