import { writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img } from './kit';

/**
 * Planches du diagnostic des défauts de rendu (docs/NOSE-VOLUME-RENDER.md) ; sortie : artefacts/nez-volume-rendu/.
 *  defauts-30deg : tombant et retroussé à 30°, éclairé | non éclairé | de face éclairé (gros plan).
 *  ombre-retrousse : retroussé à 30°, `volume.shadow` 1 | 0 | autre éclairage — la pointe sombre reste sans ombre portée.
 *  trou-devie-200 : le seul trou de la campagne (devie, graine 200, 30° / 25°), éclairé | non éclairé.
 *  tetes-entieres : la même scène en tête entière (lacet 30°).
 */
const dir = 'artefacts/nez-volume-rendu', save = (name: string, rows: Img[][]): void => { const s = sheet(rows); writeFileSync(`${dir}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba)); };
const Z = 3.4, W = 360, H = 300;
const tomb = specOf(volumeCase('tombant')), retr = specOf(volumeCase('retrousse')), dev = specOf(volumeCase('devie', {}, 200));
save('defauts-30deg', [tomb, retr].map((s) => [noseShot(s, { yaw: 30, zoom: Z }, W, H), noseShot(s, { yaw: 30, zoom: Z, lit: false }, W, H), noseShot(s, { zoom: Z }, W, H)]));
save('ombre-retrousse', [[1, 0].map((v) => noseShot(specOf(volumeCase('retrousse', { volume: { shadow: v } })), { yaw: 30, zoom: Z }, W, H)).concat(noseShot(retr, { yaw: 30, zoom: Z, light: 'front-top' }, W, H))]);
save('trou-devie-200', [[noseShot(dev, { yaw: 30, pitch: 25, zoom: Z }, W, H), noseShot(dev, { yaw: 30, pitch: 25, zoom: Z, lit: false }, W, H)]]);
save('tetes-entieres', [[headShot(tomb, { yaw: 30 }, 500), headShot(retr, { yaw: 30 }, 500), headShot(dev, { yaw: 30, pitch: 25 }, 500)]]);
