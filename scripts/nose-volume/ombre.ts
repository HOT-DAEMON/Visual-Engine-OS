import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { viewFacts } from '../../src/head-turntable/nose-volume/verify-views';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img } from './kit';

/**
 * Preuves du CŒUR D'OMBRE et de la vérification des vues (docs/NOSE-VOLUME-SHADOW.md, NOSE-VOLUME-VIEWS.md).
 *   tsx scripts/nose-volume/ombre.ts tete <dossier>                    tête entière, avant (core 0) / après
 *   tsx scripts/nose-volume/ombre.ts gros-plans <dossier> <famille>    gros plans face, 30°, profil, dessous : avant / après + pixels changés
 *   tsx scripts/nose-volume/ombre.ts leviers <dossier>                 core 0, 0,3, 0,6, 1 : face et profil + pixels changés
 *   tsx scripts/nose-volume/ombre.ts familles <dossier> <1|2>          14 familles, 4 vues (core par défaut)
 *   tsx scripts/nose-volume/ombre.ts mesures <core> [familles…]        faits de vue par famille (calibrage des règles)
 */
const [mode = 'tete', dir = 'artefacts/nez-volume-ombre', arg] = process.argv.slice(2);
const withCore = (family: string, core: number) => specOf(volumeCase(family, { volume: { material: { core } } }));
const save = (name: string, rows: Img[][]): void => { mkdirSync(dir, { recursive: true }); const s = sheet(rows); writeFileSync(`${dir}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba)); console.log(name, s.w, s.h); };
/** Part des pixels dont un canal change de plus de 8 niveaux (et de plus de 40), par cellule de même taille. */
const changed = (a: Img, b: Img): string => { let n8 = 0, n40 = 0; for (let k = 0; k < a.w * a.h; k++) { const d = Math.max(Math.abs(a.rgba[4 * k]! - b.rgba[4 * k]!), Math.abs(a.rgba[4 * k + 1]! - b.rgba[4 * k + 1]!), Math.abs(a.rgba[4 * k + 2]! - b.rgba[4 * k + 2]!)); if (d > 8) n8++; if (d > 40) n40++; } return `${(100 * n8 / (a.w * a.h)).toFixed(1)} % (>40 : ${(100 * n40 / (a.w * a.h)).toFixed(1)} %)`; };
const VIEWS = [{ yaw: 0 }, { yaw: 30 }, { yaw: 90 }, { pitch: 40 }] as const;

if (mode === 'tete') {
  const v = [{ yaw: 0 }, { yaw: 35 }, { yaw: 90 }];
  save('tete-avant-apres', ['droit', 'charnu', 'fin', 'bifide'].map((f) => [0, 0.6].flatMap((core) => v.map((s) => headShot(withCore(f, core), s, 420)))));
} else if (mode === 'gros-plans') {
  const f = arg ?? 'droit', before = VIEWS.map((v) => noseShot(withCore(f, 0), { ...v, zoom: 4 }, 330, 330)), after = VIEWS.map((v) => noseShot(withCore(f, 0.6), { ...v, zoom: 4 }, 330, 330));
  save(`gros-plans-${f}`, [before, after]);
  console.log(`${f} pixels changés (face, 30°, profil, dessous) : ${after.map((im, i) => changed(before[i]!, im)).join(' | ')}`);
} else if (mode === 'leviers') {
  const ks = [0, 0.3, 0.6, 1], rows = ks.map((k) => [{ yaw: 0 }, { yaw: 90 }].map((v) => noseShot(withCore('droit', k), { ...v, zoom: 4 }, 330, 330)));
  save('levier-core', [rows.map((r) => r[0]!), rows.map((r) => r[1]!)]);
  ks.slice(1).forEach((k, i) => console.log(`core ${k} contre 0 : face ${changed(rows[0]![0]!, rows[i + 1]![0]!)} | profil ${changed(rows[0]![1]!, rows[i + 1]![1]!)}`));
} else if (mode === 'familles') {
  const fams = Object.keys(NOSE_FAMILIES), part = arg === '2' ? fams.slice(7) : fams.slice(0, 7);
  save(`familles-${arg ?? '1'}`, part.map((f) => { const s = withCore(f, 0.6); return VIEWS.map((v) => noseShot(s, { ...v, zoom: 3 }, 300, 300)); }));
} else if (mode === 'mesures') {
  const core = Number(dir), names = process.argv.slice(4);
  for (const family of names.length ? names : Object.keys(NOSE_FAMILIES)) {
    const s = withCore(family, core), row = [0, 30, 60, 90].map((yaw) => { const f = viewFacts(s, yaw, 0); return `${yaw}°: aire ${f.area} arêtes ${f.edge.toFixed(2)} ombre ${f.shadow} tons ${f.shadowTones} dom ${f.shadowDominant.toFixed(2)} plis ${f.creases} lus ${f.creaseRead.toFixed(2)}`; });
    console.log(`core ${core} ${family.padEnd(9)} ${row.join(' | ')}`);
  }
} else throw new Error(`mode inconnu : ${mode}`);
