/** Vérification : `npx tsx scripts/verify-mouth3d.ts [graines] [--from=N] [--matrix [--step=N]] [--morphos]`. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { EXPRESSIONS, express, generateMouth, type ExpressionName } from '../src/mouth3d';
import { verifyMouth, rotationMatrix } from '../src/mouth3d/verify';

const N = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 40);
const names = Object.keys(EXPRESSIONS) as ExpressionName[];
const failures = new Map<string, { n: number; worst: number; first: string }>();
let total = 0;
const t0 = Date.now();
const from = Number(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? 1);
for (let seed = from; seed < from + N; seed++) {
  const name = names[seed % names.length]!;
  const v = verifyMouth(express(generateMouth(seed).mouth, [{ name }]), { width: 200, height: 160, ss: 1 });
  for (const c of v.checks) { total++; if (!c.ok) { const f = failures.get(c.id) ?? { n: 0, worst: c.value, first: `graine ${seed} (${name}) = ${c.value}` }; f.n++; failures.set(c.id, f); } }
}
console.log(`graines ${from}–${from + N - 1} : ${total} contrôles, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.table(Object.fromEntries(failures));
if (process.argv.includes('--matrix')) {
  const t = Date.now();
  const step = Number(process.argv.find((a) => a.startsWith('--step='))?.slice(7) ?? 10);
  const m = rotationMatrix({ jaw: { open: 0.5 }, muscles: { smile: 0.5 } }, step);
  console.log({ ...m, failures: m.failures.slice(0, 8), nFailures: m.failures.length }, `${((Date.now() - t) / 1000).toFixed(0)} s`);
  mkdirSync('artefacts/mouth3d-v2', { recursive: true });
  writeFileSync('artefacts/mouth3d-v2/matrice-rotations.json', JSON.stringify({ ...m, failures: m.failures.slice(0, 50), nFailures: m.failures.length }, null, 2));
}
if (process.argv.includes('--morphos')) {
  // Les trois axes (pas de 30°) sur douze morphologies et expressions différentes.
  const rows = Array.from({ length: 12 }, (_, i) => {
    const name = names[(i * 2) % names.length]!, m = rotationMatrix(express(generateMouth(500 + i).mouth, [{ name }]), 30);
    return { graine: 500 + i, expression: name, poses: m.poses, echecs: m.failures.length, symetrie: Number(m.maxMirrorDrift.toFixed(3)) };
  });
  console.table(rows);
  mkdirSync('artefacts/mouth3d-v2', { recursive: true });
  writeFileSync('artefacts/mouth3d-v2/matrice-morphologies.json', JSON.stringify(rows, null, 1));
}
