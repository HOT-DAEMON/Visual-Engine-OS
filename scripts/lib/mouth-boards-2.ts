import { mkdirSync, writeFileSync } from 'node:fs';
import { board, cell, type CellSpec } from './board';

export const OUT2 = 'artefacts/mouth-engine-2';
mkdirSync(OUT2, { recursive: true });
export type Cell2 = CellSpec & { label: string };
const S = { anatomyEngine: 'structured' } as const;
/** Bouche ouverte, sourire, tous les moteurs étendus (base des planches de la 2e passe). */
export const BASE2 = { mouth: { open: 0.78, gums: 0.8, tongue: 0.7, aperture: { span: 0.92 }, lips: { mode: 'detailed' }, dentition: { mode: 'individual', family: 'natural' }, oral: { mode: 'anatomical' }, cavityLight: { mode: 'on' } }, deform: { expression: { smile: 0.7 } } };
export const merge2 = (patch: Record<string, unknown>, base: Record<string, unknown> = BASE2): Record<string, unknown> => {
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' ? merge2(v as Record<string, unknown>, base[k] as Record<string, unknown>) : v;
  return out;
};
/** Rend une planche (PNG réel, jamais retouché) dans `artefacts/mouth-engine-2/`. */
export function save2(name: string, title: string, specs: Cell2[], cols: number, w: number, h: number, seed = 321): void {
  const t = Date.now();
  const cells = specs.map((s) => ({ ...cell({ seed, focus: 'mouth', ...s, patch: { ...S, ...(s.patch ?? {}) } }, w, h), label: s.label }));
  writeFileSync(`${OUT2}/${name}.png`, board(title, cells, cols, w, h));
  console.log(`${name}.png  ${cells.length} cellules  ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
