import { mkdirSync, writeFileSync } from 'node:fs';
import { renderShot } from './lib-render-verify';

/**
 * Artefacts propres à la passe 52 : la coiffure TÊTE TOURNÉE (mêmes graines, lacets de −75° à +75°) et les favoris d'un visage qui en porte (`--favoris <nom>` pour un avant / après).
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass52.ts [dossier] [--favoris nom].
 */
export const YAWS = [-75, -30, -15, 0, 15, 30, 75] as const;
export const TURN_SEEDS = [1, 2, 5] as const;
const dir = process.argv[2] ?? 'artefacts/hair-pass52'; mkdirSync(dir, { recursive: true });
const side = process.argv.indexOf('--favoris');
if (side >= 0) writeFileSync(`${dir}/favoris-${process.argv[side + 1] ?? 'apres'}.png`, renderShot('sweep', 2, true, { faceSeed: 900, width: 1400 }).png);
else for (const seed of TURN_SEEDS) for (const yawDeg of YAWS) writeFileSync(`${dir}/lacet-graine-${seed}-${yawDeg}.png`, renderShot('sweep', seed, false, { yawDeg, width: 860, color: '#c4411c' }).png);
console.log('ok', dir);
