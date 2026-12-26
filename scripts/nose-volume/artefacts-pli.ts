/**
 * Preuves du pli alaire (docs/NOSE-TRANSITIONS.md) → `artefacts/nez-pli-alaire/<planche>-<étiquette>.png`.
 * Usage : npx tsx scripts/nose-volume/artefacts-pli.ts <argile|tete|eclaire> <avant|apres>
 * « avant » : remettre d'abord les fichiers de `nose-volume/` du commit 20d61a92, puis les restaurer.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { clayShot } from './argile';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img } from './kit';

const [kind = 'argile', tag = 'apres'] = process.argv.slice(2);
const DIR = 'artefacts/nez-pli-alaire';
const spec = (family: string) => specOf(volumeCase(family));
const BOARDS: Record<string, () => Img[][]> = {
  // lignes : droit, charnu, epate, fin · colonnes : profil, trois-quarts, face, dessous
  argile: () => ['droit', 'charnu', 'epate', 'fin'].map((f) => [[90, 0], [35, 0], [0, 0], [0, 50]].map(([y, p]) => clayShot(spec(f), y!, p!, 320, 1.15))),
  // tête entière éclairée · lignes : droit, epate · colonnes : face, 35°, 90°, contre-plongée
  tete: () => ['droit', 'epate'].map((f) => [{}, { yaw: 35 }, { yaw: 90 }, { pitch: 25 }].map((v) => headShot(spec(f), v, 620))),
  // nez éclairé en gros plan · lignes : droit, charnu, epate, fin · colonnes : face, 35°, 90°
  eclaire: () => ['droit', 'charnu', 'epate', 'fin'].map((f) => [0, 35, 90].map((yaw) => noseShot(spec(f), { yaw }, 300, 280))),
};
const board = BOARDS[kind];
if (!board) throw new Error(`planche inconnue : ${kind} (attendu ${Object.keys(BOARDS).join(', ')})`);
mkdirSync(DIR, { recursive: true });
const s = sheet(board());
writeFileSync(`${DIR}/${kind}-${tag}.png`, encodePngRgba(s.w, s.h, s.rgba));
console.log(`${DIR}/${kind}-${tag}.png`, s.w, s.h);
