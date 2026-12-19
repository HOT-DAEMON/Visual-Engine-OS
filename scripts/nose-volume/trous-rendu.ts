import { appendFileSync, writeFileSync } from 'node:fs';
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { noseVisibility } from '../../src/head-turntable/nose-volume/verify';
import { specOf, volumeCase } from './kit';

/**
 * CAMPAGNE DES TROUS DU RENDU (docs/NOSE-VOLUME-RENDER.md) : par famille et par graine, îlots non-nez enfermés dans le nez (`noseVisibility().holes`) aux vues données.
 * Rastérisation seule (aucune peinture). Usage : tsx scripts/nose-volume/trous-rendu.ts <début> <fin> <graines,…> [sortie]
 */
const [from = '0', to = '14', seedList = '102,7,31,55,200', out = 'artefacts/nez-volume-rendu/trous-campagne.txt'] = process.argv.slice(2);
const VIEWS: readonly (readonly [number, number])[] = [[0, 0], [30, 0], [45, 0], [30, 25], [0, 40]];
if (from === '0') writeFileSync(out, `Campagne des trous du rendu (îlots non-nez enfermés dans le nez, ≥ 3 px), graines ${seedList}, vues lacet/tangage ${VIEWS.map((v) => v.join('/')).join(' ')}\n`);
for (const family of Object.keys(NOSE_FAMILIES).slice(+from, +to)) {
  let views = 0, holes = 0; const bad: string[] = [];
  for (const seed of seedList.split(',').map(Number)) {
    const s = specOf(volumeCase(family, {}, seed));
    for (const [yaw, pitch] of VIEWS) { const h = noseVisibility(s, yaw, pitch).holes; views++; holes += h; if (h) bad.push(`graine ${seed} ${yaw}/${pitch} : ${h}`); }
  }
  const line = `${family} : ${views} vues, ${holes} trou(s)${bad.length ? ' — ' + bad.join(' ; ') : ''}`;
  appendFileSync(out, `${line}\n`); console.log(line);
}
