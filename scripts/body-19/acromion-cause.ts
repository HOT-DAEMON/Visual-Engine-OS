/** Itération 19 : cause de l'asymétrie des acromions (gauche plus en arrière que le droit). Hypothèse : torsion du contrapposto (`twist` dans `makeTrunk`). */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { bodyHost } from '../lib/body-host';
const H = bodyHost(11);
const rows: unknown[] = [];
for (const arch of Object.keys(ARCHETYPES)) {
  const run = (vol: object) => { const s = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, H.a, vol as never); const L = s.landmarks.get('acromion.L')!, R = s.landmarks.get('acromion.R')!; return { dz: (L.z - R.z) / H.a.h, dy: (L.y - R.y) / H.a.h }; };
  const def = run({}), c0 = run({ contrapposto: { amount: 0, side: 1, twist: 0.2 } }), tw0 = run({ contrapposto: { amount: 0.3, side: 1, twist: 0 } });
  rows.push({ arch, defaut: def.dz.toFixed(4), contrapposto0: c0.dz.toFixed(4), twist0: tw0.dz.toFixed(4) });
}
console.log(JSON.stringify(rows, null, 0));
