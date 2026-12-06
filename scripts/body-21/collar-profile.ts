/** Itération 21 : profil de largeur du col de dos (rangée par rangée) : où est le plus grand saut, de combien, et sur quelle plage de rangées. Usage : tsx collar-profile.ts '[archétypes]' hôte [sortie.png de l'archétype 1]. */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { BG } from '../lib/body-host';
import { backFigure, backPng } from '../lib/figure-back';
const archs: string[] = JSON.parse(process.argv[2] ?? '["child"]'), seed = Number(process.argv[3] ?? '7'), hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
for (const arch of archs) {
  const f = backFigure(arch, seed, 180, '40 -10 300 330', 900, 0.12, {}), r = new Resvg(f.svg).render(), d = r.pixels, W = r.width, ppu = 3, rc = Math.round((f.clipY + 10) * ppu);
  const isFg = (x: number, y: number): boolean => { const i = 4 * (y * W + x); return Math.abs(d[i]! - bg[0]!) + Math.abs(d[i + 1]! - bg[1]!) + Math.abs(d[i + 2]! - bg[2]!) > 30; };
  const wAt = (y: number): number => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (isFg(x, y)) { if (a < 0) a = x; b = x; } return a < 0 ? 0 : b - a + 1; };
  const ys: number[] = [], w: number[] = []; for (let y = rc + 18; y <= Math.min(r.height - 1, rc + 180); y++) { ys.push(y); w.push(wAt(y)); }
  let best = 0, bi = 0; for (let i = 0; i + 1 < w.length; i++) if (w[i + 1]! - w[i]! > best) { best = w[i + 1]! - w[i]!; bi = i; }
  console.log(JSON.stringify({ arch, seed, neckW: w[0], maxJumpPx: best, atRowsBelowCut: ys[bi]! - rc, atUnitsBelowCut: +((ys[bi]! - rc) / ppu).toFixed(1), widthsAround: w.slice(Math.max(0, bi - 4), bi + 6) }));
  if (arch === archs[0] && process.argv[4]) writeFileSync(process.argv[4], backPng(f));
}
