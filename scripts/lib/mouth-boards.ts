import { mkdirSync, writeFileSync } from 'node:fs';
import { board, cell, type CellMeta, type CellSpec } from './board';

export const OUT = 'artefacts/mouth-engine';
mkdirSync(OUT, { recursive: true });
export type Cell = CellSpec & { label: string };
const S = { anatomyEngine: 'structured' } as const;
/** Bouche ouverte en sourire : dents, langue et gencive visibles (base des planches de dentition et de cavité). */
export const OPEN_SMILE = { mouth: { open: 0.8, gums: 0.8, tongue: 0.65, aperture: { span: 0.9 } }, deform: { expression: { smile: 0.8 } } };
/** Bouche fermée, lèvres détaillées (base des planches d'anatomie des lèvres). */
export const CLOSED = { mouth: { lips: { mode: 'detailed' } } };

/** Rend une planche (PNG réel, jamais retouché) ; `focus` par défaut = gros plan de la bouche. */
export function save(name: string, title: string, specs: Cell[], cols: number, w: number, h: number, seed = 321): void {
  const t = Date.now();
  const cells = specs.map((s) => ({ ...cell({ seed, focus: 'mouth', ...s, patch: { ...S, ...(s.patch ?? {}) } }, w, h), label: s.label }));
  writeFileSync(`${OUT}/${name}.png`, board(title, cells, cols, w, h));
  console.log(`${name}.png  ${cells.length} cellules  ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
/** Fusion superficielle de deux niveaux (`mouth` et `deform` sont fusionnés par le moteur ; ici on compose les morceaux). */
export const mix2 = (base: Record<string, unknown>, mouth: Record<string, unknown>, rest: Record<string, unknown> = {}): Record<string, unknown> => ({ ...base, ...rest, mouth: { ...(base.mouth as object), ...mouth } });
export type { CellMeta };
