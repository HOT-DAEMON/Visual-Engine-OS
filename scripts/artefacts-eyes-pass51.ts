import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../src';
import { mulberry32 } from '../src/core/prng';
import { TRACED_FAMILIES, type TracedFamily } from '../src/geometry/eye/opening-families';
import { applyShapeFamily } from '../src/generation/eye-shape-families51';
import { verifyEye } from '../src/verify/eye';

/** Artefacts de la passe 51 (voir docs/EYES-PASS-51.md). Sortie : artefacts/eyes-pass51/. Usage : `tsx scripts/artefacts-eyes-pass51.ts [formes|compositions]`. */
const OUT = 'artefacts/eyes-pass51'; mkdirSync(OUT, { recursive: true });
const want = new Set(process.argv.slice(2));
// Importé par les scripts d'iris et de têtes (qui réutilisent `png` / `sheet`) : ses planches ne sont rendues qu'en exécution directe.
const direct = (process.argv[1] ?? '').endsWith('artefacts-eyes-pass51.ts');
const on = (s: string): boolean => direct && (want.size === 0 || want.has(s));
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export const png = (objects: Obj[], w: number, h: number, name: string | null, zoom = w): Buffer => {
  const r: any = compileScene({ width: w, height: h, background: '#f4ede6', objects } as never); if (!r.ok) throw new Error(r.issues.join('\n')); // eslint-disable-line @typescript-eslint/no-explicit-any
  const buf = Buffer.from(new Resvg(r.svg as string, { fitTo: { mode: 'width', value: zoom } }).render().asPng()); if (name) writeFileSync(`${OUT}/${name}.png`, buf); return buf;
};
/** Grille de vignettes PNG (data URI) avec légendes, rastérisée d'un bloc. */
export const sheet = (cells: { label: string; png: Buffer }[], cols: number, cw: number, ch: number, name: string, dir = OUT): void => {
  mkdirSync(dir, { recursive: true });
  const rows = Math.ceil(cells.length / cols);
  const body = cells.map((c, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; return `<image x="${x}" y="${y}" width="${cw}" height="${ch}" href="data:image/png;base64,${c.png.toString('base64')}"/><text x="${x + 10}" y="${y + 22}" font-family="DejaVu Sans" font-size="17" fill="#222">${c.label}</text>`; }).join('');
  writeFileSync(`${dir}/${name}.png`, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cw}" height="${rows * ch}"><rect width="100%" height="100%" fill="#f4ede6"/>${body}</svg>`, { font: { loadSystemFonts: true } }).render().asPng());
};
export const baseEye = (): Obj => ({ kind: 'eye', id: 'a', seed: 7, finish: 'shaded', shape: { width: 260, height: 140, style: 'almond' }, iris: { material: { base: { type: 'radial', stops: [{ offset: 0, color: '#2a1a12' }, { offset: 0.6, color: '#8a5a2a' }, { offset: 1, color: '#2b160b' }] } }, detail: { density: 0.6 } }, lids: { wing: 0, liner: null }, lashes: { upper: { count: 14 }, lower: { count: 5 } } });

if (on('formes')) {
  const cells = TRACED_FAMILIES.map((f) => {
    const e = applyShapeFamily(baseEye() as never, f) as Obj;
    const bad = verifyEye(e).checks.filter((c) => !c.ok && c.severity === 'error').map((c) => c.id); if (bad.length) console.log(f, 'erreurs', bad.join(','));
    return { label: f, png: png([{ ...e, transform: { x: 205, y: 215, scale: 0.95 } }], 420, 360, null, 840) };
  });
  sheet(cells, 5, 420, 360, 'planche-formes');
}
if (on('compositions')) {
  // Même ouverture tirée plusieurs fois : la recombinaison (paupière haute × bas × pli) à partir des relevés.
  const bases: TracedFamily[] = ['velvet', 'tareme', 'crown', 'calm', 'bright', 'upswept'];
  const cells = bases.flatMap((f) => [0, 1, 2, 3, 4].map((k) => {
    let s = 11 + k * 7 + bases.indexOf(f) * 101; let e = applyShapeFamily(baseEye() as never, f, mulberry32(s)) as Obj;
    for (let t = 0; t < 8 && !e.shape.ink; t++) e = applyShapeFamily(baseEye() as never, f, mulberry32((s += 13))) as Obj;
    const m = e.shape.ink ?? { upper: f, lower: f, crease: f };
    return { label: `${f} ← ${m.upper} / ${m.lower} / ${m.crease}`, png: png([{ ...e, eyebrow: null, transform: { x: 210, y: 195, scale: 0.95 } }], 420, 340, null, 840) };
  }));
  sheet(cells, 5, 420, 340, 'planche-compositions');
}
