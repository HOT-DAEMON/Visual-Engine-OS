/** Itération 21 : effet du bout de clavicule enfant (0,38 ancien / 0,15 nouveau) sur la vue de FACE : pixels différents et recadrage 4×. Usage : tsx front-child-diff.ts archétype hôte dossier. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { renderVolumesPixel } from '../../src/body/volume/pixel';
import { bodyHost } from '../lib/body-host';
const arch = process.argv[2] ?? 'child', seed = Number(process.argv[3] ?? '11'), out = process.argv[4] ?? '/tmp/w/fd', H = bodyHost(seed);
mkdirSync(out, { recursive: true });
const px = (tip: number): { w: number; h: number; rgba: Uint8ClampedArray } => { const set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, H.a, { torso: { clavicleTipChild: tip } } as never), r = renderVolumesPixel(set, { skin: H.skin, heightPx: 1200 } as never); return r.pixels as never; };
const a = px(0.38), b = px(0.15); let diff = 0; for (let i = 0; i < a.rgba.length; i += 4) if (a.rgba[i] !== b.rgba[i] || a.rgba[i + 1] !== b.rgba[i + 1] || a.rgba[i + 2] !== b.rgba[i + 2] || a.rgba[i + 3] !== b.rgba[i + 3]) diff++;
writeFileSync(`${out}/front-${arch}-${seed}-old.rgba`, a.rgba); writeFileSync(`${out}/front-${arch}-${seed}-new.rgba`, b.rgba);
console.log(JSON.stringify({ arch, seed, w: a.w, h: a.h, diffPixels: diff, total: a.rgba.length / 4 }));
