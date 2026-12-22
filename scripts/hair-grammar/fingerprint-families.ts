import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { compileScene } from '../../src/compile';
import { genScene } from '../../src/verify/hair-depth-scene';

/** Empreintes SVG (SHA-1) des AUTRES familles générées : avant / après une retouche des primitives partagées. Usage : npx tsx scripts/hair-grammar/fingerprint-families.ts <sortie.json>, puis comparer les deux fichiers. */
const out: Record<string, string> = {};
for (const fam of ['puff', 'twin', 'braid', 'buns', 'hime', 'sleek', 'bob', 'wavybob', 'wavylong'] as const)
  for (const seed of [1, 2, 3, 7]) for (const color of ['#2a1d18', '#c9a25e']) {
    const sc = compileScene(genScene(fam, seed, color, 321) as never); if (!sc.ok) throw new Error(sc.issues.join());
    out[`${fam}/${seed}/${color}`] = createHash('sha1').update(sc.svg).digest('hex');
  }
writeFileSync(process.argv[2]!, JSON.stringify(out, null, 1)); console.log(Object.keys(out).length, 'empreintes');
