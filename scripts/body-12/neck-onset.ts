/** Longueur de cou de dos par DÉBUT d'élargissement (largeur ≥ 1 + seuil de la largeur du cou), indépendante de la largeur d'épaule, pour les 13 archétypes et plusieurs seuils. */
import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPES } from '../../src/body';
import { BG } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), TH = [0.05, 0.1, 0.25, 0.5];
console.log('archétype      ' + TH.map((t) => `seuil +${100 * t}%`.padEnd(14)).join(''));
for (const n of Object.keys(ARCHETYPES)) {
  const f = backFigure(n, 11, 180, '40 -10 300 330', 900, 0.12), r = new Resvg(f.svg).render(), d = r.pixels, w = r.width, ppu = 3;
  const span = (y: number): number => { let a = -1, b = -1; for (let x = 0; x < w; x++) { const i = 4 * (y * w + x); if (Math.abs(d[i]! - bg[0]!) + Math.abs(d[i + 1]! - bg[1]!) + Math.abs(d[i + 2]! - bg[2]!) > 30) { if (a < 0) a = x; b = x; } } return a < 0 ? 0 : b - a; };
  const rc = Math.round((f.clipY + 10) * ppu); let top = 0; while (!span(top)) top++;
  const nw = span(rc + 6), headH = rc - top;
  console.log(n.padEnd(14) + TH.map((t) => { let y = rc + 6; while (y < r.height - 1 && span(y) < (1 + t) * nw) y++; return `${((y - rc) / ppu).toFixed(1)}u (${((y - rc) / headH).toFixed(2)})`.padEnd(14); }).join(''));
}
