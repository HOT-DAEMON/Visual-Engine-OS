/** Itération 19 : normale de couture mesurée par lacet. Usage : tsx seam-normals.ts <graine> <lacets JSON> [archétype] [demi-largeur h] */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { neckRaiseFor } from '../../src/body/head-back';
import { bodyVolumes } from '../../src/body/volume';
import { gbufferOf } from '../../src/body/volume/pixel';
import { seamNormal, seamWindow } from '../../src/body/volume/seam';
import { bodyHost } from '../lib/body-host';
const seed = Number(process.argv[2] ?? '3'), yaws: number[] = JSON.parse(process.argv[3] ?? '[0,45,90]'), arch = process.argv[4] ?? 'adultMale', hw = Number(process.argv[5] ?? '0.06'), H = bodyHost(seed);
for (const yaw of yaws) {
  const aB = { ...H.a, chinY: H.a.chinY - neckRaiseFor(yaw) * H.a.h }, set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, aB, {} as never);
  const g = gbufferOf(set, { skin: H.skin, heightPx: 1400, camera: { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'fb' } as never);
  const n = seamNormal(g, set, seamWindow(H.a.chinY, H.a.h, hw));
  console.log(JSON.stringify({ arch, seed, yaw, halfW: hw, normal: n ? n.map((v) => +v.toFixed(2)) : null }));
}
