import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { lightFacts } from '../../src/head-turntable/nose-volume/verify-lights';
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { changedShare, headShot, noseShot, sheet, specOf, volumeCase } from './kit';
import { LIGHT_PAIR } from '../../src/head-turntable/nose-volume/verify-lights';

/**
 * Mesures de la COMPARAISON DE DEUX ÉCLAIRAGES (docs/NOSE-VOLUME-LIGHTS.md) : l'anatomie (plis) tient sous les deux éclairages, la lumière (ombre) bouge.
 *   tsx scripts/nose-volume/lumieres.ts mesures <crease> [familles…]
 *   tsx scripts/nose-volume/lumieres.ts tete <dossier> [familles…]    tête entière à 35° : droite / gauche × crease 0 / 0,6
 *   tsx scripts/nose-volume/lumieres.ts gros-plans <dossier> <famille>   éclairage droite / gauche × crease 0 / 0,6 : face, 30°, profil
 */
const [mode = 'mesures', crease = '0.6', ...names] = process.argv.slice(2);
const withCrease = (family: string, k: number) => specOf(volumeCase(family, { volume: { material: { crease: k } } }));
if (mode === 'mesures') {
  for (const family of names.length ? names : Object.keys(NOSE_FAMILIES)) {
    const s = specOf(volumeCase(family, { volume: { material: { crease: Number(crease) } } })), f = lightFacts(s);
    console.log(`crease ${crease} ${family.padEnd(9)} plis ${f.creases} lus(droite) ${f.readA.toFixed(2)} lus(gauche) ${f.readB.toFixed(2)} lus-dans-la-lumière ${f.readLit.toFixed(2)} ombre-déplacée ${f.moved.toFixed(2)}`);
  }
} else if (mode === 'gros-plans') {
  // lignes : éclairage de droite sans / avec `crease`, éclairage de gauche sans / avec ; colonnes : face, 30°, profil. `crease` = dossier, `names[0]` = famille.
  const dir = crease, family = names[0] ?? 'droit', K = [0, 0.6], views = [{ yaw: 0 }, { yaw: 30 }, { yaw: 90 }];
  const rows = LIGHT_PAIR.flatMap((light) => K.map((k) => views.map((v) => noseShot(withCrease(family, k), { ...v, light, zoom: 4 }, 330, 330))));
  mkdirSync(dir, { recursive: true }); const sh = sheet(rows); writeFileSync(`${dir}/gros-plans-${family}.png`, encodePngRgba(sh.w, sh.h, sh.rgba));
  LIGHT_PAIR.forEach((light, i) => console.log(`${family} ${light} crease 0,6 contre 0 (face, 30°, profil) : ${views.map((_, j) => changedShare(rows[2 * i]![j]!, rows[2 * i + 1]![j]!)).join(' | ')}`));
} else if (mode === 'tete') {
  // tête entière (420 px, 35°) : par famille, éclairage de droite puis de gauche, sans / avec `crease`. `crease` = dossier.
  const dir = crease, fams = names.length ? names : ['droit', 'charnu', 'fin'], v = { yaw: 35 };
  const rows = fams.map((f) => LIGHT_PAIR.flatMap((light) => [0, 0.6].map((k) => headShot(withCrease(f, k), { ...v, light }, 420))));
  mkdirSync(dir, { recursive: true }); const sh = sheet(rows); writeFileSync(`${dir}/tete-entiere.png`, encodePngRgba(sh.w, sh.h, sh.rgba));
  fams.forEach((f, i) => console.log(`${f} tête entière, pixels changés par crease 0,6 : droite ${changedShare(rows[i]![0]!, rows[i]![1]!)} | gauche ${changedShare(rows[i]![2]!, rows[i]![3]!)}`));
} else throw new Error(`mode inconnu : ${mode}`);
