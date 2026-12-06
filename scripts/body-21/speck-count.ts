/** Itération 21 : fragments isolés à la jonction épaule / cou de dos. Usage : tsx speck-count.ts '[archétypes]' '[hôtes]' [portée du bout de clavicule des enfants, défaut 0,15]. Une ligne JSON par cas. */
import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPE_NAMES } from '../../src/body/archetypes';
import { BG } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
import { shoulderSpecks } from '../../src/verify/body-21';
const archs: string[] = JSON.parse(process.argv[2] ?? 'null') ?? ARCHETYPE_NAMES, hosts: number[] = JSON.parse(process.argv[3] ?? '[7]'), tip = process.argv[4] ? Number(process.argv[4]) : undefined, hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
for (const seed of hosts) for (const arch of archs) {
  const f = backFigure(arch, seed, 180, '40 -10 300 330', 900, 0.12, { bodyOutline: 1.2, skinAnchor: 'seam' as const, neckForward: 'auto' as const, vol: { torso: { neckLean: 1, ...(tip === undefined ? {} : { clavicleTipChild: tip }) } } }), r = new Resvg(f.svg).render(), m = shoulderSpecks({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: 3, originY: -10, clipY: f.clipY, cx: 0 });
  console.log(JSON.stringify({ arch, seed, tip: tip ?? 'défaut', count: m.count, areas: m.areas, at: m.at }));
}
