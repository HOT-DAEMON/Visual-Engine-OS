import { writeFileSync } from 'node:fs';
import { caseSpec } from '../nose-3d/kit';
import { encodePngRgba } from '../../src/core/png';
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img } from './kit';

/** Planches de preuve du nez volumétrique. Usage : tsx scripts/nose-volume/planches.ts <avant-apres|familles-1|familles-2|rotations> [sortie] */
const [which = 'avant-apres', dir = 'artefacts/nose-volume'] = process.argv.slice(2);
const save = (name: string, rows: Img[][]): void => { const s = sheet(rows); writeFileSync(`${dir}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba)); console.log(name, s.w, s.h); };

if (which === 'avant-apres') {
  // Tête entière : par ligne une famille ; 3 vues AVANT (nez par régions) puis les 3 mêmes APRÈS (volume).
  const views = [{ yaw: 0 }, { yaw: 35 }, { yaw: 90 }];
  save('tete-avant-apres', ['droit', 'aquilin', 'bouton', 'charnu'].map((family) => {
    const before = caseSpec({ seed: 102, family }).spec, after = specOf(volumeCase(family));
    return [before, after].flatMap((s) => views.map((v) => headShot(s, v, 420)));
  }));
} else if (which.startsWith('familles-')) {   // en deux passes : une seule dépasse cinq minutes
  // Les familles : tête entière de face et de trois quarts, puis le nez vu de dessous (éclairé et sans lumière).
  const fams = Object.keys(NOSE_FAMILIES);
  const part = which.endsWith('1') ? fams.slice(0, 7) : fams.slice(7);
  save(which, part.map((family) => {
    const s = specOf(volumeCase(family)), front = headShot(s, {}, 420);
    return [front, headShot(s, { yaw: 35 }, 420), noseShot(s, { pitch: 40, zoom: 3 }, front.w, front.h), noseShot(s, { pitch: 40, lit: false, zoom: 3 }, front.w, front.h)];
  }));
} else {
  // Campagne visible : tête entière, lacet −90 … +90 sous trois tangages ; puis roulis.
  const s = specOf(volumeCase('droit'));
  save('rotations', [-30, 0, 35].map((pitch) => [-90, -60, -30, 0, 30, 60, 90].map((yaw) => headShot(s, { yaw, pitch }, 360))));
  save('roulis', [specOf(volumeCase('droit')), specOf(volumeCase('charnu'))].map((h) => [-25, -12, 0, 12, 25].map((roll) => headShot(h, { yaw: 30, roll }, 360))));
}
