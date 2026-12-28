/**
 * Preuves visuelles du menton sculpté → `artefacts/chin-sculpt/`. Planches rendues par le pipeline réel (aucune retouche) et tableau des mesures
 * avant (`veil`) / après (`sculpted`) lues sur les pixels.
 * Usage : `npx tsx scripts/artefacts-chin-sculpt.ts [avant-apres|reglages|tetes|styles|profil|mesures]` (sans argument : tout).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { CHIN_AXES, chinVisibility } from '../src/verify';
import { board, cell, cellSvg, type CellSpec } from './lib/board';
import { rasterPixels, rasterPng } from './lib/raster';

const OUT = 'artefacts/chin-sculpt';
mkdirSync(OUT, { recursive: true });
const only = process.argv[2];
const want = (k: string): boolean => !only || only === k;
const save = (name: string, title: string, cells: { png: Buffer; label: string }[], cols: number, w: number, h: number): void => {
  writeFileSync(`${OUT}/${name}.png`, board(title, cells, cols, w, h));
  console.log(`${name}.png`);
};

type Patch = Record<string, unknown>;
const isObj = (v: unknown): v is Patch => typeof v === 'object' && v !== null && !Array.isArray(v);
const merge = (a: Patch, b: Patch): Patch => {
  const o: Patch = { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = isObj(v) && isObj(o[k]) ? merge(o[k] as Patch, v) : v;
  return o;
};
const BARE: Patch = { facialHair: { mustache: 'none', beard: 'none', sideburns: 'none' } };
/** Visages de démonstration CONTRÔLÉS : sans diversité tirée, seul le patch décrit change. */
const spec = (seed: number, finish: 'veil' | 'sculpted', patch: Patch, focus: CellSpec['focus']): CellSpec => ({ seed, focus, opts: { structure: true, diversity: null }, patch: merge(merge(BARE, patch), { chin: { finish } }) });
const shot = (s: CellSpec, label: string, w: number, h: number): { png: Buffer; label: string } => ({ png: cell(s, w, h).png, label });

/** Visages de démonstration : carnations et architectures différentes. */
const HEADS: readonly (readonly [number, string, Patch])[] = [
  [321, 'équilibré', { chinWidth: 0.36, chin: { form: 0, projection: 0.65 } }],
  [42, 'peau claire, rond', { chinWidth: 0.4, chin: { form: 0, projection: 0.6, pad: 0.7 } }],
  [13, 'peau foncée, projeté', { chinWidth: 0.4, chin: { form: 0.3, projection: 0.85, mentolabial: 0.7 } }],
  [11, 'carré large', { chinWidth: 0.48, jawWidth: 0.86, chin: { form: 1, projection: 0.8, height: 0.16, symphysis: 'round' } }],
  [99, 'fendu, mâchoire forte', { chinWidth: 0.42, jawWidth: 0.86, chin: { symphysis: 'cleft', cleft: 0.8, projection: 0.8, groove: 0 } }],
  [23, 'double menton', { chinWidth: 0.4, jaw: { submental: 0.9 }, softTissue: { fat: 0.8 }, chin: { form: 0, symphysis: 'round', lateralBlend: 0.25 } }],
  [5, 'pointu, fuyant', { chin: { form: -1, projection: 0.15 } }],
  [17, 'fossette', { chinWidth: 0.4, chin: { symphysis: 'round', groove: 0, dimple: 0.9, form: 0, projection: 0.7 } }],
];

if (want('avant-apres')) {
  const W = 380, H = 460;
  const cells = HEADS.flatMap(([seed, label, patch]) => [shot(spec(seed, 'veil', patch, 'face'), `${label} — avant`, W, H), shot(spec(seed, 'sculpted', patch, 'face'), `${label} — sculpté`, W, H)]);
  save('01-tetes-avant-apres-a', 'Tête entière : voile (avant) / sculpté — 1', cells.slice(0, 8), 4, W, H);
  save('02-tetes-avant-apres-b', 'Tête entière : voile (avant) / sculpté — 2', cells.slice(8), 4, W, H);
}

if (want('tetes')) {
  const W = 420, H = 420;
  save('03-gros-plans', 'Menton sculpté en gros plan', HEADS.map(([seed, label, patch]) => shot(spec(seed, 'sculpted', patch, 'chin'), label, W, H)), 4, W, H);
}

if (want('reglages')) {
  const W = 260, H = 260;
  const cells = CHIN_AXES.flatMap((a) => [shot(spec(321, 'sculpted', a.lo, 'chin'), `${a.id} — min`, W, H), shot(spec(321, 'sculpted', a.hi, 'chin'), `${a.id} — max`, W, H)]);
  save('04-reglages-a', 'Chaque réglage, min / max (1)', cells.slice(0, 18), 6, W, H);
  save('05-reglages-b', 'Chaque réglage, min / max (2)', cells.slice(18), 6, W, H);
}

if (want('styles')) {
  const W = 380, H = 460;
  const base: Patch = { chinWidth: 0.42, chin: { form: 0.6, projection: 0.8, mentolabial: 0.7 } };
  const list: [string, Patch][] = [
    ['lisse', {}], ['cel', { skin: { shading: { mode: 'cel' } } }], ['anime', { renderMode: 'anime' }], ['encre', { renderMode: 'ink' }],
    ['lacet 30°', { headPose: { yawDeg: 30 } }], ['bouche ouverte', { mouth: { open: 1 } }], ['dégoût (mentonnier)', { deform: { expression: { disgust: 0.8, anger: 0.7 } } }], ['menton dévié', { asymmetry: { chinShift: 0.04 } }],
  ];
  save('06-styles-pose-expression', 'Styles, pose, articulation, expression', list.map(([label, p]) => shot(spec(321, 'sculpted', merge(base, p), 'face'), label, W, H)), 4, W, H);
}

if (want('profil')) {
  const W = 340, H = 480;
  const prof = (finish: 'veil' | 'sculpted', patch: Patch): Buffer => {
    const m = cellSvg(spec(321, finish, patch, 'face'), 64, 64).meta;
    const host = { ...m.face.objects[0]!, face: m.params, transform: { x: -2000, y: -2000 } };
    const r = compileScene({ width: W, height: H, background: '#3b4157', objects: [host, { kind: 'head_profile', id: 'prof', host: (host as { id: string }).id, transform: { x: W * 0.46, y: 18, scale: 0.74 } }] } as never);
    if (!r.ok) throw new Error(r.issues.join('\n'));
    return rasterPng(r.svg);
  };
  const list: [string, Patch][] = [['fuyant', { chin: { projection: 0 } }], ['moyen', {}], ['galoche', { chin: { projection: 1 } }], ['double menton', { jaw: { submental: 0.9 } }]];
  const cells = (['veil', 'sculpted'] as const).flatMap((f) => list.map(([label, p]) => ({ label: `${label} — ${f === 'veil' ? 'avant' : 'sculpté'}`, png: prof(f, p) })));
  save('07-profil', 'Profil : avant (haut) / sculpté (bas)', cells, 4, W, H);
}

if (want('mesures')) {
  const face = generateRandomFace(321, { structure: true, diversity: null });
  const raster = (svg: string) => rasterPixels(svg);
  const rows = CHIN_AXES.map((a) => ({ id: a.id, veil: chinVisibility(face, a, raster, 'veil'), sculpted: chinVisibility(face, a, raster, 'sculpted') }));
  const pc = (v: number): string => `${(100 * v).toFixed(1)} %`;
  writeFileSync(`${OUT}/MESURES.md`, ['# Part de la zone du menton modifiée entre les deux extrêmes de chaque réglage', '', 'Graine 321, menton nu, écart de canal > 6/255. Produit par `scripts/artefacts-chin-sculpt.ts mesures`.', '', '| Réglage | `veil` (avant) | `sculpted` |', '|---|---:|---:|', ...rows.map((r) => `| ${r.id} | ${pc(r.veil)} | ${pc(r.sculpted)} |`), ''].join('\n'));
  console.log('MESURES.md');
}
