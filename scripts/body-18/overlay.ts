/** Itération 18 : image de profil avec repères tracés, orientation de la tête corrigée ou ancienne. Cercle blanc = porion de la tête 3D, croix jaune = acromion droit, point rouge = creux sternal (avant du corps), point cyan = sacrum (arrière du corps), tirets = pivot.
 * Usage : tsx overlay.ts <arch> <graine> <sortie.png> [lacet=90] [neckForward 0|auto|plumb|nombre] [tête fix|old] [repères 1|0] [viewBox] */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { earAcromionGapH, headForwardShiftX, headYawFor } from '../../src/body/head-back';
import { bodyVolumes } from '../../src/body/volume';
import { toView } from '../../src/body/volume/camera';
import { variedHead } from '../../src/head-turntable/engines/from-face';
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
const [arch = 'adultMale', seed = '11', out = '/tmp/ov.png', yawS = '90', fwdS = '0', headS = 'fix', marks = '1', vb = '40 -10 300 330'] = process.argv.slice(2), yaw = Number(yawS), sd = Number(seed);
const a = bodyHost(sd).a, fwdArg = fwdS === 'auto' || fwdS === 'plumb' ? fwdS : Number(fwdS), hy = headS === 'old' ? yaw : headYawFor(yaw);
const f = backFigure(arch, sd, yaw, vb, 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: true, vol: { torso: { neckLean: 1 } }, neckForward: fwdArg, headYaw: hy });
const lm = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, a, {} as never).landmarks, cam = { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } };
const P = (k: string) => { const v = toView(lm.get(k)!, cam); return { x: T.x + T.scale * v.x, y: T.y + T.scale * v.y }; };
const zPor = (variedHead(sd).spec.engine!.fit as { zPorion: number }).zPorion, acr = P('acromion.R'), sn = P('sternal-notch'), sc = P('sacrum');
// le porion est à +zPor·h du pivot, côté VISAGE de la tête : sens image = −sin(lacet tête) ; la tête a en plus été reculée de `neckForward` (vers z décroissant du corps)
const headFrontX = -Math.sin((hy * Math.PI) / 180), px = T.x + headForwardShiftX(yaw, f.neckForward, a.h, T.scale) + T.scale * a.h * zPor * headFrontX, py = T.y + T.scale * a.chinY - 0.55 * T.scale * a.h;
const mk = `<line x1="${T.x}" y1="-10" x2="${T.x}" y2="${Number(vb.split(' ')[1]) + Number(vb.split(' ')[3])}" stroke="#fff" stroke-dasharray="3 3" stroke-width="0.6"/><circle cx="${px}" cy="${py}" r="2.2" fill="none" stroke="#fff" stroke-width="0.9"/><line x1="${acr.x}" y1="-10" x2="${acr.x}" y2="${Number(vb.split(' ')[1]) + Number(vb.split(' ')[3])}" stroke="#ff0" stroke-dasharray="1.5 2.5" stroke-width="0.5"/><path d="M${acr.x - 4} ${acr.y} H${acr.x + 4} M${acr.x} ${acr.y - 4} V${acr.y + 4}" stroke="#ff0" stroke-width="1.1"/><circle cx="${sn.x}" cy="${sn.y}" r="1.8" fill="#f33"/><circle cx="${sc.x}" cy="${sc.y}" r="1.8" fill="#3cf"/>`;
writeFileSync(out, new Resvg(f.svg.slice(0, f.svg.lastIndexOf('</svg>')) + (marks === '1' ? mk : '') + '</svg>').render().asPng());
const gap = earAcromionGapH(lm.get('acromion.R')!.z, zPor, a.h, f.neckForward);
console.log(JSON.stringify({ arch, seed: sd, yaw, headYaw: hy, neckForward: +f.neckForward.toFixed(3), earAcromionGap_h: +gap.toFixed(3), measuredFromImageMarkers_h: +(((px - acr.x) / (T.scale * a.h)) * (Math.sin((yaw * Math.PI) / 180) >= 0 ? 1 : -1)).toFixed(3) }));
