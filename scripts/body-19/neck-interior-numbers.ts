/** Itération 19 : intérieur du cou visible (G-buffer). Usage : tsx neck-interior-numbers.ts '[[arch, graine, lacet, neckTopFlat, neckLean, neckForward]…]' — une ligne JSON par cas. */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { neckRaiseFor } from '../../src/body/head-back';
import { bodyVolumes } from '../../src/body/volume';
import { gbufferOf } from '../../src/body/volume/pixel';
import { neckInterior } from '../../src/verify/neck-interior';
import { bodyHost } from '../lib/body-host';
const cases: Array<[string, number, number, number?, number?, number?]> = JSON.parse(process.argv[2] ?? '[]');
for (const [arch, seed, yaw, flat = 0, lean = 1, fwd = 0] of cases) {
  const H = bodyHost(seed), aB = { ...H.a, chinY: H.a.chinY - neckRaiseFor(yaw) * H.a.h }, set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, aB, { torso: { neckLean: lean, neckForward: fwd, neckTopFlat: flat } } as never);
  const m = neckInterior(gbufferOf(set, { skin: H.skin, heightPx: 1400, camera: { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'ni' } as never));
  console.log(JSON.stringify({ arch, seed, yaw, flat, lean, fwd, neckPixels: m.neckPixels, interior: m.interior, maxRows: m.maxRows, ok: m.ok }));
}
