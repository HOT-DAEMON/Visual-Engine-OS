import { merge2, save2, type Cell2 } from './lib/mouth-boards-2';
import { mouthExtDraw } from '../src/face/mouth/ext';
import { proofOverlay } from './lib/mouth-proof-overlay';

/**
 * Artefacts 3 (2e passe du moteur de bouche) : `npx tsx scripts/artefacts-mouth-ext-3.ts [light ...]`
 */
const want = process.argv.slice(2);
const on = (k: string): boolean => !want.length || want.includes(k);

if (on('light')) {
  // Six éclairages réels de la scène. Le contre-jour est SIMULÉ (`backlit`) : la scène impose une élévation ≥ 10°.
  const LIGHTS: [string, { azimuthDeg: number; elevationDeg: number }, Record<string, unknown>][] = [
    ['frontal', { azimuthDeg: 0, elevationDeg: 85 }, {}],
    ['latéral (droite)', { azimuthDeg: 90, elevationDeg: 40 }, {}],
    ['du haut', { azimuthDeg: 0, elevationDeg: 28 }, {}],
    ['du bas', { azimuthDeg: 180, elevationDeg: 28 }, {}],
    ['contre-jour simulé', { azimuthDeg: 50, elevationDeg: 10 }, { cavityLight: { backlit: 0.9, translucency: 0.8 } }],
    ['dramatique', { azimuthDeg: 300, elevationDeg: 15 }, { cavityLight: { response: 1, occlusion: 0.9, depth: 0.9, ambient: 0.1 } }],
  ];
  const cells: Cell2[] = LIGHTS.map(([label, light, mouth]) => ({ label, light, patch: merge2({ mouth }) }));
  save2('14-lumiere-cavite', 'Lumière de la cavité : 6 éclairages (occlusion, profondeur, ombre sur le menton, liseré)', cells.map((c) => ({ ...c, patch: merge2({ mouth: { open: 1 } }, c.patch as Record<string, unknown>) })), 3, 460, 340);
}

const CLOSED2 = { mouth: { open: 0, aperture: { span: 1 }, cavityLight: { mode: 'off' }, lips: { mode: 'detailed' }, dentition: { mode: 'bands' }, oral: { mode: 'legacy' } }, deform: { expression: { smile: 0 } } };
const closed = (mouth: Record<string, unknown>): Record<string, unknown> => merge2({ mouth }, CLOSED2);
const LIGHT_SIDE = { azimuthDeg: 330, elevationDeg: 50 };

if (on('lips')) {
  const T = (v: number): Cell2 => ({ label: `tension ${v > 0 ? '+' : ''}${v}`, light: LIGHT_SIDE, patch: closed({ lips: { tension: v, furrows: { density: 0.7, depth: 0.55 }, sublabial: { bumpLeft: 0.6, bumpRight: 0.6 } }, commissure: { depth: 0.3 } }) });
  const cells: Cell2[] = [T(-1), T(-0.5), T(0), T(0.5), T(1)];
  cells.push({ label: 'lèvre inf. : centre plein', light: LIGHT_SIDE, patch: closed({ lips: { lower: { center: 1, lateralLeft: 0.2, lateralRight: 0.2 } } }) });
  cells.push({ label: 'lèvre inf. : latérales pleines', light: LIGHT_SIDE, patch: closed({ lips: { lower: { center: 0.15, lateralLeft: 1, lateralRight: 1 } } }) });
  cells.push({ label: 'lèvre inf. : asymétrie locale +1', light: LIGHT_SIDE, patch: closed({ lips: { lower: { asym: 1, lateralLeft: 0.9, lateralRight: 0.1 } } }) });
  cells.push({ label: 'transition 0 (absente)', light: LIGHT_SIDE, patch: closed({ lips: { transition: 0 } }) });
  cells.push({ label: 'transition 1 (corners fondus)', light: LIGHT_SIDE, patch: closed({ lips: { transition: 1 } }) });
  cells.push({ label: 'sillons : convergents', light: LIGHT_SIDE, patch: closed({ lips: { furrows: { density: 0.8, depth: 0.7, length: 0.8, orientation: -1, width: 0.6 } } }) });
  cells.push({ label: 'sillons : divergents larges', light: LIGHT_SIDE, patch: closed({ lips: { furrows: { density: 0.8, depth: 0.7, length: 0.8, orientation: 1, width: 1 } } }) });
  save2('15-levres-tension-regions-sillons', 'Lèvres : tension, lèvre inférieure par régions, transition vers les commissures, sillons (largeur, orientation)', cells, 4, 300, 230);
}

if (on('aperture')) {
  const O = (label: string, a: Record<string, unknown>, extra: Record<string, unknown> = {}): Cell2 => ({ label, light: LIGHT_SIDE, patch: merge2({ mouth: { open: 0.6, cavityLight: { mode: 'on' }, aperture: { span: 1, ...a }, ...extra } }) });
  const cells: Cell2[] = [
    O('fente neutre', {}), O('ouverture locale : gauche bombée', { local: { at: -0.6, amount: 1, width: 0.35 } }), O('ouverture locale : droite bombée', { local: { at: 0.6, amount: 1, width: 0.35 } }), O('ouverture locale : centre pincé', { local: { at: 0, amount: -1, width: 0.4 } }),
    O('span 0,6 + local droite', { span: 0.6, local: { at: 0.4, amount: 0.8, width: 0.3 } }), O('forme triangulaire + local', { shape: -0.8, local: { at: -0.3, amount: 0.7, width: 0.3 } }), O('rectangulaire', { shape: 1 }), O('irrégulière', { irregularity: 0.9, seed: 7 }),
  ];
  const closedLine: Cell2[] = [0, 0.5, 1].map((w) => ({ label: `bouche fermée : épaisseur du trait ${w}`, light: LIGHT_SIDE, patch: closed({ aperture: { lineWeight: w } }) }));
  closedLine.push({ label: 'trait invisible (vis.ink 0)', light: LIGHT_SIDE, patch: closed({ aperture: { vis: { ink: 0 } } }) });
  save2('16-fente-locale-et-trait', 'Fente : ouverture locale, épaisseur apparente de la ligne de fermeture, visibilité propre', [...cells, ...closedLine], 4, 300, 230);
}

if (on('surface')) {
  const F = (label: string, surface: Record<string, unknown>, finish: Record<string, unknown> = {}): Cell2 => ({ label, light: LIGHT_SIDE, patch: closed({ finish: { preset: 'natural', surface, ...finish } }) });
  const cells: Cell2[] = [F('lisse (référence)', {}), F('grain 0,5', { grain: 0.5 }), F('grain 1', { grain: 1 }), F('microrelief 1', { micro: 1 }),
    F('sèche 0,6 uniforme', { dryness: 0.6 }), F('sèche 1 : centre', { dryness: 1, dryZone: 1 }), F('sèche 1 : bords', { dryness: 1, dryZone: -1 }), F('humide + brillante (wet)', {}, { preset: 'wet' }),
    F('mate + granuleuse', { grain: 0.8 }, { preset: 'matte' }), F('velours + microrelief', { micro: 0.8 }, { preset: 'velvet' }), F('sèche + brillance forcée', { dryness: 0.8 }, { preset: 'veryGloss' }), F('tout : grain+sec+micro', { grain: 0.7, dryness: 0.7, micro: 0.7, dryZone: 0.5 })];
  save2('17-surface-microrelief-secheresse', 'Surface : grain, sécheresse (zones), microrelief ; la couleur de base ne change jamais', cells, 4, 300, 230);
}

if (on('palette')) {
  const names = ['rosePale', 'rose', 'nude', 'peach', 'coral', 'red', 'cherry', 'berry', 'wine', 'plum', 'mauve', 'brown', 'caramel', 'orange', 'blue', 'violet', 'green', 'teal', 'black', 'white', 'gold', 'neonPink'];
  const cells: Cell2[] = names.map((n) => ({ label: n, light: LIGHT_SIDE, patch: closed({ finish: { palette: n, preset: n === 'gold' ? 'metallic' : 'satin' } }) }));
  save2('18-palette-nommee', 'Palette nommée : 13 rouges naturels (rose pâle → caramel) et 9 couleurs fantaisistes', cells, 6, 200, 160);
}

if (on('tongue')) {
  const base = { open: 0.95, tongue: 0.9, gums: 0.7 };
  const Tg = (label: string, tongue: Record<string, unknown>, mouth: Record<string, unknown> = {}): Cell2 => ({ label, light: { azimuthDeg: 20, elevationDeg: 50 }, patch: merge2({ mouth: { ...base, ...mouth, oral: { mode: 'anatomical', tongue } } }) });
  const cells: Cell2[] = [Tg('repos (plancher)', {}), Tg('contre les dents', { position: 'teeth' }), Tg('contre le palais', { position: 'palate' }), Tg('contre les dents + torsion', { position: 'teeth', twist: 0.8 }),
    Tg('sortie 0,25', { out: 0.25 }), Tg('sortie 0,5', { out: 0.5 }), Tg('sortie 0,8', { out: 0.8 }), Tg('sortie 1 + torsion', { out: 1, twist: 0.7, curl: 0.5 }),
    Tg('sortie 0,6, fine et pointue', { out: 0.6, tip: 1, bodyWidth: 0.1 }), Tg('sortie 0,6, large', { out: 0.6, bodyWidth: 1, thickness: 1 }), Tg('sortie, bouche presque fermée', { out: 0.7 }, { open: 0.12 }), Tg('sortie, éclairage du haut', { out: 0.7 }, {})];
  cells[11] = { ...cells[11]!, light: { azimuthDeg: 0, elevationDeg: 25 } };
  save2('19-langue-positions-et-sortie', 'Langue : positions de repos calculées (contact dents/palais) et langue sortie au-delà des lèvres', cells, 4, 300, 260);
}

if (on('vis')) {
  const V = (label: string, finish: Record<string, unknown>): Cell2 => ({ label, light: LIGHT_SIDE, patch: closed({ finish: { preset: 'gloss', upperColor: '#7a1f3a', lowerColor: '#c2406a', liner: { color: '#3a0f1e', width: 0.5, opacity: 0.8 }, gradient: { to: '#ff9ab0', amount: 0.7 }, ...finish } }) });
  const cells: Cell2[] = [V('référence', {}), V('contour sup. invisible', { vis: { upperContour: { ink: 0, light: 0 } } }), V('contour inf. invisible', { vis: { lowerContour: { ink: 0, light: 0 } } }), V('brillance absente (vis.gloss geo 0)', { vis: { gloss: { geo: 0 } } }),
    V('brillance très marquée', { vis: { gloss: { intensity: 1 } } }), V('pigmentation absente', { vis: { pigment: { geo: 0 } } }), V('pigmentation à 40 %', { vis: { pigment: { light: 0.4 } } }), V('tout discret', { vis: { upperContour: { intensity: 0.1 }, lowerContour: { intensity: 0.1 }, gloss: { intensity: 0.1 }, pigment: { light: 0.5 } } })];
  save2('20-visibilites-propres', 'Visibilités propres : contours sup./inf., brillance, pigmentation', cells, 4, 300, 230);
}

if (on('heads')) {
  const D = (seed: number, extra: Record<string, unknown>): Record<string, unknown> => { const d = mouthExtDraw(seed, 'controlled') as { mouth: Record<string, unknown>; deform: Record<string, unknown> }; return merge2(extra, { anatomyEngine: 'structured', mouth: { cavityLight: { mode: 'on' }, ...d.mouth }, deform: d.deform }); };
  const H = (seed: number, label: string, extra: Record<string, unknown>, light: object = { azimuthDeg: 330, elevationDeg: 55 }): Cell2 => ({ label, seed, focus: 'face', light, patch: D(seed, extra) });
  const cells: Cell2[] = [
    H(11, 'langue sortie, sourire', { mouth: { open: 0.85, oral: { mode: 'anatomical', tongue: { out: 0.6 } }, aperture: { span: 0.92 } }, deform: { expression: { smile: 0.8 } } }),
    H(42, 'baie + lèvres sèches, lumière latérale', { mouth: { open: 0.5, finish: { palette: 'berry', surface: { dryness: 0.5, dryZone: 0.5 } } } }, { azimuthDeg: 80, elevationDeg: 40 }),
    H(77, 'éclairage dramatique', { mouth: { open: 0.75, cavityLight: { response: 1, occlusion: 0.9, depth: 0.9, ambient: 0.1 }, aperture: { span: 0.92 } }, deform: { expression: { smile: 0.5 } } }, { azimuthDeg: 300, elevationDeg: 15 }),
    H(128, 'lèvres contractées (tension +0,9)', { mouth: { open: 0, lips: { mode: 'detailed', tension: 0.9, furrows: { density: 0.7, depth: 0.7 } } } }),
    H(205, 'nude granuleux', { mouth: { open: 0.2, finish: { palette: 'nude', surface: { grain: 0.6, micro: 0.5 } } } }),
    H(321, 'grand sourire, langue au palais', { mouth: { open: 0.95, oral: { mode: 'anatomical', tongue: { position: 'palate' } }, dentition: { mode: 'individual', family: 'natural' }, aperture: { span: 0.92 } }, deform: { expression: { smile: 0.9 } } }, { azimuthDeg: 0, elevationDeg: 80 }),
    H(404, 'rouge brillant, lèvre inf. pleine', { mouth: { open: 0.35, finish: { palette: 'red', preset: 'veryGloss' }, lips: { mode: 'detailed', lower: { center: 0.9, lateralLeft: 0.7, lateralRight: 0.7 }, transition: 0.6 } } }),
    H(512, 'contre-jour simulé', { mouth: { open: 0.7, cavityLight: { backlit: 0.9, translucency: 0.9 }, aperture: { span: 0.92 } }, deform: { expression: { smile: 0.4 } } }, { azimuthDeg: 40, elevationDeg: 12 }),
  ];
  save2('21-tetes-entieres', 'Têtes entières : 8 identités, bouche de la 2e passe', cells, 4, 300, 380);
}

if (on('proof')) {
  const P = (label: string, mouth: Record<string, unknown>, light: object = { azimuthDeg: 330, elevationDeg: 55 }): Cell2 => ({ label, light, overlay: proofOverlay, patch: merge2({ mouth: { open: 0.9, ...mouth } }) });
  const cells: Cell2[] = [P('sourire standard', {}), P('langue au palais', { oral: { mode: 'anatomical', tongue: { position: 'palate' } } }), P('langue sortie', { oral: { mode: 'anatomical', tongue: { out: 0.7 } } }), P('ouverture locale + transition', { aperture: { span: 1, local: { at: 0.5, amount: 0.8, width: 0.3 } }, lips: { mode: 'detailed', transition: 0.8 } }),
    P('lumière latérale', {}, { azimuthDeg: 90, elevationDeg: 40 }), P('lumière du haut', {}, { azimuthDeg: 0, elevationDeg: 28 })];
  save2('22-preuve-verification', 'Preuve de vérification : 3 couches chiffrées par cellule', cells, 3, 460, 340);
}

if (on('variety')) {
  const cells: Cell2[] = [];
  for (const lv of ['controlled', 'combinatorial', 'experimental'] as const) for (const seed of [3, 17, 29, 41]) {
    const d = mouthExtDraw(seed, lv) as { mouth: Record<string, unknown>; deform: Record<string, unknown> };
    cells.push({ label: `${lv} · graine ${seed}`, seed: 321, light: { azimuthDeg: 330, elevationDeg: 50 }, patch: merge2({ anatomyEngine: 'structured', mouth: { open: 0.7, ...d.mouth, aperture: { ...(d.mouth.aperture as object), span: 0.92 } }, deform: d.deform } as never, {}) });
  }
  save2('23-variete-generateur', 'Variété du générateur (2e passe) : controlled / combinatorial / experimental', cells, 4, 300, 230);
}
