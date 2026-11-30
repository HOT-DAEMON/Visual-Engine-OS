/** Preuve de l'origine de la longueur du cou de dos : on raccourcit le cou de l'HÔTE (fraction de chinY → baseY) et on mesure la longueur visible (même mesure que scripts/body-11/neck-len.ts). */
import { Resvg } from '@resvg/resvg-js';
import { BG } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
for (const arch of ['baby', 'child', 'adultMale']) for (const cut of [0, 0.3, 0.6]) {
  const f = backFigure(arch, 11, 180, '40 -10 300 330', 900, 0.12, { neckShorten: cut }), r = new Resvg(f.svg).render(), d = r.pixels, w = r.width, ppu = 3;
  const span = (y: number): [number, number] | null => { let a = -1, b = -1; for (let x = 0; x < w; x++) { const i = 4 * (y * w + x); if (Math.abs(d[i]! - bg[0]!) + Math.abs(d[i + 1]! - bg[1]!) + Math.abs(d[i + 2]! - bg[2]!) > 30) { if (a < 0) a = x; b = x; } } return a < 0 ? null : [a, b]; };
  const rc = Math.round((f.clipY + 10) * ppu); let top = 0; while (!span(top)) top++;
  const ns = span(rc + 6)!, nw = ns[1] - ns[0]; let y = rc + 6; while (y < r.height - 1) { const s = span(y); if (s && s[1] - s[0] > 1.5 * nw) break; y++; }
  console.log(arch.padEnd(10), 'cou de l\'hôte raccourci de', String(Math.round(cut * 100)).padStart(2), '% → cou visible', ((y - rc) / ppu).toFixed(1), 'u · rapport', ((y - rc) / (rc - top)).toFixed(2));
}
