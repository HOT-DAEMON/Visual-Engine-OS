/** Itération 13 : calibrage du raccord du col de dos NORMALISÉ PAR LA HAUTEUR DE TÊTE (host-invariant), plusieurs hôtes × archétypes. Usage : tsx collar-calib13.ts <racine> <graines> <archétypes> [baseHalfScale]. Sortie : une ligne JSON par cas. */
import { Resvg } from '@resvg/resvg-js';
const [root = process.cwd(), seedsS = '3,5,7,11,42', archS = 'baby,child,adultMale,veryMuscular', pencil] = process.argv.slice(2);
const { BG, bodyHost } = await import(`${root}/scripts/lib/body-host.ts`), { backFigure } = await import(`${root}/scripts/lib/figure-back.ts`);
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
for (const sd of seedsS.split(',').map(Number)) for (const n of archS.split(',')) {
  const H = bodyHost(sd), f = backFigure(n, sd, 180, '40 -10 300 330', 900, 0.12, pencil ? { baseHalfScale: Number(pencil) } : {}), r = new Resvg(f.svg).render(), d = r.pixels, W = r.width, hpx = H.a.h * 0.27 * 3;
  const fg = (x: number, y: number): boolean => { const i = 4 * (y * W + x); return Math.abs(d[i]! - bg[0]!) + Math.abs(d[i + 1]! - bg[1]!) + Math.abs(d[i + 2]! - bg[2]!) > 30; };
  const w = (y: number): number => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (fg(x, y)) { if (a < 0) a = x; b = x; } return a < 0 ? 0 : b - a + 1; };
  const rc = Math.round((f.clipY + 10) * 3), y0 = rc + 18, y1 = Math.min(r.height - 1, rc + 180), ws: number[] = []; for (let y = y0; y <= y1; y++) ws.push(w(y));
  let mx = 0, pinch = 0, step = 0; for (let i = 0; i < ws.length; i++) { mx = Math.max(mx, ws[i]!); pinch = Math.max(pinch, mx - ws[i]!); if (i + 1 < ws.length) step = Math.max(step, ws[i + 1]! - ws[i]!); }
  console.log(JSON.stringify({ seed: sd, arch: n, hpx: Math.round(hpx), neckW: ws[0], neckH: +(ws[0]! / hpx).toFixed(3), pinchH: +(pinch / hpx).toFixed(4), stepH: +(step / hpx).toFixed(4), pinchN: +(pinch / ws[0]!).toFixed(3), stepN: +(step / ws[0]!).toFixed(3), ws }));
}
