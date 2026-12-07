/** Itération 22 : surface de clavicule visible de dos (G-buffer, 1400 px de haut), 13 archétypes × hôtes. Usage : tsx bone-matrix.ts '[archétypes]|null' '[hôtes]' [portée clavicule enfants]. Une ligne JSON par cas. */
import { ARCHETYPE_NAMES } from '../../src/body/archetypes';
import { backFigure } from '../lib/figure-back';
import { clavicleExposure } from '../../src/verify/body-22';
const archs: string[] = JSON.parse(process.argv[2] ?? 'null') ?? ARCHETYPE_NAMES, hosts: number[] = JSON.parse(process.argv[3] ?? '[7]'), tip = process.argv[4] ? Number(process.argv[4]) : undefined, adult = process.argv[5] ? Number(process.argv[5]) : undefined;
for (const seed of hosts) for (const arch of archs) {
  const f = backFigure(arch, seed, 180, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1, ...(tip === undefined ? {} : { clavicleTipChild: tip }), ...(adult === undefined ? {} : { clavicleTipAdult: adult }) } } } as never);
  console.log(JSON.stringify({ arch, seed, tip: tip ?? 'défaut', adult: adult ?? 'défaut', ...clavicleExposure(f.set, f.camera, f.skin) }));
}
