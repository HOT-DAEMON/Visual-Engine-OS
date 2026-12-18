import { writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { noseShot, sheet, specOf, volumeCase, type Img, type Shot } from './kit';

/**
 * Planche de DIAGNOSTIC du rebord alaire (docs/NOSE-VOLUME-RIM-DIAG.md) : par ligne, un réglage de `volume.alarRim` ; par colonne, de face (éclairé), à 30° (éclairé) et de dessous (non éclairé).
 * Usage : tsx scripts/nose-volume/rim-vues.ts <famille> <réglage,réglage,…> <nom-de-planche>
 */
const [family = 'bifide', list = '0,1', name = 'planche'] = process.argv.slice(2);
const views: Shot[] = [{ pitch: 0, zoom: 3.2 }, { yaw: 30, zoom: 3.2 }, { pitch: 55, lit: false, zoom: 3 }];
const rows: Img[][] = list.split(',').map(Number).map((v) => { const s = specOf(volumeCase(family, { volume: { alarRim: v } })); return views.map((vw) => noseShot(s, vw, 300, 260)); });
const s = sheet(rows);
writeFileSync(`artefacts/nez-volume-rim-diagnostic/${name}.png`, encodePngRgba(s.w, s.h, s.rgba));
