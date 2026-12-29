/**
 * Preuves de la priorité 2, relations et dessin (docs/NOSE-P2-RELATIONS.md) → `<dossier>/<planche>.png`.
 * Usage : npx tsx scripts/nose-volume/artefacts-p2.ts <planche> [dossier]
 * « avant » : copier ce script et `kit.ts` dans un git worktree antérieur, puis l'exécuter vers un autre dossier.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img, type Shot } from './kit';

const [name = 'pli', DIR = 'artefacts/nez-p2-relations'] = process.argv.slice(2);
const spec = (family: string, nose: Record<string, unknown> = {}) => specOf(volumeCase(family, nose));
/** face, trois-quarts, trois-quarts opposé, presque profil, contre-plongée */
const CLOSE: readonly Shot[] = [{}, { yaw: 35 }, { yaw: -35 }, { yaw: 65 }, { pitch: 32 }];
const HEAD: readonly Shot[] = [{}, { yaw: 30 }, { yaw: 60 }, { yaw: 90 }, { yaw: -30 }, { pitch: 28 }];
const close = (family: string): Img[] => CLOSE.map((v) => noseShot(spec(family), { ...v, res: 1300, zoom: 3 }, 320, 320));
const heads = (family: string): Img[] => HEAD.map((v) => headShot(spec(family), v, 520));
const BOARDS: Record<string, () => Img[][]> = {
  'gros-droit': () => [close('droit')], 'gros-aquilin': () => [close('aquilin')], 'gros-charnu': () => [close('charnu')], 'gros-epate': () => [close('epate')],
  // `alae.thickness` : le plein du pli suit la masse de l'aile (fin · charnu)
  pli: () => [[0, 0.5, 1].map((thickness) => noseShot(spec('charnu', { alae: { thickness } }), { yaw: 35, res: 1500, zoom: 3.6 }, 380, 360))],
  'tete-droit-aquilin': () => ['droit', 'aquilin'].map(heads),
  'tete-charnu-epate': () => ['charnu', 'epate'].map(heads),
};
const board = BOARDS[name];
if (!board) throw new Error(`planche inconnue : ${name} (attendu ${Object.keys(BOARDS).join(', ')})`);
mkdirSync(DIR, { recursive: true });
const s = sheet(board());
writeFileSync(`${DIR}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba));
console.log(`${DIR}/${name}.png`, s.w, s.h);
