/** Itération 23 : exposition de clavicule par défaut de backFigure (sans option) et avec le négatif `clavicleFit: false`, à plusieurs lacets. Usage : tsx auto-fit.ts '[archétypes]' hôte '[lacets]'. Une ligne JSON par cas. */
import { backFigure } from '../lib/figure-back';
import { clavicleExposure } from '../../src/verify/body-22';
const archs: string[] = JSON.parse(process.argv[2] ?? '["thin"]'), seed = Number(process.argv[3] ?? 7), yaws: number[] = JSON.parse(process.argv[4] ?? '[180]');
for (const yaw of yaws) for (const arch of archs) for (const fit of process.env.ONLYFIT ? [true] : [true, false]) {
  const f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', clavicleFit: fit, vol: { torso: { neckLean: 1, ...(process.env.SINK ? { clavicleSink: Number(process.env.SINK) } : {}) } } } as never);
  console.log(JSON.stringify({ arch, seed, yaw, clavicleFit: fit, ...clavicleExposure(f.set, f.camera, f.skin) }));
}
