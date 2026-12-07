/** Itération 22 : sonde de la classification de la couche tête (cheveux blancs, hôte 11, 180°). Écrit la couche tête et affiche le décompte des classes (fond, sombre/cheveux, peau). Usage : tsx class-probe.ts <dossier> '<{"arch","seed","yaw","persona","ab":true|false}>'. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
import { BG, bodyHost } from '../lib/body-host';
import { classifyHead, HEAD_SKIN_AB_TOL } from '../../src/body/head-mask';
import { parseHex } from '../../src/core/color';
import { labOf } from '../../src/verify/skin-tint';
const out = process.argv[2] ?? '/tmp/w/cp', j = JSON.parse(process.argv[3] ?? '{"arch":"adultFemale","seed":11,"yaw":180,"persona":{"sex":"female","age":70}}');
mkdirSync(out, { recursive: true });
const f = backFigure(j.arch, j.seed, j.yaw, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1 } }, ...(j.persona ? { persona: j.persona } : {}), ...(j.neg ?? {}) } as never);
const H = bodyHost(j.seed, undefined, j.persona), head = new Resvg(f.compose(false, true)).render(), px = head.pixels as unknown as Uint8Array;
writeFileSync(`${out}/head-layer.png`, head.asPng());
const bg = [1, 3, 5].map((q) => parseInt(BG.slice(q, q + 2), 16)) as [number, number, number], cls = classifyHead({ data: px, width: head.width, height: head.height }, bg, 12, 90, parseHex(H.skin), 25, j.ab ? HEAD_SKIN_AB_TOL : undefined);
const counts = [0, 0, 0]; for (let i = 0; i < cls.length; i++) counts[cls[i]!]!++;
console.log(JSON.stringify({ w: head.width, h: head.height, counts, skin: H.skin, skinLab: labOf(parseHex(H.skin)) }));
// Histogramme des pixels classés PEAU qui sont gris clair (chroma faible) : suspects de cheveux blancs.
let low = 0, tot = 0; const sk = labOf(parseHex(H.skin));
for (let i = 0; i < cls.length; i++) if (cls[i] === 2) { tot++; const l = labOf([px[i * 4]!, px[i * 4 + 1]!, px[i * 4 + 2]!]); if (Math.hypot(l[1], l[2]) < 0.5 * Math.hypot(sk[1], sk[2])) low++; }
console.log(JSON.stringify({ skinPx: tot, lowChromaSkinPx: low }));
