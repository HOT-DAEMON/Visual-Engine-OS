/** Itération 23 : figures de dos avec la tête entière, avant (clavicleFit: false) / après (défaut), à 135°, 180°, 225°. Usage : tsx board-shots.ts archétype hôte dossier. Écrit <arch>-<hôte>-<lacet>-avant|apres.png (900 px de large). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
const arch = process.argv[2] ?? 'thin', seed = Number(process.argv[3] ?? '7'), out = process.argv[4] ?? 'artefacts/body-23/brut';
mkdirSync(out, { recursive: true });
for (const yaw of [135, 180, 225]) for (const [nom, fit] of [['avant', false], ['apres', true]] as const) {
  const f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', bodyOutline: 1.2, clavicleFit: fit, vol: { torso: { neckLean: 1 } } } as never);
  writeFileSync(`${out}/${arch}-${seed}-${yaw}-${nom}.png`, new Resvg(f.svg).render().asPng());
}
console.log(JSON.stringify({ arch, seed, fait: true }));
