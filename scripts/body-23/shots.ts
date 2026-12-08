/** Itération 23 : rendus avant/après de `clavicleTipFit`. Usage : tsx shots.ts archétype hôte fit dossier. Écrit back-<arch>-<hôte>-fit<fit>.png (figure de dos avec la tête entière, 900 px de large) et front-<arch>-<hôte>-fit<fit>.rgba + .json (corps de face, 1200 px de haut). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { renderVolumesPixel } from '../../src/body/volume/pixel';
import { backFigure } from '../lib/figure-back';
import { bodyHost } from '../lib/body-host';
const arch = process.argv[2] ?? 'thin', seed = Number(process.argv[3] ?? '7'), fit = Number(process.argv[4] ?? '0'), out = process.argv[5] ?? '/tmp/w23';
mkdirSync(out, { recursive: true });
const vol = { torso: { neckLean: 1, clavicleTipFit: fit, clavicleTipMargin: 0 } };
const tag = `${arch}-${seed}-fit${fit}`;
if (process.env.ONLY !== 'front') {
  const f = backFigure(arch, seed, 180, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', bodyOutline: 1.2, vol } as never);
  writeFileSync(`${out}/back-${tag}.png`, new Resvg(f.svg).render().asPng());
}
if (process.env.ONLY !== 'back') {
  const H = bodyHost(seed), set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, H.a, { torso: { clavicleTipFit: fit, clavicleTipMargin: 0 } } as never), r = (renderVolumesPixel(set, { skin: H.skin, heightPx: 1200 } as never) as unknown as { pixels: { w: number; h: number; rgba: Uint8ClampedArray } }).pixels;
  writeFileSync(`${out}/front-${tag}.rgba`, Buffer.from(r.rgba.buffer, r.rgba.byteOffset, r.rgba.byteLength)); writeFileSync(`${out}/front-${tag}.json`, JSON.stringify({ w: r.w, h: r.h }));
}
console.log(JSON.stringify({ tag, done: true }));
