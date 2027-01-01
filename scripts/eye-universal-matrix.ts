import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { irisEntry } from '../src/generation/eye-iris-registry';
import { EyeSpec } from '../src/schema';

/**
 * MATRICE DE VISIBILITÉ PAR COMPOSANT (EYES-UNIVERSAL-COVERAGE-SPEC § 7 et § 8.1). Mesure par ABLATION : le composant est retiré de l'œil, la scène est re-rendue, les pixels
 * changés sont comptés. 0 pixel = le composant n'est pas visible dans ce contexte (non peint, masqué ou sous le niveau de détail).
 * Usage : `tsx scripts/eye-universal-matrix.ts <res|paire|visage|tete0|tete35|tete90|perso>` → fusionné dans references/eyes/universal-matrix.json.
 */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export const SIZES = [16, 24, 32, 48, 64, 96, 128, 256] as const;
export const SEEDS = [3, 8, 21] as const;
const FILE = 'references/eyes/universal-matrix.json';

/** Tous les composants allumés, sans toucher à la forme : « le composant PEUT-il se voir dans ce contexte ? ». */
const lit = (e: Obj): Obj => (e.iris?.detail ? e : (applyIrisPreset(e as never, irisEntry('koi-flame').build(mulberry32(7)), String(e.shape?.style ?? 'almond'), false) as Obj));
export const allOn = (bare: Obj): Obj => { const e = lit(bare); return {
  ...e,
  lids: { ...e.lids, waterline: 0.6, liner: e.lids?.liner ?? {}, crease: e.lids?.crease ?? {} },
  canthi: { ...e.canthi, inner: { ...e.canthi?.inner, caruncle: 0.9 } },
  lashes: { ...e.lashes, upper: { ...e.lashes?.upper, count: Math.max(14, e.lashes?.upper?.count ?? 0) }, lower: { ...e.lashes?.lower, count: Math.max(8, e.lashes?.lower?.count ?? 0) } },
  eyebrow: e.eyebrow ?? {},
  microdetail: e.microdetail ?? {},
  periocular: e.periocular ?? { visibility: 0.8, volume: 0.6 },
  cornea: e.cornea ?? {},
}; };

/** Composant → même œil sans lui. */
export const ABLATIONS: Record<string, (e: Obj) => Obj> = {
  'motifs-iris': (e) => ({ ...e, iris: { ...e.iris, detail: null, chroma: null } }),
  pupille: (e) => ({ ...e, pupil: { ...e.pupil, visible: false } }),
  reflets: (e) => ({ ...e, highlights: { primary: { size: 0.24, opacity: 0 }, secondary: null, list: [] } }),
  'cils-hauts': (e) => ({ ...e, lashes: { ...e.lashes, upper: { ...e.lashes?.upper, count: 0 } } }),
  'cils-bas': (e) => ({ ...e, lashes: { ...e.lashes, lower: { ...e.lashes?.lower, count: 0 } } }),
  sourcil: (e) => ({ ...e, eyebrow: null }),
  caroncule: (e) => ({ ...e, canthi: { ...e.canthi, inner: { ...e.canthi?.inner, caruncle: 0 } } }),
  pli: (e) => ({ ...e, lids: { ...e.lids, crease: { height: 0, depth: 0 } } }),
  liner: (e) => ({ ...e, lids: { ...e.lids, liner: null } }),
  'ligne-humide': (e) => ({ ...e, lids: { ...e.lids, waterline: 0 } }),
  microdetail: (e) => ({ ...e, microdetail: null }),
  perioculaire: (e) => ({ ...e, periocular: null }),
  cornee: (e) => ({ ...e, cornea: null }),
};

/** « Créé par le pipeline » : le composant existe sur l'œil tiré, avant tout allumage (schéma appliqué, défauts compris). */
export const CREATED: Record<string, (e: Obj) => boolean> = {
  'motifs-iris': (e) => !!(e.iris.detail || e.iris.chroma), pupille: (e) => e.pupil.visible, reflets: () => true,
  'cils-hauts': (e) => e.lashes.upper.count > 0, 'cils-bas': (e) => e.lashes.lower.count > 0, sourcil: (e) => !!e.eyebrow,
  caroncule: (e) => e.canthi.inner.caruncle > 0, pli: (e) => e.lids.crease.height > 0, liner: (e) => !!e.lids.liner,
  'ligne-humide': (e) => e.lids.waterline > 0, microdetail: (e) => !!e.microdetail, perioculaire: (e) => !!e.periocular, cornee: (e) => !!e.cornea,
};

export function pixels(scene: Obj, width: number): Buffer {
  const r = compileScene(scene as never) as { ok: boolean; svg: string; issues: unknown[] };
  if (!r.ok) throw new Error(JSON.stringify(r.issues).slice(0, 300));
  return new Resvg(r.svg, { fitTo: { mode: 'width', value: width } }).render().pixels;
}
/** Pixels nettement différents (somme RVB > 6), à partir de la colonne `fromX` (fraction de la largeur). */
export function changed(a: Buffer, b: Buffer, width: number, fromX = 0): number {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (((i / 4) % width) >= fromX * width && Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 6) n++;
  return n;
}

/** Œil détaché de son visage (contextes isolé et paire) : la pose d'hôte est retirée. */
const free = (e: Obj, x: number, y: number): Obj => { const { place: _p, ...rest } = e; return { ...rest, transform: { x, y, scale: 1 } }; };
const facePieces = (seed: number, t: Obj) => {
  const objs = generateRandomFace(seed, { id: 'f', transform: t } as never).objects as Obj[];
  return { eyes: objs.filter((o) => o.kind === 'eye'), rest: objs.filter((o) => o.kind !== 'eye'), objs };
};

type Build = (eyeOf: (e: Obj) => Obj) => { scene: Obj; width: number; fromX?: number };
export function contexts(kind: string, seed: number): Record<string, Build> {
  const scene = (objects: Obj[], width: number, height: number): Obj => ({ width, height, background: '#f4ede6', objects });
  if (kind === 'res') {
    const { eyes } = facePieces(seed, { x: 320, y: 420, scale: 1.05 });
    const e = eyes[0]!, w = EyeSpec.parse({ ...free(e, 0, 0), id: 'x' }).shape.width;
    const side = Math.ceil(w * 2.6);
    return Object.fromEntries(SIZES.map((s) => [`res-${s}`, ((f) => ({ scene: scene([free(f(e), side / 2, side / 2)], side, side), width: Math.round((side * s) / w) })) as Build]));
  }
  const at = kind === 'perso' ? { x: 190, y: 62, scale: 0.27 } : { x: 320, y: 420, scale: 1.05 };
  const { eyes, rest, objs } = facePieces(seed, at);
  const put = (f: (e: Obj) => Obj): Obj[] => objs.map((o) => (o.kind === 'eye' ? f(o) : o));
  if (kind === 'paire') {
    const w = EyeSpec.parse({ ...free(eyes[0]!, 0, 0), id: 'x' }).shape.width;
    return { paire: (f) => ({ scene: scene(eyes.map((e, i) => free(f(e), w * (1.1 + 1.9 * i), w * 1.3)), Math.ceil(w * 4.1), Math.ceil(w * 2.6)), width: Math.ceil(w * 4.1) }) };
  }
  if (kind === 'visage') return { visage: (f) => ({ scene: scene(put(f), 640, 820), width: 640 }) };
  if (kind === 'perso') return { personnage: (f) => ({ scene: scene([...put(f), { kind: 'body', id: 'b', host: 'f' }], 380, 700), width: 760 }) };
  const yaw = Number(kind.replace('tete', ''));
  void rest;
  return { [`tete-lacet-${yaw}`]: (f) => ({ scene: scene([...put(f), { kind: 'head_3d', id: 't', host: 'f', yaw, transform: { x: 960, y: 0, scale: 2 } }], 1280, 820), width: 1280, fromX: 0.52 }) };
}

export interface Cell { created: number; visible: number; pixels: number }
/** Écrit docs/EYES-COVERAGE-MATRIX.md depuis le JSON mesuré (aucun chiffre recopié à la main). Case : graines visibles / mesurées, puis pixels changés moyens. */
function writeDoc(): void {
  const data = JSON.parse(readFileSync(FILE, 'utf8')) as { contexts: Record<string, Record<string, Cell>> };
  const order = ['paire', 'visage', 'personnage', 'tete-lacet-0', 'tete-lacet-35', 'tete-lacet-90'], comps = Object.keys(ABLATIONS);
  const table = (cols: string[]): string[] => [`| Composant | ${cols.join(' | ')} |`, `|---|${cols.map(() => '---').join('|')}|`,
    ...comps.map((c) => `| ${c} | ${cols.map((n) => { const v = data.contexts[n]?.[c]; return v ? (v.visible ? `${v.visible}/${SEEDS.length} · ${v.pixels}` : '**0**') : '—'; }).join(' | ')} |`)];
  const made = comps.map((c) => `${c} ${data.contexts.visage?.[c]?.created ?? '?'}/${SEEDS.length}`).join(', ');
  writeFileSync('docs/EYES-COVERAGE-MATRIX.md', ['# Matrice de visibilité des yeux (§ 7 et § 8.1 de la spec universelle)', '',
    `Générée par \`tsx scripts/eye-universal-matrix.ts doc\` ; graines ${SEEDS.join(', ')}. Mesure par ablation : le composant est retiré et les pixels changés sont comptés (seuil 4).`,
    'Tous les composants sont ALLUMÉS avant la mesure (un iris sans motifs reçoit `koi-flame`) : la case dit s’il PEUT se voir, pas s’il est tiré. `**0**` = invisible dans ce contexte.', '',
    '## Contextes', '', ...table(order), '', `## Résolutions (largeur de l’ouverture en pixels, œil isolé)`, '', ...table(SIZES.map((x) => `res-${x}`)).map((l, i) => (i === 0 ? l.replace(/res-/g, '') : l)), '',
    '## Composants créés par défaut (contexte visage, avant allumage)', '', made + '.', ''].join('\n'));
}
if (process.argv[1]?.endsWith('eye-universal-matrix.ts')) {
  const kind = process.argv[2] ?? 'visage';
  if (kind === 'doc') { writeDoc(); process.exit(0); }
  const report: Record<string, Record<string, Cell>> = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')).contexts : {};
  const acc: Record<string, Record<string, Cell>> = {};
  for (const seed of SEEDS) {
    for (const [name, build] of Object.entries(contexts(kind, seed))) {
      const base = build(allOn), a = pixels(base.scene, base.width);
      // « créé » : le pipeline pose le composant de lui-même (œil du visage tiré, avant allumage).
      let raw: Obj = {}; build((e) => (raw = e));
      for (const [c, off] of Object.entries(ABLATIONS)) {
        const cell = ((acc[name] ??= {})[c] ??= { created: 0, visible: 0, pixels: 0 });
        const n = changed(a, pixels(build((e) => off(allOn(e))).scene, base.width), base.width, base.fromX);
        cell.created += CREATED[c]!(EyeSpec.parse({ ...raw, id: 'x' })) ? 1 : 0; cell.visible += n >= 4 ? 1 : 0; cell.pixels += Math.round(n / SEEDS.length);
      }
    }
    console.log(kind, 'graine', seed);
  }
  Object.assign(report, acc);
  writeFileSync(FILE, JSON.stringify({ seeds: SEEDS, threshold: 4, contexts: report }));
  console.table(Object.fromEntries(Object.entries(acc).map(([n, r]) => [n, Object.fromEntries(Object.entries(r).map(([c, v]) => [c, `${v.visible}/${SEEDS.length}:${v.pixels}`]))])));
}
