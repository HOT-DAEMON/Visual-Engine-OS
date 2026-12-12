import { mkdirSync, writeFileSync } from 'node:fs';
import { noseCell, type NoseCase } from './kit';
import { board } from '../lib/board';

/**
 * PREUVES VISUELLES DU NEZ 3D PAR RÉGIONS (docs/NOSE-3D-REGIONS.md) → artefacts/nez-3d/. Usage : `npx tsx scripts/nose-3d/artefacts.ts <planche> [partie]`.
 *  familles [A|B] : 14 familles × lacets 0°, 30°, 60°, 90°, éclairées (lumière trois-quarts) — la preuve que les familles se lisent en 3D de face comme de profil ;
 *  avant-apres   : même hôte, construction historique contre régions, 0° / 30° / 60° éclairés ;
 *  balayages     : chaque axe de la grammaire (−1 / 0 / +1) rendu en 3D, 0° et 40° éclairés ;
 *  tetes         : têtes entières (avec cheveux) à 0°, 45°, 90° ;
 *  limites       : les cas extrêmes qui échouent encore (campagne), pour les voir.
 */
const OUT = 'artefacts/nez-3d'; mkdirSync(OUT, { recursive: true });
const [which = 'familles', part] = process.argv.slice(2);
const FAM = ['droit', 'grec', 'aquilin', 'busque', 'retrousse', 'ensellure', 'bouton', 'epate', 'charnu', 'fin', 'tombant', 'bifide', 'devie', 'cabosse'];
const cell = (c: NoseCase, yaw: number, extra: object = {}) => noseCell(c, { yaw, lit: true, w: 210, h: 190, zoom: 1.4, ...extra });

if (which === 'familles') {
  const fams = part === 'B' ? FAM.slice(7) : FAM.slice(0, 7);
  const cells = fams.flatMap((family) => [0, 30, 60, 90].map((yaw) => ({ png: cell({ seed: 102, family }, yaw, { lit: yaw < 45 }), label: `${family} ${yaw}° ${yaw < 45 ? 'éclairé' : 'référence'}` })));   // profil : ombrage de référence (la lumière trois-quarts met ce côté du visage dans l'ombre)
  writeFileSync(`${OUT}/01-familles-rotation-${part ?? 'A'}.png`, board(`Nez 3D : familles ${part === 'B' ? '8-14' : '1-7'} · 0°, 30° éclairé · 60°, 90° référence`, cells, 4, 210, 190));
} else if (which === 'avant-apres') {
  const cells = ['droit', 'charnu', 'bifide', 'devie', 'tombant'].flatMap((family) => [0, 30, 60].flatMap((yaw) => [true, false].map((hist) => ({ png: cell({ seed: 102, family }, yaw, { historic: hist }), label: `${family} ${yaw}° ${hist ? 'AVANT' : 'APRÈS'}` }))));
  writeFileSync(`${OUT}/02-avant-apres.png`, board('Avant / après (même hôte, éclairé)', cells, 6, 210, 190));
} else if (which === 'balayages') {
  const rows: [string, string, Record<string, unknown>[], string[]][] = [
    ['droit', 'tip.size', [{ morph: { tip: { size: -1 } } }, {}, { morph: { tip: { size: 1 } } }], ['−1', '0', '+1']],
    ['charnu', 'tip.point', [{ morph: { tip: { point: -1 } } }, { morph: { tip: { point: 0 } } }, { morph: { tip: { point: 1 } } }], ['−1 carré', '0', '+1 losange']],
    ['charnu', 'tip.cleft', [{ morph: { tip: { cleft: 0 } } }, { morph: { tip: { cleft: 0.5 } } }, { morph: { tip: { cleft: 1 } } }], ['0', '0,5', '1']],
    ['droit', 'alae.spread', [{ morph: { alae: { spread: -1 } } }, {}, { morph: { alae: { spread: 1 } } }], ['−1', '0', '+1']],
    ['droit', 'alae.size', [{ morph: { alae: { size: -1 } } }, {}, { morph: { alae: { size: 1 } } }], ['−1', '0', '+1']],
    ['droit', 'bridge.width', [{ morph: { bridge: { width: -1 } } }, {}, { morph: { bridge: { width: 1 } } }], ['−1', '0', '+1']],
    ['droit', 'tip.deviation', [{ morph: { tip: { deviation: -0.9 } } }, {}, { morph: { tip: { deviation: 0.9 } } }], ['−0,9', '0', '+0,9']],
    ['droit', 'alae.asymmetry', [{ morph: { alae: { asymmetry: -1 } } }, {}, { morph: { alae: { asymmetry: 1 } } }], ['−1', '0', '+1']],
    ['droit', 'nostrils.asymmetry', [{ nostrils: { asymmetry: -1 } }, {}, { nostrils: { asymmetry: 1 } }], ['−1', '0', '+1']],
  ];
  const sel = part === 'B' ? rows.slice(5) : rows.slice(0, 5);
  const cells = sel.flatMap(([family, axis, vals, lab]) => vals.flatMap((nose, i) => [0, 40].map((yaw) => ({ png: cell({ seed: 102, family, nose }, yaw, { zoom: 1.6 }), label: `${axis} ${lab[i]} · ${yaw}°` }))));
  writeFileSync(`${OUT}/03-balayages-${part ?? 'A'}.png`, board(`Axes en 3D (${part === 'B' ? 'arête, déviation, asymétries' : 'pointe, ailes'}) · éclairé`, cells, 6, 210, 190));
} else if (which === 'tetes') {
  const cases: NoseCase[] = [{ seed: 11, variety: 'natural', hair: null }, { seed: 33, variety: 'natural', hair: null }, { seed: 58, variety: 'wide', hair: null }, { seed: 74, variety: 'wide', hair: null }, { seed: 120, variety: 'natural', hair: null }, { seed: 140, variety: 'wide', hair: null }];
  const cells = cases.flatMap((c) => [0, 45, 90].map((yaw) => ({ png: noseCell(c, { yaw, w: 0, h: 420, full: true, lit: true }), label: `graine ${c.seed} (${c.variety}) · ${yaw}°` })));
  writeFileSync(`${OUT}/04-tetes-entieres.png`, board('Têtes entières · 0°, 45°, 90°', cells, 3, 420, 420));
} else if (which === 'limites') {
  const cases: [NoseCase, string][] = [[{ seed: 197, variety: 'extreme' }, 'tip-inside-alae 1,03 + front-width 0,96'], [{ seed: 207, variety: 'extreme' }, 'tip-inside-alae 1,17 + front-width 0,86'], [{ seed: 264, variety: 'wide' }, 'nostril-side inversé'], [{ seed: 112, variety: 'wide' }, 'alae-side inversé (info)']];
  const cells = cases.flatMap(([c, why]) => [0, 40].map((yaw) => ({ png: cell(c, yaw, { zoom: 2 }), label: `${c.seed} ${c.variety} ${yaw}° : ${why}` })));
  writeFileSync(`${OUT}/05-limites-connues.png`, board('Limites connues (campagne)', cells, 4, 210, 190));
}
