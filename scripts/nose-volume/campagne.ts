import { appendFileSync } from 'node:fs';
import { noseVisibility } from '../../src/head-turntable/nose-volume/verify';
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { specOf, volumeCase } from './kit';

/**
 * CAMPAGNE DE ROTATIONS du nez volumétrique : lacet −90…+90 (pas 15°) × tangage {−30, 0, 25, 40} + roulis ±20.
 * Mesures par famille : miettes (îlots détachés), saut de surface entre deux lacets voisins, vues de dessous où une narine manque.
 * Usage : tsx scripts/nose-volume/campagne.ts <début> <fin> [sortie.md]
 */
const [from = '0', to = '14', out = 'artefacts/nose-volume/campagne.md'] = process.argv.slice(2);
const YAWS = Array.from({ length: 13 }, (_, i) => -90 + 15 * i), PITCHES = [-30, 0, 25, 40], ROLLS = [[0, -20], [0, 20], [45, -20], [45, 20], [-45, -20], [-45, 20]] as const;

for (const family of Object.keys(NOSE_FAMILIES).slice(+from, +to)) {
  const s = specOf(volumeCase(family));
  let views = 0, crumbs = 0, worstCrumbView = '-', jump = 1, jumpAt = '-', missing = 0, under = 0, empty = 0;
  for (const pitch of PITCHES) {
    let prev = 0;
    for (const yaw of YAWS) {
      const r = noseVisibility(s, yaw, pitch); views++;
      if (r.crumbs > crumbs) { crumbs = r.crumbs; worstCrumbView = `${yaw}/${pitch}`; }
      if (r.nose === 0) empty++;
      if (prev > 0 && r.nose > 0) { const q = Math.max(r.nose / prev, prev / r.nose); if (q > jump) { jump = q; jumpAt = `${yaw - 15}→${yaw}/${pitch}`; } }
      prev = r.nose;
      if (pitch >= 25 && Math.abs(yaw) <= 30) { under++; if (r.left === 0 || r.right === 0) missing++; }
    }
  }
  for (const [yaw, roll] of ROLLS) { const r = noseVisibility(s, yaw, 0, roll); views++; if (r.crumbs > crumbs) { crumbs = r.crumbs; worstCrumbView = `${yaw}/0/${roll}`; } if (r.nose === 0) empty++; }
  const line = `| ${family} | ${views} | ${empty} | ${crumbs} (${worstCrumbView}) | ×${jump.toFixed(2)} (${jumpAt}) | ${missing}/${under} |`;
  appendFileSync(out, `${line}\n`); console.log(line);
}
