import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { PHOTO4_IRIS_FAMILIES, PHOTO4_IRIS_MEASURES, photoIrisFamily4 } from '../src/generation/eye-iris-families-photo4';
import { verifyEye } from '../src/verify/eye';
import { png, sheet } from './artefacts-eyes-pass51';

/** Face-à-face référence / rendu de chaque iris « photo 4 ». Usage : `tsx scripts/artefacts-eyes-pass51-iris.ts <nom-planche> [familles…]`. */
const [name = 'planche-iris', ...only] = process.argv.slice(2);
const meas = JSON.parse(readFileSync('references/eyes/measures-iris-photo4.json', 'utf8')).eyes as any[]; // eslint-disable-line @typescript-eslint/no-explicit-any
const SIZE: Record<string, [number, number]> = { '30.jpg': [564, 415], '33.jpg': [564, 564], '34.jpg': [564, 564], '36.jpg': [564, 703], '37.jpg': [677, 639], '38.jpg': [668, 636], '40.jpg': [564, 752], '42.jpg': [736, 918], '43.jpg': [736, 414], '46.jpg': [736, 736] };
const eye = { kind: 'eye', id: 'a', seed: 7, finish: 'shaded', shape: { width: 240, height: 200, style: 'round' }, iris: { radius: 0.47, material: {} }, lids: { wing: 0, liner: null }, lashes: { upper: { count: 10 }, lower: { count: 0 } }, eyebrow: null };
const cells = PHOTO4_IRIS_FAMILIES.filter((f) => !only.length || only.includes(f)).flatMap((f) => {
  const ref = PHOTO4_IRIS_MEASURES[f].ref; const L = meas.find((e) => e.id === ref).limbe; const E = meas.find((e) => e.id === ref); const file = E.file.split('/').pop() as string; const [iw, ih] = SIZE[file]!;
  const b64 = readFileSync(`references/eyes/${file}`).toString('base64'); const r = Math.max(L.rx, L.ry) * 1.12;
  const crop = Buffer.from(new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="300" height="300" viewBox="${L.cx - r} ${L.cy - r} ${2 * r} ${2 * r}"><image width="${iw}" height="${ih}" href="data:image/jpeg;base64,${b64}"/></svg>`).render().asPng());
  const e = applyIrisPreset(eye as never, photoIrisFamily4(f, mulberry32(3)), 'round', false) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const bad = verifyEye(e).checks.filter((c) => !c.ok && c.severity === 'error').map((c) => c.id); if (bad.length) console.log(f, bad.join(','));
  return [{ label: `réf ${ref}`, png: crop }, { label: f, png: png([{ ...e, transform: { x: 150, y: 150, scale: 1 } }], 300, 300, null, 600) }];
});
sheet(cells, 6, 300, 300, name, process.env.OUT_DIR);   // `OUT_DIR` : dossier d’une passe ultérieure
