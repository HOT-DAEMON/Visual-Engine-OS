import { mkdirSync, writeFileSync } from 'node:fs';
import { faceLandmarks } from '../src/face';
import { mouthGeometry } from '../src/face/mouth';
import { mouthFormDraw } from '../src/face/mouth/ext/variety-form';
import { applyMouthExpression } from '../src/face/mouth/grammar';
import { SHAPE_PRESETS } from '../src/face/mouth/shape';
import { lipMesh, lipPivot, rotate } from '../src/face/mouth/volume/lip-mesh';
import { renderLipVolume } from '../src/render/face/structure/lip-volume';
import { verifyMouthForm } from '../src/verify/mouth-form';
import { board, cell, type CellSpec } from './lib/board';
import { refCell } from './lib/mouth-boards-4';
import { rasterPng } from './lib/raster';

/** Planches de la 5e passe : `npx tsx scripts/artefacts-mouth-ext-6.ts [shapes heads cheek visemes volume variety verify]` */
const OUT = 'artefacts/mouth-engine-5';
mkdirSync(OUT, { recursive: true });
const want = process.argv.slice(2), on = (k: string): boolean => !want.length || want.includes(k);
type Spec = CellSpec & { label: string };
const LIGHT = { azimuthDeg: 330, elevationDeg: 55 };
const skin = { lips: { mode: 'detailed' }, finish: { preset: 'gloss', palette: 'rose', sculpt: { mode: 'on', specular: { kind: 'streak' } } } };
const save = (name: string, title: string, specs: Spec[], cols: number, w: number, h: number): void => {
  const cells = specs.map((s) => ({ ...cell({ seed: 321, focus: 'mouth', light: LIGHT, ...s, patch: { anatomyEngine: 'structured', ...(s.patch ?? {}) } }, w, h), label: s.label }));
  writeFileSync(`${OUT}/${name}.png`, board(title, cells, cols, w, h));
  console.log(name);
};
const presets = ['off', ...Object.keys(SHAPE_PRESETS)];

if (on('shapes')) {
  save('50-silhouettes', 'Silhouettes de lèvres : historique + 7 presets (même visage, même fini)', presets.map((preset) => ({ label: preset, patch: { mouth: { ...skin, shape: { preset } } } })), 4, 360, 270);
  writeFileSync(`${OUT}/51-reference-04.png`, board('Référence des silhouettes (levres/04.jpg)', [refCell('04.jpg', [0, 0, 389, 690], 420, 720, 'réf. 04')], 1, 420, 720));
  save('52-dosage-continu', 'Dosage continu : historique → sharpBow, puis fullness', [
    ...[0, 0.35, 0.7, 1].map((amount) => ({ label: `sharpBow amount ${amount}`, patch: { mouth: { ...skin, shape: { preset: 'sharpBow', amount } } } })),
    ...[0.2, 0.45, 0.7, 0.95].map((f) => ({ label: `plumpRound lowerFull ${f}`, patch: { mouth: { ...skin, shape: { preset: 'plumpRound', lowerFull: f } } } })),
  ], 4, 320, 240);
}
if (on('heads')) {
  const seeds = [321, 902, 417, 1530];
  save('53-tetes-entieres', 'Têtes entières : historique (ligne 1) · silhouette + joues (ligne 2) · sourire (ligne 3)', [
    ...seeds.map((seed) => ({ label: `graine ${seed} · historique`, seed, focus: 'face' as const, patch: { mouth: skin } })),
    ...seeds.map((seed, i) => ({ label: `graine ${seed} · ${presets[i + 1]}`, seed, focus: 'face' as const, patch: { mouth: { ...skin, shape: { preset: presets[i + 1] }, cheek: { mode: 'on' } } } })),
    ...seeds.map((seed, i) => ({ label: `graine ${seed} · ${presets[i + 1]} + sourire`, seed, focus: 'face' as const, patch: { mouth: { ...skin, curve: 0.75, open: 0.14, shape: { preset: presets[i + 1] }, cheek: { mode: 'on', apple: 1, dimple: 0.8 } } } })),
  ], 4, 330, 420);
}
if (on('cheek')) {
  const c = (label: string, mouth: Record<string, unknown>): Spec => ({ label, focus: 'lower', patch: { mouth: { ...skin, ...mouth } } });
  save('54-joues-menton', 'Pommettes, fossettes, fronce du menton : sans (ligne 1) / avec (ligne 2)', [
    c('sourire, sans', { curve: 1 }), c('moue, sans', { curve: -0.6, shape: { pucker: 0.4 } }), c('neutre, sans', {}),
    c('pommettes + fossettes', { curve: 1, cheek: { mode: 'on', apple: 1, dimple: 1 } }), c('fronce du menton', { curve: -0.6, shape: { pucker: 0.4 }, cheek: { mode: 'on', chin: 1 } }), c('neutre, mode on (rien)', { cheek: { mode: 'on' } }),
  ], 3, 420, 380);
}
if (on('visemes')) {
  save('55-visemes-moue', 'Visèmes et moue après correction (colonne supprimée, orifice arrondi)', (['speech.OO', 'speech.OH', 'speech.SH', 'defiance.pursed', 'speech.AH', 'speech.MBP'] as const).map((k) => {
    const [family, variant] = k.split('.');
    return { label: k, patch: applyMouthExpression({ mouth: skin } as never, [{ family, variant }] as never) as never };
  }), 3, 400, 300);
}
if (on('volume')) {
  const W = 320, H = 240;
  const view = (preset: string, open: number, yaw: number, pitch: number, roll: number): { png: Buffer; label: string } => {
    const { meta } = cell({ seed: 321, patch: { anatomyEngine: 'structured', mouth: { open, shape: { preset } } } }, 300, 380);
    const m = mouthGeometry(meta.params, faceLandmarks(meta.params, meta.lm.W, meta.lm.H));
    const s = (W * 0.36) / m.halfWidth, q = lipMesh(m), pose = { yaw, pitch, roll };
    // Cadrage sur la boîte PROJETÉE : le pivot est derrière la bouche (tête), la vue se décale avec l'angle.
    const pts = q.flatMap((f) => f.pts.map((v) => rotate(v, pose, lipPivot(m)))), mid = (a: number[]): number => (Math.min(...a) + Math.max(...a)) / 2;
    const x = mid(pts.map((v) => v.x)), y = mid(pts.map((v) => v.y));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#3b4157"/><g transform="translate(${W / 2} ${H / 2}) scale(${s}) translate(${-x} ${-y})">${renderLipVolume(m, q, pose, '#c4606c')}</g></svg>`;
    return { png: rasterPng(svg), label: `${preset} · lacet ${yaw}° tangage ${pitch}° roulis ${roll}°` };
  };
  writeFileSync(`${OUT}/56-levres-volume-lacet.png`, board('Lèvres en volume : lacet −90° → +90° (maillage issu des contours 2D)', [-90, -70, -50, -30, -10, 0, 10, 30, 50, 70, 90].map((a) => view('softRound', 0, a, 0, 0)).concat(view('softRound', 0.5, 45, 0, 0)), 4, W, H));
  writeFileSync(`${OUT}/57-levres-volume-tangage-roulis.png`, board('Tangage, roulis et rotations composées', [view('plumpRound', 0, 0, -40, 0), view('plumpRound', 0, 0, 40, 0), view('plumpRound', 0, 0, 0, 25), view('sharpBow', 0.3, 40, 20, -15), view('sharpBow', 0.3, -40, -20, 15), view('thinUpper', 0, 60, 10, 0)], 3, W, H));
  console.log('volume');
}
if (on('variety')) save('58-variete-graines', 'Variété de silhouette : graines 0–15 (flux séparé)', Array.from({ length: 16 }, (_, s) => { const d = mouthFormDraw(s); return { label: `graine ${s} · ${String(d.mouth.shape.preset)}`, patch: { mouth: { ...skin, ...d.mouth } } }; }), 4, 320, 240);
if (on('verify')) {
  const cases: [string, Record<string, unknown>][] = [['neutre', {}], ['softRound', { shape: { preset: 'softRound' } }], ['sharpBow + sourire', { curve: 1, shape: { preset: 'sharpBow' } }], ['moue', { open: 0.3, shape: { pucker: 1 } }]];
  const cells = cases.map(([label, mouth]) => {
    let verdict = '';
    const r = cell({ seed: 321, focus: 'mouth', patch: { anatomyEngine: 'structured', mouth }, overlay: (m) => {
      const g = mouthGeometry(m.params, m.lm), rep = verifyMouthForm(m.params, m.lm.W, m.lm.H);
      verdict = `${rep.failures.length} erreur(s), ${rep.warnings.length} avert.`;
      const path = (pts: readonly { x: number; y: number }[], col: string): string => `<path d="M${pts.map((q) => m.px(q.x, q.y).map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${col}" stroke-width="1.5"/>`;
      return path(g.upperLip, '#3df5ff') + path(g.lowerLip, '#ffe04a') + path(g.closure, '#ffffff');
    } }, 420, 300);
    return { png: r.png, label: `${label} : ${verdict}` };
  });
  writeFileSync(`${OUT}/59-preuve-verification.png`, board('Contours contrôlés (cyan : sup., jaune : inf., blanc : fermeture)', cells, 2, 420, 300));
  console.log('verify');
}
