/** Itération 17 : image de profil (90°) avec repères tracés : porion de la tête 3D (cercle blanc) et acromion droit du corps (croix jaune), et la ligne du pivot (x = 190). Usage : tsx overlay-markers.ts <arch> <graine> <sortie.png> [lacet=90] [neckForward 0|auto|nombre] [repères 1|0] */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { toView } from '../../src/body/volume/camera';
import { variedHead } from '../../src/head-turntable/engines/from-face';
import { bodyHost } from '../lib/body-host';
import { headForwardShiftX } from '../../src/body/head-back';
import { T, backFigure } from '../lib/figure-back';
const [arch = 'adultMale', seed = '11', out = '/tmp/ov.png', yawS = '90', fwdS = '0', marks = '1'] = process.argv.slice(2), yaw = Number(yawS), sd = Number(seed);
const a = bodyHost(sd).a, f = backFigure(arch, sd, yaw, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: true, vol: { torso: { neckLean: 1 } }, neckForward: fwdS === 'auto' ? 'auto' : Number(fwdS) });
const acr = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, a, {} as never).landmarks.get('acromion.R')!, v = toView(acr, { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } });
const zPor = (variedHead(sd).spec.engine!.fit as { zPorion: number }).zPorion;
const X = (sx: number): number => sx, ax = T.x + T.scale * v.x, ay = T.y + T.scale * v.y, px = T.x + headForwardShiftX(yaw, f.neckForward, a.h, T.scale) - T.scale * a.h * zPor * Math.sin((yaw * Math.PI) / 180), py = T.y + T.scale * a.chinY - 0.55 * T.scale * a.h;
const mk = `<line x1="${T.x}" y1="-10" x2="${T.x}" y2="320" stroke="#fff" stroke-dasharray="3 3" stroke-width="0.6"/><circle cx="${X(px)}" cy="${py}" r="2.2" fill="none" stroke="#fff" stroke-width="0.9"/><path d="M${ax - 4} ${ay} H${ax + 4} M${ax} ${ay - 4} V${ay + 4}" stroke="#ff0" stroke-width="1.1"/>`;
writeFileSync(out, new Resvg(f.svg.slice(0, f.svg.lastIndexOf('</svg>')) + (marks === '1' ? mk : '') + '</svg>').render().asPng());
console.log(JSON.stringify({ arch, seed: sd, yaw, neckForward: +f.neckForward.toFixed(3), pivotX: T.x, acromionImgX: +ax.toFixed(1), porionImgX: +px.toFixed(1), dxAcromionMinusPorion_h: +((ax - px) / (T.scale * a.h)).toFixed(3) }));
