import { mkdirSync, writeFileSync } from 'node:fs';
import { board, cell, type CellSpec } from './board';
import { rasterPng } from './raster';

export const OUT3 = 'artefacts/mouth-engine-3';
mkdirSync(OUT3, { recursive: true });
export type Cell3 = CellSpec & { label: string };
/** Rend une planche (PNG réel, jamais retouché) dans `artefacts/mouth-engine-3/`. */
export function save3(name: string, title: string, specs: Cell3[], cols: number, w: number, h: number, seed = 321): void {
  const t = Date.now();
  const cells = specs.map((s) => ({ ...cell({ seed, focus: 'mouth', ...s, patch: { anatomyEngine: 'structured', ...(s.patch ?? {}) } }, w, h), label: s.label }));
  writeFileSync(`${OUT3}/${name}.png`, board(title, cells, cols, w, h));
  console.log(`${name}.png  ${cells.length} cellules  ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
/** Carte de chaleur SVG → PNG (matrice de distances entre expressions). */
export function heatmap(name: string, title: string, labels: string[], dist: number[][], thr: number): void {
  const n = labels.length, c = 15, m = 150, W = m + n * c + 20, H = m + n * c + 50;
  const cells = dist.flatMap((row, i) => row.map((d, j) => {
    const t = Math.min(1, d / 3), hue = d < thr ? '#d6336c' : `rgb(${Math.round(30 + 60 * t)},${Math.round(60 + 150 * t)},${Math.round(90 + 120 * t)})`;
    return `<rect x="${m + j * c}" y="${m + i * c}" width="${c - 1}" height="${c - 1}" fill="${i === j ? '#222' : hue}"/>`;
  })).join('');
  const lab = labels.map((l, i) => `<text x="${m - 4}" y="${m + i * c + 11}" text-anchor="end" font-size="10" fill="#e8ecf5" font-family="DejaVu Sans, sans-serif">${l}</text><text transform="translate(${m + i * c + 11},${m - 4}) rotate(-90)" font-size="10" fill="#e8ecf5" font-family="DejaVu Sans, sans-serif">${l}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#1b1f2e"/><text x="12" y="24" fill="#fff" font-size="16" font-family="DejaVu Sans, sans-serif">${title}</text>${cells}${lab}<text x="12" y="${H - 14}" fill="#e8ecf5" font-size="11" font-family="DejaVu Sans, sans-serif">rose = distance &lt; ${thr} (expressions qui se confondent) · bleu → vert = de plus en plus distinctes</text></svg>`;
  writeFileSync(`${OUT3}/${name}.png`, rasterPng(svg, { fonts: true }));
  console.log(`${name}.png`);
}
