/** Itération 13 : raccord du col de dos sur PLUSIEURS hôtes (graines) et archétypes, plus le négatif réel « cou-crayon » (baseHalf × 0,75 : cou étroit sur tronc large, vraie géométrie). Usage : tsx scripts/body-13/collar-hosts.ts [graines,séparées,par,virgule] [archétypes,...] */
import { Resvg } from '@resvg/resvg-js';
import { BG } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
import { collarMeasure, COLLAR_PINCH_MAX, COLLAR_STEP_MAX } from '../../src/verify/body-12';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const seeds = (process.argv[2] ?? '3,11,42').split(',').map(Number), archs = (process.argv[3] ?? 'baby,child,adultMale,veryMuscular').split(',');
const neg = process.env.PENCIL ? { baseHalfScale: Number(process.env.PENCIL) } : {};
console.log(`seuils : pincement ≤ ${100 * COLLAR_PINCH_MAX} %, marche ≤ ${100 * COLLAR_STEP_MAX} %`, process.env.PENCIL ? `· cou-crayon baseHalf × ${process.env.PENCIL}` : '');
for (const sd of seeds) for (const n of archs) {
  const f = backFigure(n, sd, 180, '40 -10 300 330', 900, 0.12, neg), r = new Resvg(f.svg).render();
  const m = collarMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: 3, originY: -10, clipY: f.clipY, cx: 0 });
  console.log(`graine ${String(sd).padEnd(3)} ${n.padEnd(13)} cou ${String(m.neckW).padEnd(4)}px · pincement ${(100 * m.pinch).toFixed(1).padStart(5)} % ${m.pinch <= COLLAR_PINCH_MAX ? 'ok' : 'ÉCHEC'} · marche ${(100 * m.step).toFixed(1).padStart(5)} % ${m.step <= COLLAR_STEP_MAX ? 'ok' : 'ÉCHEC'}`);
}
