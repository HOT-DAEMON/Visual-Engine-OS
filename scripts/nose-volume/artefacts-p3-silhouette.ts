import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { composeNose } from '../../src/face/nose/grammar';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img } from './kit';

/** Preuves de `docs/NOSE-P3-SILHOUETTE.md`. Arguments : `apres` (défaut) ou `avant` (à lancer sur la version à comparer),
 * puis `tetes` ou `nez` (défaut : les deux ; chaque planche prend deux à cinq minutes). */
const label = process.argv[2] ?? 'apres', only = process.argv[3], OUT = 'artefacts/nez-p3-silhouette';
const graft = specOf({ seed: 102, nose: { volume: {}, ...composeNose(102, { family: 'droit', asymmetry: 'none', graft: { dorsum: 'busque', tip: 'charnu', base: 'fin' } }).nose } });
const specs = [specOf(volumeCase('busque')), specOf(volumeCase('busque', {}, 31)), graft, specOf(volumeCase('retrousse'))];
const save = (name: string, rows: Img[][]): void => { const s = sheet(rows); writeFileSync(`${OUT}/${name}-${label}.png`, encodePngRgba(s.w, s.h, s.rgba)); };
mkdirSync(OUT, { recursive: true });
// lignes : busqué 102, busqué 31, greffe busquée, retroussé ; colonnes : face, trois quarts, profil
if (only !== 'nez') save('tetes', specs.map((s) => [0, 35, 90].map((yaw) => headShot(s, { yaw }, 620))));
if (only !== 'tetes') save('nez', specs.map((s) => [0, 35, 90].map((yaw) => noseShot(s, { yaw, zoom: 3 }, 300, 420))));
