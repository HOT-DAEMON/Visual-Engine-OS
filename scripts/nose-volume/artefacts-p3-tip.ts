import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { NOSE_FAMILY_NAMES } from '../../src/face/nose/grammar';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img } from './kit';

/**
 * Preuves de la signature de pointe (`docs/NOSE-P3-TIP-READ.md`). N'utilise que l'API antérieure : le même fichier tourne sur l'ancienne version (« avant »).
 * `faces` : les 14 familles recadrées ; `tetes` : la tête entière de face (rangée du haut) puis de trois quarts (rangée du bas).
 * Usage : `npx tsx scripts/nose-volume/artefacts-p3-tip.ts <faces|tetes> <sortie.png> [graine]`.
 */
const HEADS = ['droit', 'fin', 'charnu', 'epate', 'tombant', 'retrousse', 'bifide'] as const;
const [mode = 'faces', out = 'artefacts/nez-p3/06-pointe-faces-apres.png', seed = '102'] = process.argv.slice(2);
const spec = (f: string) => specOf(volumeCase(f, {}, +seed));
let rows: Img[][];
if (mode === 'tetes') rows = [0, 35].map((yaw) => HEADS.map((f) => headShot(spec(f), { yaw }, 520)));
else {
  const cells = NOSE_FAMILY_NAMES.map((f) => noseShot(spec(f), { res: 900, zoom: 2.4 }, 260, 260));
  rows = [cells.slice(0, 7), cells.slice(7)];
}
mkdirSync(out.slice(0, out.lastIndexOf('/')), { recursive: true });
const s = sheet(rows);
writeFileSync(out, encodePngRgba(s.w, s.h, s.rgba));
console.log(out, s.w, s.h);
