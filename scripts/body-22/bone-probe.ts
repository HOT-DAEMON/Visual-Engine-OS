/** Itération 22 : surface d'os visible (premier plan du G-buffer) de dos, par volume. Usage : tsx bone-probe.ts '<[{"arch","seed"}]>' [portée clavicule enfants]. Sert à tester un détecteur d'éclats indépendant de la teinte. */
import { backFigure } from '../lib/figure-back';
import { gbufferOf } from '../../src/body/volume/pixel';
const jobs: Array<{ arch: string; seed: number }> = JSON.parse(process.argv[2] ?? '[]'), tip = process.argv[3] ? Number(process.argv[3]) : undefined;
for (const j of jobs) {
  const f = backFigure(j.arch, j.seed, 180, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1, ...(tip === undefined ? {} : { clavicleTipChild: tip }) } } } as never), g = gbufferOf(f.set, { skin: f.skin, heightPx: 1400, camera: f.camera, uid: 'bp', skinAnchor: true } as never);
  const by = new Map<string, number>(), kinds = new Map<string, number>(); for (let k = 0; k < g.id.length; k++) { const id = g.id[k]!; if (id < 0) continue; const m = g.meta[id], kd = m?.kind ?? '?'; kinds.set(kd, (kinds.get(kd) ?? 0) + 1); if (kd === 'bone') by.set(g.ids[id]!, (by.get(g.ids[id]!) ?? 0) + 1); }
  console.log(JSON.stringify({ ...j, tip: tip ?? 'défaut', kinds: Object.fromEntries(kinds), bones: Object.fromEntries(by) }));
}
