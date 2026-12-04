/** Itération 19 : que voit la fenêtre de teinte du corps ? Volumes propriétaires et normale moyenne des pixels de la fenêtre (G-buffer, vue en coordonnées du corps). Usage : tsx window-gbuffer.ts <graine> <lacets JSON> [archétype] */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { neckRaiseFor } from '../../src/body/head-back';
import { bodyVolumes } from '../../src/body/volume';
import { gbufferOf } from '../../src/body/volume/pixel';
import { bodyHost } from '../lib/body-host';
const seed = Number(process.argv[2] ?? '3'), yaws: number[] = JSON.parse(process.argv[3] ?? '[45,90]'), arch = process.argv[4] ?? 'adultMale', H = bodyHost(seed);
for (const yaw of yaws) {
  const aB = { ...H.a, chinY: H.a.chinY - neckRaiseFor(yaw) * H.a.h }, set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, aB, {} as never);
  const g = gbufferOf(set, { skin: H.skin, heightPx: 1400, camera: { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'w', skinAnchor: true } as never);
  const vx0 = -0.04 * H.a.h, vx1 = 0.04 * H.a.h, vy0 = H.a.chinY + 0.02 * H.a.h, vy1 = H.a.chinY + 0.12 * H.a.h, cnt = new Map<string, number>();
  let n = 0, sx = 0, sy = 0, sz = 0;
  for (let py = Math.floor((vy0 - g.y0) * g.ppu); py < Math.ceil((vy1 - g.y0) * g.ppu); py++) for (let px = Math.floor((vx0 - g.x0) * g.ppu); px < Math.ceil((vx1 - g.x0) * g.ppu); px++) {
    const k = py * g.W + px, id = g.id[k]!; if (id < 0) continue; const name = g.ids[id]!; cnt.set(name, (cnt.get(name) ?? 0) + 1); n++; sx += g.nx[k]!; sy += g.ny[k]!; sz += g.nz[k]!;
  }
  const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k}:${((100 * v) / n).toFixed(0)}%`);
  console.log(JSON.stringify({ arch, seed, yaw, pixels: n, meanNormalView: [sx / n, sy / n, sz / n].map((v) => +v.toFixed(2)), volumes: top }));
}
