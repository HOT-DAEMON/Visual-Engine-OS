/** Itération 23 : exposition de clavicule de dos pour les 13 archétypes avec clavicleTipFit / clavicleTipMargin. Usage : tsx clavicle-fit.ts '[hôtes]' fit margin. Une ligne JSON par cas. */
import { ARCHETYPE_NAMES } from '../../src/body/archetypes';
import { backFigure } from '../lib/figure-back';
import { clavicleExposure } from '../../src/verify/body-22';
const hosts: number[] = JSON.parse(process.argv[2] ?? '[7]'), fit = Number(process.argv[3] ?? 1), margin = Number(process.argv[4] ?? 0);
const archs: string[] = process.env.ARCHS ? JSON.parse(process.env.ARCHS) : [...ARCHETYPE_NAMES];
for (const seed of hosts) for (const arch of archs) {
  const f = backFigure(arch, seed, 180, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1, clavicleTipFit: fit, clavicleTipMargin: margin } } } as never);
  console.log(JSON.stringify({ arch, seed, fit, margin, ...clavicleExposure(f.set, f.camera, f.skin) }));
}
