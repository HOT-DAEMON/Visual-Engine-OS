import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
const yaw = Number(process.argv[2]), f = backFigure('adultMale', 3, yaw, '60 20 200 200', 900, 'auto', { skinAnchor: 'seam', vol: { torso: { neckLean: 1 } } });
const px = (svg: string) => { const r = new Resvg(svg).render(); return { w: r.width, p: r.pixels as unknown as Uint8Array }; };
const L = { both: px(f.compose(true, true)), body: px(f.compose(true, false)), head: px(f.compose(false, true)) };
const pts: Array<[number, number]> = yaw === 180 ? [[580, 318], [580, 325], [580, 332], [580, 340], [580, 350]] : [[570, 282], [570, 290], [570, 296], [570, 302], [570, 312]];
for (const [x, y] of pts) { const i = (y * L.both.w + x) * 4; console.log(JSON.stringify({ x, y, both: [...L.both.p.slice(i, i + 4)], body: [...L.body.p.slice(i, i + 4)], head: [...L.head.p.slice(i, i + 4)] })); }
console.log('clipY px', (f.clipY - 20) * 4.5);
