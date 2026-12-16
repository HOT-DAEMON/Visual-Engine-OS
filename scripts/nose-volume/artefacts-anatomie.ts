import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { visibleDiff } from '../nose-3d/kit';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img, type Shot } from './kit';

/** Preuves visuelles des leviers d'anatomie du nez volumétrique (docs/NOSE-VOLUME-ANATOMY.md) → artefacts/nose-volume-anatomie/. `close` = gros plans + mesures, `heads` = têtes entières. */
interface Lever { readonly id: string; readonly family: string; readonly lo: Record<string, unknown>; readonly hi: Record<string, unknown>; readonly views: readonly [Shot, Shot]; readonly note: string }
const LEVERS: readonly Lever[] = [
  { id: 'alae.thickness', family: 'charnu', lo: { alae: { thickness: 0 } }, hi: { alae: { thickness: 1 } }, views: [{ pitch: 25, lit: false, zoom: 2.4 }, { yaw: 30, zoom: 2.4 }], note: 'rebord narinaire et lobule alaire' },
  { id: 'alae.attachment', family: 'charnu', lo: { alae: { attachment: 0 } }, hi: { alae: { attachment: 1 } }, views: [{ yaw: 45, lit: false, zoom: 2.4 }, { yaw: 45, zoom: 2.4 }], note: 'douceur du raccord aile-joue' },
  { id: 'columella.thickness', family: 'droit', lo: { volume: { columella: { thickness: 0 } } }, hi: { volume: { columella: { thickness: 1 } } }, views: [{ yaw: 90, lit: false, zoom: 2.4 }, { yaw: 60, zoom: 2.4 }], note: 'épaisseur de profil de la colonne' },
  { id: 'depthSkew', family: 'epate', lo: { volume: { depthSkew: -1 } }, hi: { volume: { depthSkew: 1 } }, views: [{ pitch: 55, lit: false, zoom: 3 }, { pitch: 55, light: 'underlight', zoom: 3 }], note: 'profondeur inégale des narines (gauche −1 / droite +1)' },
];
const dir = 'artefacts/nose-volume-anatomie';
mkdirSync(dir, { recursive: true });
const save = (name: string, rows: Img[][]): void => { const s = sheet(rows); writeFileSync(`${dir}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba)); };
const label = (v: Shot): string => `lacet ${v.yaw ?? 0}° tangage ${v.pitch ?? 0}° ${v.lit === false ? 'sans lumière' : (v.light ?? 'trois-quarts droite')}`;
const [mode = 'close', only] = process.argv.slice(2);
if (mode === 'close') {
  const rows: Img[][] = [], md = ['| Levier | Famille | Vue A | % pixels | Vue B | % pixels |', '|---|---|---|---|---|---|'];
  for (const L of LEVERS.filter((l) => !only || l.id === only)) {
    const lo = specOf(volumeCase(L.family, L.lo)), hi = specOf(volumeCase(L.family, L.hi)), row: Img[] = [], pc: string[] = [];
    for (const v of L.views) { const a = noseShot(lo, v, 300, 260), b = noseShot(hi, v, 300, 260); row.push(a, b); pc.push(`${(100 * visibleDiff(a, b)).toFixed(2)}`); }
    rows.push(row); md.push(`| ${L.id} | ${L.family} | ${label(L.views[0])} | ${pc[0]} | ${label(L.views[1])} | ${pc[1]} |`); console.log(md[md.length - 1]);
  }
  save(only ? `gros-plans-${only}` : 'gros-plans', rows); writeFileSync(`${dir}/mesures${only ? `-${only}` : ''}.md`, `${md.join('\n')}\n`);
} else {
  const names = ['face', 'lacet 35°', 'profil 90°', 'tangage 30°'], md = ['| Levier | Famille | ' + names.join(' | ') + ' |', '|---|---|---|---|---|---|'];
  for (const L of LEVERS.filter((l) => !only || l.id === only)) {
    const rows = [L.lo, L.hi].map((n) => { const s = specOf(volumeCase(L.family, n)); return [{}, { yaw: 35 }, { yaw: 90 }, { pitch: 30 }].map((v) => headShot(s, v, 380)); });
    save(`tete-${L.id}`, rows); md.push(`| ${L.id} | ${L.family} | ${rows[0]!.map((a, i) => (100 * visibleDiff(a, rows[1]![i]!)).toFixed(2) + ' %').join(' | ')} |`); console.log(md[md.length - 1]);
  }
  writeFileSync(`${dir}/mesures-tete${only ? `-${only}` : ''}.md`, `Part de pixels différents sur la TÊTE ENTIÈRE (bas contre haut du levier, éclairage trois-quarts droite).\n\n${md.join('\n')}\n`);
}
