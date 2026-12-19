import { appendFileSync, writeFileSync } from 'node:fs';
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { maskDiff, noseMask, specOf, volumeCase } from './kit';

/**
 * CONTOUR DU NEZ par levier (docs/NOSE-VOLUME-RENDER.md) : écart du MASQUE DU NEZ (pas du fond blanc de la tête entière) entre le réglage 0 et ±1, par famille et par vue.
 * Usage : tsx scripts/nose-volume/contour-nez.ts <alarRim|asymetrie> <début> <fin> [sortie]
 */
const [lever = 'alarRim', from = '0', to = '14', out = `artefacts/nez-volume-rendu/contour-${lever}.txt`] = process.argv.slice(2);
const noseOf = (v: number): Record<string, unknown> => (lever === 'alarRim' ? { volume: { alarRim: v } } : { morph: { alae: { asymmetry: v } } });
const VIEWS: readonly (readonly [number, number])[] = [[0, 0], [30, 0], [0, 40]];
if (from === '0') writeFileSync(out, `Écart du masque du nez, levier ${lever} : réglage ±1 contre 0, graine 102. Cellules : surface changée ÷ réunion | contour changé ÷ contour. Vues lacet/tangage : ${VIEWS.map((v) => v.join('/')).join('  ')}\n`);
const pct = (x: number): string => (100 * x).toFixed(1);
for (const family of Object.keys(NOSE_FAMILIES).slice(+from, +to)) {
  const base = VIEWS.map(([y, p]) => noseMask(specOf(volumeCase(family, noseOf(0))), y, p));
  const cells = ([-1, 1] as const).map((v) => { const s = specOf(volumeCase(family, noseOf(v))); return VIEWS.map(([y, p], i) => { const d = maskDiff(base[i]!, noseMask(s, y, p)); return `${pct(d.area)}|${pct(d.contour)}`; }).join('  '); });
  const line = `${family.padEnd(10)} -1 : ${cells[0]}   +1 : ${cells[1]}`;
  appendFileSync(out, `${line}\n`); console.log(line);
}
