import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { cellSvg } from './lib/board';
import { rasterPng } from './lib/raster';
import { LIP_CASES } from './lib/lip-cases';
import { mouthGeometry } from '../src/face/mouth';
import { mouthExt } from '../src/face/mouth/ext';

/** Rend chaque cas de `lip-cases.ts` (gros plan bouche, lumière fixe) puis lance la MÊME mesure que sur les références : `python3 scripts/confront-levres.py`. */
const OUT = 'artefacts/mouth-engine-4/confront';
mkdirSync(OUT, { recursive: true });
const W = 720, H = 540;
for (const k of LIP_CASES) {
  const { svg, meta } = cellSvg({ seed: 321, focus: 'mouth', light: { azimuthDeg: 330, elevationDeg: 55 }, patch: { anatomyEngine: 'structured', ...k.patch } } as never, W, H);
  writeFileSync(`${OUT}/${k.id}.png`, rasterPng(svg));
  // Masque EXACT des lèvres (formes finales, en pixels) : la mesure du moteur n'a pas à deviner les lèvres par la couleur de la peau.
  const base = mouthGeometry(meta.params, meta.lm), ext = mouthExt(meta.params, meta.lm, base, meta.nose);
  const sh = ext.lips?.shape ?? { upper: base.upperLip, lower: base.lowerLip }, px = (q: { x: number; y: number }): number[] => meta.px(q.x, q.y);
  const mid = base.closure[(base.closure.length - 1) / 2] as { x: number; y: number };
  writeFileSync(`${OUT}/${k.id}.mask.json`, JSON.stringify({ upper: sh.upper.map(px), lower: sh.lower.map(px), yc: px(mid)[1], gap: base.gapPx * meta.s }));
}
writeFileSync(`${OUT}/cases.json`, JSON.stringify(LIP_CASES.map((k) => ({ id: k.id, cls: k.cls })), null, 1));
console.log(execFileSync('python3', ['scripts/confront-levres.py'], { encoding: 'utf8' }));
