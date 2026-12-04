/** Itération 19 : « marche » à l'arrière de la base du cou. Contour ARRIÈRE (côté opposé au visage) du corps seul de profil, de 0,10 à 0,95 h sous le menton : plus forte variation par rangée (px), plus longue suite de rangées dont le bord bouge d'au moins 2 px (contour presque horizontal), et rangée de sa fin (h sous le menton). Usage : tsx back-step-probe.ts <graine> '[archétypes]' [options backFigure JSON] */
import { Resvg } from '@resvg/resvg-js';
import { bodyHost, BG } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
const seed = Number(process.argv[2] ?? '11'), archs: string[] = JSON.parse(process.argv[3] ?? '["baby","child","adultMale"]'), opt = JSON.parse(process.argv[4] ?? '{}'), H = bodyHost(seed), hPx = H.a.h * T.scale * 3, hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
for (const arch of archs) {
  const f = backFigure(arch, seed, 90, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: 'seam', neckTopFlat: 1, neckForward: 'auto', vol: { torso: { neckLean: 1 } }, ...opt } as never), r = new Resvg(f.compose(true, false)).render(), p = r.pixels as unknown as Uint8Array, W = r.width;
  const chinRow = Math.round((T.y + T.scale * f.anchor.chinY + 10) * 3), edge = (y: number): number => { for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(p[i]! - bg[0]!) + Math.abs(p[i + 1]! - bg[1]!) + Math.abs(p[i + 2]! - bg[2]!) >= 12) return x; } return -1; };
  const y0 = Math.round(chinRow + 0.1 * hPx), y1 = Math.min(r.height - 2, Math.round(chinRow + 0.95 * hPx)); let maxD = 0, run = 0, best = 0, bestEnd = 0, prev = edge(y0);
  for (let y = y0 + 1; y <= y1; y++) { const e = edge(y), d = Math.abs(e - prev); prev = e; if (d > maxD) maxD = d; if (d >= 2) { run++; if (run > best) { best = run; bestEnd = y; } } else run = 0; }
  // angle de virage : direction du contour sur 0,05 h au-dessus du point et sur 0,05 h au-dessous (vecteurs (Δx, Δy)), plus grand angle entre les deux sur la plage
  const w = Math.round(0.05 * hPx); let turn = 0, turnAt = 0;
  for (let y = y0 + w; y <= y1 - w; y++) { const a = edge(y) - edge(y - w), b = edge(y + w) - edge(y), ang = Math.abs((Math.atan2(b, w) - Math.atan2(a, w)) * 180 / Math.PI); if (ang > turn) { turn = ang; turnAt = y; } }
  console.log(JSON.stringify({ arch, seed, turnMaxDeg: +turn.toFixed(1), turnAtH: +((turnAt - chinRow) / hPx).toFixed(2), maxStepPx: maxD, longestRunRows: best, runEndsAtH: +((bestEnd - chinRow) / hPx).toFixed(2), runRowsH: +(best / hPx).toFixed(3) }));
}
