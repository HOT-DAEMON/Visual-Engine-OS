import { CLOSED, mix2, OPEN_SMILE, save, type Cell } from './lib/mouth-boards';

/**
 * Artefacts du moteur de bouche étendu : `npx tsx scripts/artefacts-mouth-ext.ts [planche …]` → `artefacts/mouth-engine/*.png`.
 * Chaque planche est un rendu réel du moteur (jamais retouché). Sans argument, toutes les planches de ce fichier sont rendues.
 */
const L = (lips: Record<string, unknown>, rest: Record<string, unknown> = {}) => mix2(CLOSED, { lips: { mode: 'detailed', ...lips }, ...rest });
const O = (m: Record<string, unknown>, rest: Record<string, unknown> = {}) => mix2(OPEN_SMILE, { lips: { mode: 'detailed' }, oral: { mode: 'anatomical' }, ...m }, rest);
const T = (d: Record<string, unknown>) => O({ dentition: { mode: 'individual', ...d } });
const lv = [0, 0.25, 0.5, 0.75, 1];

const BOARDS: Record<string, () => void> = {
  '01-levres-epaisseurs': () => save('01-levres-epaisseurs', 'Lèvres : épaisseur supérieure (colonnes) × inférieure (lignes), 25 morphologies', lv.flatMap((lo) => lv.map((up) => ({ label: `sup ${up} · inf ${lo}`, patch: L({}, { upperLip: up, lowerLip: lo }) }))) as Cell[], 5, 230, 180),
  '02-levres-anatomie': () => {
    const V: [string, Record<string, unknown>, Record<string, unknown>?][] = [
      ['roulées vers l\'intérieur (roll +1)', { roll: 1 }], ['neutres', {}], ['retroussées (roll −1)', { roll: -1 }],
      ['vermillon bas', { vermilion: { height: 0.1 } }], ['vermillon haut', { vermilion: { height: 1 } }], ['affaissement inférieur', { sag: 1 }],
      ['lèvre fendue médiane', { cleft: { amount: 0.8 } }], ['fente latérale droite', { cleft: { amount: 0.7, offset: 0.7 } }], ['projetées', { projection: 1 }],
      ['reliefs sous-labiaux asymétriques', { sublabial: { bumpLeft: 1, bumpRight: 0.15, center: 0.8 } }], ['sillons denses et profonds', { furrows: { density: 1, depth: 1, length: 0.9 } }], ['bord de vermillon marqué', { vermilion: { border: 1 }, vis: { vermilionBorder: { ink: 1, light: 1, intensity: 0.9 } } }],
    ];
    save('02-levres-anatomie', 'Lèvres : roulement, vermillon, affaissement, fente, reliefs, sillons', V.map(([label, lips]) => ({ label, patch: L(lips, { upperLip: 0.6, lowerLip: 0.7 }) })) as Cell[], 4, 300, 230);
  },
  '03-commissures-et-fente': () => save('03-commissures-et-fente', 'Commissures (relief) et fente labiale indépendante de la largeur', [
    { label: 'commissures simples', patch: L({}) }, { label: 'ombre profonde', patch: L({}, { commissure: { depth: 1 } }) }, { label: 'fossettes + plis', patch: L({}, { commissure: { depth: 0.6, dimple: 1, crease: 1 } }) }, { label: 'pincées', patch: L({}, { commissure: { depth: 0.8, pinch: -1 } }) },
    { label: 'fente pleine largeur (historique)', patch: mix2(OPEN_SMILE, { aperture: { span: 1 } }) }, { label: 'fente 75 % de la largeur', patch: mix2(OPEN_SMILE, { aperture: { span: 0.75 } }) }, { label: 'fente triangulaire', patch: mix2(OPEN_SMILE, { aperture: { span: 0.9, shape: -1 } }) }, { label: 'fente rectangulaire irrégulière', patch: mix2(OPEN_SMILE, { aperture: { span: 0.95, shape: 1, irregularity: 0.8 } }) },
  ] as Cell[], 4, 300, 230),
  '04-dentition-familles': () => {
    const F = ['natural', 'square', 'round', 'triangular', 'shark', 'continuous', 'spaced', 'irregular', 'exaggerated'];
    save('04-dentition-familles', 'Dentition : 9 familles morphologiques (mêmes lèvres, même ouverture)', F.map((f) => ({ label: f, patch: T({ family: f }) })) as Cell[], 3, 380, 250);
  },
  '05-dentition-details': () => save('05-dentition-details', 'Dentition : manquantes, cassées, espacement, diastème, inclinaison, teinte, densité', [
    { label: 'dents manquantes (±2, −4)', patch: T({ missing: [2, -2, -4] }) }, { label: 'dents cassées', patch: T({ broken: [{ slot: 1, amount: 0.9 }, { slot: -2, amount: 0.6 }] }) }, { label: 'espacement large', patch: T({ spacing: 0.9 }) },
    { label: 'diastème médian', patch: T({ medianGap: 1 }) }, { label: 'chevauchement', patch: T({ spacing: -1 }) }, { label: 'très irrégulière', patch: T({ family: 'irregular', irregularity: 1, tilt: 0.8, seed: 7 }) },
    { label: 'jaunies + translucides', patch: T({ tint: { yellowing: 1, translucency: 1 } }) }, { label: '6 dents / arcade', patch: T({ count: 6 }) }, { label: '16 dents / arcade', patch: T({ count: 16 }) },
    { label: 'continues (sans séparation)', patch: T({ family: 'continuous', separation: 0 }) }, { label: 'séparation marquée', patch: T({ separation: 1, outline: 1 }) }, { label: 'canines démesurées', patch: T({ family: 'exaggerated' }) },
  ] as Cell[], 4, 300, 220),
  '06-cavite-langue': () => {
    const t = (o: Record<string, unknown>) => O({ dentition: { mode: 'individual' }, oral: { mode: 'anatomical', tongue: o } });
    save('06-cavite-langue', 'Cavité : langue décomposée (pointe, corps, courbure, torsion), palais', [
      { label: 'langue au repos', patch: t({}) }, { label: 'pointe fine', patch: t({ tip: 1 }) }, { label: 'pointe plate', patch: t({ tip: -1 }) }, { label: 'large et épaisse', patch: t({ bodyWidth: 1, thickness: 1 }) },
      { label: 'pointe relevée', patch: t({ lift: 1 }) }, { label: 'torsion droite', patch: t({ twist: 1 }) }, { label: 'torsion gauche + courbure', patch: t({ twist: -1, curl: 1 }) }, { label: 'sillon et bords marqués', patch: t({ groove: 1, borders: 1, papillae: 1 }) },
    ] as Cell[], 4, 300, 230);
  },
  '07-materiaux': () => {
    const fin = ['natural', 'matte', 'satin', 'gloss', 'veryGloss', 'wet', 'velvet', 'metallic'];
    const col = [['rose pâle', '#e8a0a8'], ['rouge vif', '#c8182e'], ['bordeaux', '#6e1230'], ['corail', '#f0705a'], ['chocolat', '#5a3226'], ['violet', '#6a2e8c'], ['bleu', '#2f5fb0'], ['noir', '#1a1018']];
    const M = (f: Record<string, unknown>, c?: string) => mix2(CLOSED, { finish: f, upperLip: 0.6, lowerLip: 0.7, ...(c ? { color: c } : {}) });
    const lights = [['frontale', { azimuthDeg: 0, elevationDeg: 85 }], ['latérale', { azimuthDeg: 90, elevationDeg: 40 }], ['supérieure', { azimuthDeg: 0, elevationDeg: 25 }], ['inférieure', { azimuthDeg: 180, elevationDeg: 35 }], ['contre-jour', { azimuthDeg: 200, elevationDeg: 12 }]] as const;
    save('07-materiaux', 'Matériaux : 8 finis · 8 pigments (gloss) · 5 éclairages', [
      ...fin.map((f) => ({ label: `fini ${f}`, patch: M({ preset: f }) })),
      ...col.map(([n, c]) => ({ label: `pigment ${n}`, patch: M({ preset: 'gloss' }, c) })),
      ...lights.map(([n, l]) => ({ label: `lumière ${n}`, patch: M({ preset: 'gloss', gradient: { to: '#7a1f4a', amount: 0.6, center: 1 } }), light: l })),
    ] as Cell[], 7, 220, 170);
  },
  '08-representations': () => {
    const R = ['volumetric', 'minimal', 'minimalAsym', 'closureLine', 'partial', 'full', 'illustrative', 'hybrid'];
    const thin = { upperLip: 0.05, lowerLip: 0.1 }, thick = { upperLip: 1, lowerLip: 1 };
    save('08-representations', 'Représentation : 8 modes, lèvres fines (haut) et charnues (bas), même géométrie', [...[thin, thick].flatMap((g) => R.map((r) => ({ label: `${r}${g === thin ? ' · fines' : ' · charnues'}`, patch: mix2(CLOSED, { repr: { mode: r, seed: 4 }, ...g }) })))] as Cell[], 4, 300, 200);
  },
};
const want = process.argv.slice(2);
for (const [k, f] of Object.entries(BOARDS)) if (!want.length || want.some((w) => k.startsWith(w))) f();
