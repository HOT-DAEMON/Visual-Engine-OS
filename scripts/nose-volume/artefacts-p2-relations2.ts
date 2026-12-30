/**
 * PREUVES VISUELLES des relations dessinées (`docs/NOSE-P2-RELATIONS-2.md`).
 *   npx tsx scripts/nose-volume/artefacts-p2-relations2.ts <planche> <dossier> [suffixe]
 * La même commande, lancée sur la version précédente avec le suffixe `avant`, donne l'état de comparaison.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePngRgba } from '../../src/core/png';
import { caseSpec } from '../nose-3d/kit';
import { settingNose } from './settings';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img, type Shot } from './kit';

const RES = 1000, W = 300, H = 320;
const nose = (family: string, views: readonly Shot[], alarBlend?: number): Img[] => {
  const spec = specOf(volumeCase(family, alarBlend === undefined ? {} : { tip: { alarBlend } }));
  return views.map((v) => noseShot(spec, { ...v, res: RES, zoom: 3 }, W, H));
};
const UNDER: Shot[] = [{ pitch: 32 }, { yaw: 30, pitch: 28 }, {}];
const PLY: Shot[] = [{}, { yaw: 30 }, { yaw: -30 }];
const HEAD: Shot[] = [{}, { yaw: 35 }, { yaw: -35 }, { yaw: 90 }, { pitch: 32 }];

const BOARDS: Record<string, () => Img[][]> = {
  // lignes : droit, charnu, épaté — colonnes : contre-plongée, trois quarts en contre-plongée, face
  columelle: () => ['droit', 'charnu', 'epate'].map((f) => nose(f, UNDER)),
  // lignes : `tip.alarBlend` 0, 0,5, 1 — colonnes : face, +30°, −30°
  'pli-epate': () => [0, 0.5, 1].map((b) => nose('epate', PLY, b)),
  // grand nez de la campagne extrême (graine 19, aquilin) : lignes `tip.alarBlend` 0, 0,5, 1
  'pli-grand': () => [0, 0.5, 1].map((alarBlend) => {
    const base = settingNose('base', 19) as { tip?: object }, spec = caseSpec({ seed: 19, family: 'aquilin', variety: 'extreme', nose: { ...base, tip: { ...base.tip, alarBlend } } as never }).spec;
    return PLY.map((v) => noseShot(spec, { ...v, res: 900, zoom: 2.2 }, W, H));
  }),
  // lignes : droit, charnu — colonnes : face, +35°, −35°, profil, contre-plongée
  tete: () => ['droit', 'charnu'].map((f) => { const spec = specOf(volumeCase(f)); return HEAD.map((v) => headShot(spec, v, 520)); }),
};

const [board, dir, suffix] = process.argv.slice(2);
const make = BOARDS[board ?? ''];
if (!make || !dir) throw new Error(`usage : <${Object.keys(BOARDS).join('|')}> <dossier> [suffixe]`);
mkdirSync(dir, { recursive: true });
const s = sheet(make()), out = join(dir, `${board}${suffix ? `-${suffix}` : ''}.png`);
writeFileSync(out, encodePngRgba(s.w, s.h, s.rgba));
console.log(out, s.w, s.h);
