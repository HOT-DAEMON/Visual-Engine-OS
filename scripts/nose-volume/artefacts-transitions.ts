/**
 * Preuves des raccords et du dessin du nez volumétrique (docs/NOSE-TRANSITIONS-2.md) → `<dossier>/<planche>.png`.
 * Usage : npx tsx scripts/nose-volume/artefacts-transitions.ts <planche> [dossier]
 * « avant » : exécuter ce même script dans une copie du dépôt antérieure à ces raccords (git worktree), vers un autre dossier.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { clayShot } from './argile';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img } from './kit';

const [name = 'forme', DIR = 'artefacts/nez-transitions-2'] = process.argv.slice(2);
const spec = (family: string) => specOf(volumeCase(family));
/** face, trois-quarts, profil, contre-plongée, trois-quarts opposé */
const VIEWS = [{}, { yaw: 35 }, { yaw: 90 }, { pitch: 35 }, { yaw: -30 }] as const;
const close = (family: string): Img[] => VIEWS.map((v) => noseShot(spec(family), { ...v, zoom: 2.4 }, 320, 320));
const BOARDS: Record<string, () => Img[][]> = {
  // gros plans éclairés · une ligne par famille · colonnes : VIEWS
  'gros-droit-aquilin': () => ['droit', 'aquilin'].map(close),
  'gros-charnu-epate': () => ['charnu', 'epate'].map(close),
  // forme seule (argile) · lignes : droit, charnu · colonnes : face basse, dessous, profil, trois-quarts
  forme: () => ['droit', 'charnu'].map((f) => ([[0, 8], [0, 42], [90, 0], [55, 22]] as const).map(([y, p]) => clayShot(spec(f), y, p, 360, 1.3))),
  // différenciation de face · dix familles
  face: () => [['droit', 'aquilin', 'busque', 'ensellure', 'retrousse'], ['cabosse', 'devie', 'charnu', 'epate', 'fin']].map((row) => row.map((f) => noseShot(spec(f), { zoom: 2.4 }, 280, 340))),
  // tête entière · colonnes : face, 30°, 60°, 90°, −30°, contre-plongée
  'tete-droit-aquilin': () => ['droit', 'aquilin'].map((f) => [{}, { yaw: 30 }, { yaw: 60 }, { yaw: 90 }, { yaw: -30 }, { pitch: 25 }].map((v) => headShot(spec(f), v, 520))),
  'tete-charnu-epate': () => ['charnu', 'epate'].map((f) => [{}, { yaw: 30 }, { yaw: 60 }, { yaw: 90 }, { yaw: -30 }, { pitch: 25 }].map((v) => headShot(spec(f), v, 520))),
};
const board = BOARDS[name];
if (!board) throw new Error(`planche inconnue : ${name} (attendu ${Object.keys(BOARDS).join(', ')})`);
mkdirSync(DIR, { recursive: true });
const s = sheet(board());
writeFileSync(`${DIR}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba));
console.log(`${DIR}/${name}.png`, s.w, s.h);
