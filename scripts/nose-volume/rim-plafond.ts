import { appendFileSync, writeFileSync } from 'node:fs';
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { encodePngRgba } from '../../src/core/png';
import { noseVolume } from '../../src/head-turntable/nose-volume/mesh';
import { noseVolumeAnatomy, noseVolumeGeometry, noseVolumeStyle } from '../../src/head-turntable/nose-volume/verify';
import { cachedRenderer } from '../../src/head-turntable/verify';
import { visibleDiff } from '../nose-3d/kit';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img, type Shot } from './kit';

/**
 * PLAFOND DE LA REMONTÉE DU REBORD ALAIRE (docs/NOSE-VOLUME-RIM-CAP.md). Trois sorties :
 *   tsx scripts/nose-volume/rim-plafond.ts planche <réglage> <famille,famille,…> <sortie.png>   par ligne une famille ; colonnes : de face éclairé, 30° éclairé, de dessous sans lumière
 *   tsx scripts/nose-volume/rim-plafond.ts tete <réglage> <famille,…> <sortie.png>              têtes entières (de face, 35°), un réglage de `volume.alarRim` par ligne si <réglage> est une liste « -1,0,1 »
 *   tsx scripts/nose-volume/rim-plafond.ts regles <de> <à> <sortie.txt> [style] [familles,…]   règles de géométrie et d'anatomie (+ de style avec `style` ; liste de familles facultative qui remplace <de> <à>) et montée mesurée des narines, 14 familles × −1, 0, +1
 *   tsx scripts/nose-volume/rim-plafond.ts effet <de> <à> <sortie.txt>                           effet du levier en gros plan : part de pixels changés entre −1 et +1 (tangage 25°, cadre du nez, comme `asymetrie.ts`)
 * Les planches « avant » se rendent sur une copie du dépôt à la révision précédente (git worktree), les « après » ici : même script, même graine (102).
 */
const [mode = 'planche', arg1 = '1', arg2 = 'bifide', out = '/tmp/rim.png'] = process.argv.slice(2);
const save = (rows: Img[][]): void => { const s = sheet(rows); writeFileSync(out, encodePngRgba(s.w, s.h, s.rgba)); console.log(out, s.w, s.h); };

if (mode === 'planche') {
  const views: Shot[] = [{ pitch: 0, zoom: 3.2 }, { yaw: 30, zoom: 3.2 }, { pitch: 55, lit: false, zoom: 3 }];
  save(arg2.split(',').map((f) => { const s = specOf(volumeCase(f, { volume: { alarRim: +arg1 } })); return views.map((v) => noseShot(s, v, 300, 260)); }));
} else if (mode === 'tete') {
  save(arg1.split(',').flatMap((v) => arg2.split(',').map((f) => { const s = specOf(volumeCase(f, { volume: { alarRim: +v } })); return [headShot(s, {}, 420), headShot(s, { yaw: 35 }, 420)]; })));
} else if (mode === 'effet') {
  const [from = 0, to = 14] = [+arg1, +arg2];
  if (from === 0) writeFileSync(out, 'Effet de volume.alarRim en gros plan : part de pixels changés entre −1 et +1 (tangage 25°, 300 × 260, graine 102).\n');
  for (const family of Object.keys(NOSE_FAMILIES).slice(from, to)) {
    const shot = (v: number): Img => noseShot(specOf(volumeCase(family, { volume: { alarRim: v } })), { pitch: 25 }, 300, 260), line = `${family.padEnd(10)} ${(100 * visibleDiff(shot(-1), shot(1))).toFixed(2)} %`;
    appendFileSync(out, `${line}\n`); console.log(line);
  }
} else {
  const [from = 0, to = 14] = [+arg1, +arg2];
  if (from === 0) writeFileSync(out, 'Règles de géométrie et d\'anatomie du nez volumétrique et montée des narines à volume.alarRim −1 / 0 / +1 (graine 102). « montée » = (hauteur de la narine à 0 − hauteur à ±1) ÷ demi-hauteur de l\'aile, côté réglé ; « échecs » = règles bloquantes ou souples en échec.\n');
  for (const family of (process.argv[7] ? process.argv[7]!.split(',') : Object.keys(NOSE_FAMILIES).slice(from, to))) {
    const cells = ([-1, 0, 1] as const).map((v) => {
      const s = specOf(volumeCase(family, { volume: { alarRim: v } })), F = noseVolume(s).field, base = noseVolume(specOf(volumeCase(family))).field;
      const side = v < 0 ? 0 : 1, rise = v === 0 ? 0 : (base.nostrils[side]!.c.y - F.nostrils[side]!.c.y) / F.anchors.wings[side]!.ey;
      const fails = [...noseVolumeGeometry(s), ...noseVolumeAnatomy(s), ...(process.argv[6] === 'style' ? noseVolumeStyle(s, cachedRenderer(s)) : [])].filter((c) => !c.ok).map((c) => c.id);
      return `${v >= 0 ? '+' : ''}${v} : montée ${rise.toFixed(2)} échecs ${fails.length ? fails.join(',') : 'aucun'}`;
    });
    const line = `${family.padEnd(10)} ${cells.join('  |  ')}`; appendFileSync(out, `${line}\n`); console.log(line);
  }
}
