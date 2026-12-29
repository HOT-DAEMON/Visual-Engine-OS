import type { EyeInput } from './random-eye-helpers';
import type { PhotoIris } from './eye-iris-families-photo';
import { IRIS_CHROMA } from './eye-iris-chroma.data';
import { buildIrisA } from './eye-iris-recipes54a';
import { buildIrisB } from './eye-iris-recipes54b';

/**
 * FAMILLES D'IRIS « PHOTO 5 » (passe 54) : un iris À PART pour chaque référence restée sans famille (11, 18, 19, 20, 21, 22, 23 ×2, 24, 25, 26, 27, 28, 29, 31, 32, 35, 39 et les sous-iris pluie / neige de la 42).
 * MESURÉ (`scripts/eye-refs/extract_iris_photo5.py` → `references/eyes/measures-iris-photo5.json`) : aspect du limbe, couleurs sombre / claire / vive (comparées au JSON par tests/eye-pass54.test.ts).
 * INTERPRÉTÉ : nombre et taille des motifs, positions des reflets. Aucun moteur nouveau : uniquement les atomes en place (`iris.layers`, `iris.detail`, `highlights.list`, `pupil`), écrits dans
 * `eye-iris-recipes54a.ts` / `54b.ts`. La PREMIÈRE couche d'une recette est lue comme teinte de l'iris par `irisTint` (cœur de pupille, variations) : y mettre une couleur représentative, pas une ombre. Le fond peint vient d'`IRIS_CHROMA` (étalonné par `calibrate_chroma.py`, comme les autres familles).
 */
export const PHOTO5_IRIS_FAMILIES = [
  'koi-flame', 'kaleido-star', 'amber-rings', 'astrolabe-moon', 'ruby-shard', 'ember-target', 'hanging-moon', 'spiral-sun', 'gold-gem', 'confetti-mosaic',
  'scarlet-cross', 'pearl-burst', 'ocean-halo', 'dragon-ember', 'jade-dew', 'honey-blossom', 'ink-wash', 'pen-sketch', 'rain-ring', 'snow-dots',
] as const;
export type Photo5IrisFamily = (typeof PHOTO5_IRIS_FAMILIES)[number];
export type Tri = readonly [string, string, string];
export interface Photo5Measure { readonly ref: string; readonly irisAspect: number; readonly dark: Tri; readonly bright: Tri; readonly vivid: Tri }

/** Bandes de rayon 0,125 · 0,458 · 0,875 (quartiles) et `vividBands` du JSON ; bande absente (réf. 18, centre blanc saturé) = bande voisine. */
export const PHOTO5_IRIS_MEASURES: Record<Photo5IrisFamily, Photo5Measure> = {
  'koi-flame': { ref: '11', irisAspect: 1.032, dark: ['#672129', '#130104', '#020101'], bright: ['#9a262c', '#be5e44', '#e6e366'], vivid: ['#991925', '#d04e2d', '#e7d44e'] },
  'kaleido-star': { ref: '18', irisAspect: 1.01, dark: ['#d95a55', '#d95a55', '#973754'], bright: ['#d3bec3', '#d3bec3', '#d5c5a1'], vivid: ['#ea682e', '#ea682e', '#e5674b'] },
  'amber-rings': { ref: '19', irisAspect: 0.888, dark: ['#493d2c', '#411e13', '#110c0a'], bright: ['#f8ce38', '#f5d351', '#d2a055'], vivid: ['#f7c733', '#eeaf1e', '#d6962d'] },
  'astrolabe-moon': { ref: '20', irisAspect: 0.954, dark: ['#4d5794', '#122a6b', '#31375c'], bright: ['#cac6dd', '#a4aad5', '#a3bcde'], vivid: ['#445397', '#3859b8', '#4c7ed1'] },
  'ruby-shard': { ref: '21', irisAspect: 0.818, dark: ['#4d0107', '#550209', '#5c0512'], bright: ['#7d091b', '#b11f3b', '#d65f76'], vivid: ['#84091e', '#b21b39', '#d12948'] },
  'ember-target': { ref: '22', irisAspect: 1.111, dark: ['#ef3207', '#e9931f', '#da2314'], bright: ['#fcee98', '#fafa64', '#faf442'], vivid: ['#f22705', '#f8a408', '#f98106'] },
  'hanging-moon': { ref: '23a', irisAspect: 1.053, dark: ['#0c0298', '#24118d', '#896652'], bright: ['#7158ab', '#af8f97', '#dfbc7d'], vivid: ['#0d019b', '#1c098b', '#ddaf4a'] },
  'spiral-sun': { ref: '23b', irisAspect: 0.9, dark: ['#926b79', '#77559a', '#2d1dbd'], bright: ['#be8f4b', '#d9a948', '#876aaf'], vivid: ['#c5973f', '#d6a74a', '#301bc3'] },
  'gold-gem': { ref: '24', irisAspect: 0.956, dark: ['#4c2b09', '#cc8a14', '#b06e12'], bright: ['#c39225', '#fbe781', '#f7d666'], vivid: ['#f7c52c', '#f2b61c', '#eeb321'] },
  'confetti-mosaic': { ref: '25', irisAspect: 1.154, dark: ['#201d95', '#332949', '#542235'], bright: ['#cdb8b9', '#b0a1b9', '#da99a0'], vivid: ['#3859d9', '#4baec7', '#db4f59'] },
  'scarlet-cross': { ref: '26', irisAspect: 0.892, dark: ['#811119', '#812d43', '#4f1828'], bright: ['#bc8c8f', '#d0bab7', '#a67f85'], vivid: ['#8e121c', '#c23340', '#a5232d'] },
  'pearl-burst': { ref: '27', irisAspect: 0.954, dark: ['#c4b8d4', '#938a99', '#705d67'], bright: ['#dbd3e9', '#d9d2d8', '#d9c1ae'], vivid: ['#c3b9db', '#a1a4d4', '#a48e8d'] },
  'ocean-halo': { ref: '28', irisAspect: 1.004, dark: ['#081f4c', '#1f59a8', '#040d21'], bright: ['#0d3984', '#70e0f6', '#82a0c4'], vivid: ['#1857b0', '#359af2', '#438ac7'] },
  'dragon-ember': { ref: '29', irisAspect: 1.004, dark: ['#4e0b0d', '#460a09', '#61130a'], bright: ['#e68724', '#fb902f', '#fcf27e'], vivid: ['#f39824', '#f55f17', '#ee6c2b'] },
  'jade-dew': { ref: '31', irisAspect: 0.953, dark: ['#2c4f41', '#1c3e34', '#2c3a35'], bright: ['#78be90', '#73f0e3', '#a6dace'], vivid: ['#67b793', '#6cefdb', '#5dceb6'] },
  'honey-blossom': { ref: '32', irisAspect: 0.964, dark: ['#f2a502', '#f4a705', '#d2951e'], bright: ['#f8b520', '#fad256', '#fdeb89'], vivid: ['#f9a901', '#f7aa04', '#edae12'] },
  'ink-wash': { ref: '35', irisAspect: 1.032, dark: ['#4a4b5f', '#1a1a28', '#15161f'], bright: ['#a4a5b9', '#a5a7b8', '#afb6bd'], vivid: ['#7f7f99', '#474861', '#65657f'] },
  'pen-sketch': { ref: '39', irisAspect: 1.079, dark: ['#565656', '#636363', '#242424'], bright: ['#969696', '#bebebe', '#a7a7a7'], vivid: ['#767676', '#868686', '#5d5d5d'] },
  'rain-ring': { ref: '42b', irisAspect: 0.958, dark: ['#514f47', '#1b1c36', '#1c1c1d'], bright: ['#66582e', '#7b6c3a', '#dbc69f'], vivid: ['#a28d43', '#9e8b51', '#b39249'] },
  'snow-dots': { ref: '42d', irisAspect: 1.079, dark: ['#1e2026', '#1e2026', '#959098'], bright: ['#dad7e0', '#dad7e0', '#d4cfd7'], vivid: ['#a0a0a7', '#a19ea9', '#bda4a5'] },
};

type Highlights = NonNullable<NonNullable<EyeInput['highlights']>['list']>;
type Detail = NonNullable<NonNullable<EyeInput['iris']>['detail']>;
type Ornament = NonNullable<Detail['ornaments']>[number];
type Motif = NonNullable<Detail['motifs']>[number];
const r2 = (n: number): number => Math.round(n * 100) / 100;

/** Outils d'écriture communs aux deux fichiers de recettes (tirage borné, pose d'un ornement en (x, y), reflets). */
export function irisKit(f: Photo5IrisFamily, rnd: () => number) {
  const M = PHOTO5_IRIS_MEASURES[f];
  return {
    M,
    j: (v: number, s: number): number => r2(v + (rnd() - 0.5) * 2 * s),
    pick: <T,>(xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]!,
    /** Ornement droit posé au point (x, y) en rayons d'iris (y vers le bas). */
    at: (x: number, y: number, o: Ornament): Ornament => ({ ...o, path: 'center', orient: 'fixed', radius: r2(Math.min(1.2, Math.hypot(x, y))), heading: r2((Math.atan2(x, -y) * 180) / Math.PI) }),
    ring: (radius: number, width: number, color: string, opacity: number, o: Ornament = {}): Ornament => ({ shape: 'ring', path: 'center', radius: 0, length: radius, width, color, opacity, ...o }),
    dab: (x: number, y: number, size: number, opacity = 0.9, o: Record<string, unknown> = {}): Highlights[number] => ({ kind: 'reflection', anchor: 'iris', x, y, size, opacity, confine: 'iris', role: 'primary', softness: size > 0.15 ? 0.3 : 0.08, ...o }) as Highlights[number],
    spark: (x: number, y: number, size: number, o: Record<string, unknown> = {}): Highlights[number] => ({ shape: 'sparkle', anchor: 'iris', x, y, size, intensity: 0.35, softness: 0.15, confine: 'iris', points: 4, ...o }) as Highlights[number],
    crescent: (fill: string, rho: number, width: number, span: number, opacity: number, angle = 90): Motif => ({ kind: 'crescent', rho, width, span, angle, fill, opacity }),
    disc: (outer: number, fill: string | null, opacity: number, o: Record<string, unknown> = {}): Motif => ({ kind: 'rosette', petals: 0, inner: 0, outer, sharp: 1, twist: 0, fill, stroke: null, strokeWidth: 0.02, opacity, ...o }) as Motif,
    det: (o: Record<string, unknown>): Detail => ({ density: 0.1, fibreFlatten: 1, contrast: 0.3, collarette: null, innerZone: null, crypts: 0, topShade: 0.4, bottomGlow: null, pupilHalo: 0, ...o }) as Detail,
    base: (): { offset: number; color: string }[] => [{ offset: 0, color: M.vivid[0] }, { offset: 0.55, color: M.vivid[1] }, { offset: 1, color: M.dark[2] }],
  };
}
export type IrisKit = ReturnType<typeof irisKit>;
/** Ce qu'une recette écrit : l'iris de la famille sans les champs communs (`irisAspect`, `base`) qu'on peut laisser au défaut mesuré. */
export type IrisRecipe = Omit<PhotoIris, 'irisAspect' | 'base' | 'chroma'> & Partial<Pick<PhotoIris, 'base'>>;

export function photoIrisFamily5(f: Photo5IrisFamily, rnd: () => number): PhotoIris {
  const kit = irisKit(f, rnd);
  const recipe = buildIrisA(f, kit) ?? buildIrisB(f, kit);
  if (!recipe) throw new Error(`Recette d'iris absente : ${f}`);
  return { base: kit.base(), ...recipe, irisAspect: kit.M.irisAspect, chroma: IRIS_CHROMA[f] ?? null };
}
