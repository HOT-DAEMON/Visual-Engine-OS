import { mkdirSync, writeFileSync } from 'node:fs';
import { board } from './lib/board';
import { portrait } from './lib/skin-chroma';
import { BOARDS } from './lib/skin-chroma-boards';

/** Planches de preuve de la complexion → `artefacts/skin-chroma/`. Usage : `npx tsx scripts/artefacts-skin-chroma.ts [nom…]` (sans nom : toutes, ≈ 15 min). */
const OUT = 'artefacts/skin-chroma';
mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2);
for (const b of BOARDS) {
  if (wanted.length && !wanted.some((w) => b.file.startsWith(w))) continue;
  const w = b.w ?? 400, h = b.h ?? 490;
  writeFileSync(`${OUT}/${b.file}.png`, board(b.title, b.cells.map(([label, spec]) => ({ label, ...portrait(spec, w, h) })), b.cols, w, h));
  console.log('écrit', b.file);
}
