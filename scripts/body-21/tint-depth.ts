/** Itération 21 : décomposition du contrôle de teinte à 90° (hôte 3 : 3,29 à 4,35 contre 3). Pour chaque bande de profondeur sous le menton (en h) : ΔE76, ΔL* (ombrage) et Δab (teinte + saturation) entre la fenêtre de joue et la peau du corps. Usage : tsx tint-depth.ts '[hôtes]' [archétype] [lacet]. */
import { Resvg } from '@resvg/resvg-js';
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { skinPick } from '../lib/skin-pick';
import { profileWindows, skinTintMeasureMasked } from '../../src/verify/skin-tint';
const hosts: number[] = JSON.parse(process.argv[2] ?? '[3]'), arch = process.argv[3] ?? 'adultMale', yaw = Number(process.argv[4] ?? '90'), VB = '40 -10 300 330';
for (const seed of hosts) {
  const f = backFigure(arch, seed, yaw, VB, 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1 } } }), r = new Resvg(f.svg).render(), img = { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, a = bodyHost(seed).a, hPx = a.h * T.scale * 3;
  const w = profileWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), hPx, Math.max(yaw, 20), 1), pick = skinPick(f, VB, 900), chin = Math.round((T.y + T.scale * a.chinY + 10) * 3), cr = w.body.x1 - w.body.x0;
  for (const [d0, d1, wide] of [[0.02, 0.12, 0], [0.06, 0.2, 0.6], [0.12, 0.22, 0], [0.2, 0.3, 0], [0.3, 0.4, 0]] as Array<[number, number, number]>) {
    const body = { x0: w.body.x0 - Math.round(cr * wide), x1: w.body.x1 + Math.round(cr * wide), y0: chin + Math.round(d0 * hPx), y1: chin + Math.round(d1 * hPx) }, m = skinTintMeasureMasked({ img, face: w.face, body, bodyPick: pick });
    console.log(JSON.stringify({ seed, arch, yaw, band: `${d0}-${d1}`, wide, n: m.n, dE: +m.dE.toFixed(2), dL: +m.dL.toFixed(2), dAB: +m.dAB.toFixed(2) }));
  }
}
