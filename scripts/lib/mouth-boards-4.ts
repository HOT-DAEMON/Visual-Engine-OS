import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { board, cell, type CellSpec } from './board';

export const OUT4 = 'artefacts/mouth-engine-4';
mkdirSync(OUT4, { recursive: true });
export type Cell4 = CellSpec & { label: string };
export const LIGHT = { azimuthDeg: 330, elevationDeg: 55 };
/** Rend une planche (PNG réel, jamais retouché) dans `artefacts/mouth-engine-4/`. */
export function save4(name: string, title: string, specs: Cell4[], cols: number, w: number, h: number, seed = 321): void {
  const t = Date.now();
  const cells = specs.map((s) => ({ ...cell({ seed, focus: 'mouth', light: LIGHT, ...s, patch: { anatomyEngine: 'structured', ...(s.patch ?? {}) } }, w, h), label: s.label }));
  writeFileSync(`${OUT4}/${name}.png`, board(title, cells, cols, w, h));
  console.log(`${name}.png  ${cells.length} cellules  ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
/** Cellule PNG d'une zone d'une image de référence, centrée sur fond neutre (comparaison côte à côte ; la boîte est celle annotée dans `measure-levres.py`). */
export function refCell(img: string, box: [number, number, number, number], w: number, h: number, label: string): { png: Buffer; label: string } {
  const out = `/tmp/refcell-${img.replace('.jpg', '')}-${box.join('_')}.png`;
  execFileSync('python3', ['-c', `
from PIL import Image
im=Image.open('references/levres/${img}').convert('RGB').crop(tuple(${JSON.stringify(box)}))
im.thumbnail((${w}-20,${h}-20)); c=Image.new('RGB',(${w},${h}),(27,31,46)); c.paste(im,((${w}-im.width)//2,(${h}-im.height)//2)); c.save('${out}')`]);
  return { png: readFileSync(out), label };
}
export { board, cell };
