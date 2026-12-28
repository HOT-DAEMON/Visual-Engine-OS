import type { EyeInput } from './random-eye-helpers';
import type { PhotoIris } from './eye-iris-families-photo';
import { IRIS_CHROMA } from './eye-iris-chroma.data';

/**
 * FAMILLES D'IRIS « PHOTO 4 » (passe 50) : 13 iris À PART, un par référence (30, 33, 34 = les trois fleurs, désormais des familles et non plus greffées ; 36a / 36b / 36c = soleil, lune, étoiles ; 37 ; 38 ; 40 ; 42a ; 42c ; 43 ; 46), ajoutés à ceux
 * des passes précédentes (aucune liste existante n'est modifiée). MESURÉ (`scripts/eye-refs/extract_iris_photo4.py` → `references/eyes/measures-iris-photo4.json`, qui réutilise `measure()` de `extract_iris_photos.py`) : aspect du limbe, couleurs sombre / claire / vive (`PHOTO4_IRIS_MEASURES`,
 * comparées au JSON par tests/eye-pass50.test.ts). INTERPRÉTÉ : nombre de pétales, de perles, de rayons, tailles, positions des reflets. Centre / rayons d'iris : annotation humaine relue sur les planches quadrillées, puis limbe ajusté par gradient.
 * Une référence = un iris : aucun atome d'une famille n'est greffé sur une autre. Construites avec les systèmes en place (`iris.layers`, `iris.detail` dont `flower` + `whorl`, `motifs`, `embers`, `facets`, `bottomGlow`, `highlights.list`, `pupilStyle`) ; la richesse vient de la variation DANS la famille.
 */
export const PHOTO4_IRIS_FAMILIES = ['forget-me-not', 'sakura', 'camellia', 'sun-flare', 'full-moon', 'galaxy-lime', 'scallop-bloom', 'crimson-star', 'molten-core', 'wheel', 'sun-medallion', 'frost-sparkle', 'amber-lantern'] as const;
export type Photo4IrisFamily = (typeof PHOTO4_IRIS_FAMILIES)[number];
type Tri = readonly [string, string, string];
/** Référence → couleurs mesurées (quartile sombre / clair par bande 0,125 · 0,458 · 0,875) et aspect du limbe ; `vivid` = 20 % de plus grand S × V par bande. */
export const PHOTO4_IRIS_MEASURES: Record<Photo4IrisFamily, { readonly ref: string; readonly irisAspect: number; readonly dark: Tri; readonly bright: Tri; readonly vivid: Tri }> = {
  'forget-me-not': { ref: '30', irisAspect: 0.947, dark: ['#253d56', '#518aac', '#122042'], bright: ['#a2b9c7', '#cbdae2', '#81b2cc'], vivid: ['#508ca9', '#5293b9', '#4d99c2'] },
  sakura: { ref: '33', irisAspect: 0.836, dark: ['#a53a4e', '#492836', '#110b18'], bright: ['#e0888e', '#e2acad', '#e387b1'], vivid: ['#c85466', '#de8683', '#ad1c85'] },
  camellia: { ref: '34', irisAspect: 0.873, dark: ['#2e1040', '#367394', '#141928'], bright: ['#d260c3', '#78ecf8', '#5aa0b1'], vivid: ['#bf42a9', '#64e6f2', '#59bac6'] },
  'sun-flare': { ref: '36a', irisAspect: 0.832, dark: ['#d31e03', '#44191c', '#170807'], bright: ['#fb4b03', '#e89a39', '#cba938'], vivid: ['#fb4a02', '#ed680a', '#d09e11'] },
  'full-moon': { ref: '36b', irisAspect: 0.876, dark: ['#a0a6c0', '#363c55', '#0d080b'], bright: ['#c7c8d1', '#ceccd5', '#bec8c5'], vivid: ['#9fa7c2', '#535e7b', '#758ba3'] },
  'galaxy-lime': { ref: '36c', irisAspect: 0.9, dark: ['#06342b', '#0e0a0d', '#151321'], bright: ['#115d42', '#b1c6a1', '#b5c4c5'], vivid: ['#1d7247', '#79b254', '#4f7966'] },
  'scallop-bloom': { ref: '37', irisAspect: 1.164, dark: ['#28354c', '#3e6074', '#506f78'], bright: ['#d2c9be', '#bbe2c2', '#e0c7ab'], vivid: ['#444e5f', '#5e9c97', '#c1bd96'] },
  'crimson-star': { ref: '38', irisAspect: 0.769, dark: ['#a71d25', '#951621', '#291a2b'], bright: ['#8a868d', '#89979f', '#ccc9ca'], vivid: ['#b11219', '#bc0e15', '#6e485d'] },
  'molten-core': { ref: '40', irisAspect: 0.907, dark: ['#891203', '#ba170a', '#3b0a08'], bright: ['#df5a3c', '#f2d095', '#ea8b6c'], vivid: ['#df220e', '#de2715', '#e62d17'] },
  wheel: { ref: '42a', irisAspect: 1.036, dark: ['#4d5055', '#171a1f', '#1b1c72'], bright: ['#a4a8ac', '#afb2b7', '#3c3349'], vivid: ['#adb0b5', '#878a8f', '#1714a1'] },
  'sun-medallion': { ref: '42c', irisAspect: 0.981, dark: ['#dfae3e', '#566a6f', '#464a5e'], bright: ['#f5c844', '#9bc2b4', '#9ebaca'], vivid: ['#facf47', '#9fc5b4', '#46bff2'] },
  'frost-sparkle': { ref: '43', irisAspect: 0.708, dark: ['#154599', '#1e4898', '#11194e'], bright: ['#2b66b9', '#6dacdb', '#6692d6'], vivid: ['#2c6fc5', '#3174c5', '#2c6cb6'] },
  'amber-lantern': { ref: '46', irisAspect: 1.087, dark: ['#c6926e', '#be763f', '#513c31'], bright: ['#f9f280', '#f9ec78', '#f4d877'], vivid: ['#f1c856', '#f1b03f', '#e7b14d'] },
};
type Highlights = NonNullable<NonNullable<EyeInput['highlights']>['list']>;
type Detail = NonNullable<NonNullable<EyeInput['iris']>['detail']>;
type Layers = NonNullable<NonNullable<EyeInput['iris']>['layers']>;
const stops = (a: string, b: string, c: string): readonly { offset: number; color: string }[] => [{ offset: 0, color: a }, { offset: 0.55, color: b }, { offset: 1, color: c }];
const r2 = (n: number): number => Math.round(n * 100) / 100;
/** Reflet rond ancré à l'iris. */
const dab = (x: number, y: number, size: number, opacity = 0.9, o: Record<string, unknown> = {}): Highlights[number] => ({ kind: 'reflection', anchor: 'iris', x, y, size, opacity, confine: 'iris', role: 'primary', softness: size > 0.15 ? 0.35 : 0.1, ...o }) as Highlights[number];
/** Étoile (taille ≤ 0,72 : au-delà resvg panique, voir passe 49). */
const star = (x: number, y: number, size: number, o: Record<string, unknown> = {}): Highlights[number] => ({ shape: 'sparkle', anchor: 'iris', x, y, size, intensity: 0.3, softness: 0.2, confine: 'iris', ...o }) as Highlights[number];
const NO_PUPIL = { visible: false } as const;
type Motif = NonNullable<Detail['motifs']>[number];
/** Croissant de lumière réfléchie en bas de l'iris. */
const light = (fill: string, rho: number, width: number, span: number, opacity: number): Motif => ({ kind: 'crescent', rho, width, span, angle: 90, fill, opacity });
/** Scintillements à 4 branches. */
const twinkles = (count: number, rho: number, spread: number, size: number, fill: string): Motif => ({ kind: 'beads', count, rho, spread, size, elong: 1, taper: 0, points: 4, jitter: 0.6, twist: 0, fill, opacity: 0.95 });
/** Poussière : points ronds fins. */
const motes = (count: number, fill: string, rho = 0.55, spread = 0.38): Motif => ({ kind: 'beads', count, rho, spread, size: 0.013, elong: 1, taper: 0, jitter: 0.7, twist: 0, fill, opacity: 0.85 });
const solid = (color: string): { type: 'solid'; color: string } => ({ type: 'solid', color });

export function photoIrisFamily4(f: Photo4IrisFamily, rnd: () => number): PhotoIris {
  return { ...buildPhotoIris4(f, rnd), chroma: IRIS_CHROMA[f] ?? null };
}

function buildPhotoIris4(f: Photo4IrisFamily, rnd: () => number): PhotoIris {
  const M = PHOTO4_IRIS_MEASURES[f]; const [dC, dM, dL] = M.dark; const [bC, bM] = M.bright; const [vC, vM, vL] = M.vivid;
  const j = (v: number, s: number): number => v + (rnd() - 0.5) * 2 * s; const pick = <T,>(xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]!;
  const pup = (size: number): PhotoIris['pupil'] => ({ shape: 'round', size, squash: 0 });
  const base = (a: string, b: string, c: string, extra: Partial<PhotoIris> = {}): Pick<PhotoIris, 'irisAspect' | 'base'> & Partial<PhotoIris> => ({ base: stops(a, b, c), irisAspect: M.irisAspect, ...extra });
  const det = (o: Record<string, unknown>): Detail => ({ density: 0.2, fibreFlatten: 1, contrast: 0.3, collarette: null, innerZone: null, crypts: 0, ...o }) as Detail;
  switch (f) {
    case 'forget-me-not': {   // 30 : 5 pétales bleu glacé STRIÉS et ombrés, cœur marine à éclat, liseré profond, haut sous l'ombre de la paupière
      const tint = pick(['#b9dcf2', '#a9d0ea', '#c6e2f4', '#b0d8ee']);
      return { ...base(vC, vM, dL), layers: [{ color: dL, mask: 'ring', inner: 0.78, outer: 1, feather: 0.2, opacity: 0.9 }] as Layers,
        highlights: [dab(r2(j(-0.38, 0.05)), r2(j(-0.42, 0.05)), 0.14, 0.95), dab(r2(j(0.36, 0.05)), r2(j(0.5, 0.05)), 0.07, 0.85), star(r2(j(0.04, 0.04)), r2(j(0.02, 0.04)), 0.09, { points: 4, tint: '#bfeaff' })],
        detail: det({ grain: [{ count: 130, size: 0.0075, spread: 0.85, zone: 'all', tone: 'light', delta: 0.8, opacity: 0.85, soft: 0.1, ragged: 0, cluster: 0.45, color: '#f4fbff' }, { count: 60, size: 0.007, spread: 0.6, zone: 'rim', tone: 'dark', delta: 0.5, opacity: 0.6, soft: 0, ragged: 0, cluster: 0.3, color: null }], density: 0.35, contrast: 0.5, topShade: 0.85, flower: { count: 5, reach: r2(j(0.9, 0.03)), innerRho: 0.13, width: r2(j(1.12, 0.06)), notch: 0.1, vein: r2(j(0.5, 0.1)), rim: 0.7, gap: 0.6, tint, twist: r2(j(0, 14)), irregularity: 0.35, stamens: 0, core: '#0d1e34', coreSize: 0.13, opacity: 0.93, striae: pick([5, 7]), shade: r2(j(0.85, 0.08)), gloss: r2(j(0.8, 0.1)) }, motifs: [light('#e6f7ff', 0.84, 0.09, 140, 0.75), twinkles(pick([9, 11, 13]), 0.66, 0.26, 0.04, '#ffffff'), motes(pick([30, 40]), '#dff3ff')], bottomGlow: { color: '#d8f2ff', strength: 0.5 }, sparkles: pick([6, 8, 10]), limbal: { width: 0.2, strength: 0.95 } }),
        pupil: pup(0.14), limbalRing: 0.7, fibers: 20, glow: { color: '#bfe3ff', strength: 0.2 }, lift: 0.15, vibrance: 0.2 };
    }
    case 'sakura': {   // 33 : cerisier : pétales roses veinés de magenta, fond rose clair (sans trous sombres), étamines, bas pourpre
      const tint = pick(['#f9c9d4', '#f7bfce', '#fbd3dc']);
      return { ...base(bC, bM, vL), layers: [{ color: vL, mask: 'ring', inner: 0.86, outer: 1, feather: 0.15, opacity: 0.9 }] as Layers,
        highlights: [dab(r2(j(-0.1, 0.06)), r2(j(-0.62, 0.04)), 0.3, 0.85, { shape: 'ellipse', aspect: 0.5 }), dab(0.55, 0.6, 0.07, 0.9)],
        detail: det({ grain: [{ count: 110, size: 0.009, spread: 0.8, zone: 'all', tone: 'dark', delta: 0.3, opacity: 0.55, soft: 0.3, ragged: 0.3, cluster: 0.6, color: '#c8416e' }, { count: 50, size: 0.008, spread: 0.7, zone: 'all', tone: 'light', delta: 0.8, opacity: 0.9, soft: 0, ragged: 0, cluster: 0.3, color: '#ffffff' }], density: 0.2, topShade: 0.85, flower: { count: 5, reach: r2(j(0.9, 0.03)), innerRho: 0.11, width: r2(j(1.04, 0.05)), notch: r2(j(0.9, 0.08)), vein: r2(j(0.3, 0.1)), rim: 0.55, gap: 0.12, tint, twist: r2(j(0, 12)), irregularity: 0.2, stamens: pick([8, 10, 12]), core: '#d4477a', coreSize: 0.075, opacity: 0.97, striae: pick([7, 9]), shade: r2(j(0.55, 0.08)), gloss: r2(j(0.55, 0.08)) }, motifs: [light('#ffc4dd', 0.86, 0.08, 130, 0.8), twinkles(pick([4, 6]), 0.7, 0.2, 0.035, '#ffffff')] }),
        pupil: pup(0.12), pupilStyle: { fill: solid('#8c1f4f') }, limbalRing: 0.35, fibers: 0, glow: { color: '#ffd5e0', strength: 0.15 }, lift: 0.2, vibrance: 0.15 };
    }
    case 'camellia': {   // 34 : camélia turquoise profond : deux corolles qui s'ombrent, pompon magenta en volume, reflet carré
      const tint = pick(['#1f93b4', '#2586ae', '#2a9fbc']);
      return { ...base(dM, vM, dL), layers: [{ color: dL, mask: 'ring', inner: 0.76, outer: 1, feather: 0.2, opacity: 0.95 }] as Layers,
        highlights: [dab(r2(j(-0.2, 0.05)), r2(j(-0.6, 0.04)), 0.13, 0.95, { shape: 'diamond', rotationDeg: 45, aspect: 1, softness: 0.05 }), dab(0.5, 0.58, 0.06, 0.9)],
        detail: det({ grain: [{ count: 60, size: 0.008, spread: 0.85, zone: 'all', tone: 'light', delta: 0.75, opacity: 0.85, soft: 0.2, ragged: 0, cluster: 0.4, color: '#d8fbff' }], density: 0.3, topShade: 0.95, flower: { count: pick([5, 6, 6]), reach: r2(j(0.9, 0.03)), innerRho: 0.16, width: 1.3, notch: 0, vein: r2(j(0.2, 0.08)), rim: 0.85, gap: 0.6, tint, twist: r2(j(0, 14)), irregularity: 0.35, stamens: 0, core: '#8a1f86', coreSize: r2(j(0.15, 0.015)), opacity: 0.97, striae: pick([2, 3]), shade: 0.9, gloss: r2(j(0.7, 0.1)), whorl: { reach: r2(j(0.62, 0.05)), tint: '#3fbfd4', opacity: 0.95 } },
          motifs: [{ kind: 'beads', count: pick([18, 22, 26]), rho: 0.12, spread: 0.07, size: r2(j(0.028, 0.004)), elong: 1, taper: 0, jitter: 0.5, twist: 0, fill: '#e65ad2', opacity: 0.95, shade: 0.8 }, light('#b9fbff', 0.83, 0.1, 150, 0.7), twinkles(pick([3, 4, 5]), 0.68, 0.2, 0.035, '#ffffff')], bottomGlow: { color: '#8ff4ff', strength: 0.45 }, limbal: { width: 0.2, strength: 0.95 } }),
        pupil: pup(0.1), pupilStyle: NO_PUPIL, limbalRing: 0.7, fibers: 0, glow: { color: '#a8f2ff', strength: 0.2 }, lift: 0.12, vibrance: 0.25, centered: true };
    }
    case 'sun-flare': {   // 36a : haut rouge-orange, bas jaune-vert, éclats radiaux fins
      return { ...base(vC, vM, dL), layers: [{ color: dL, mask: 'ring', inner: 0.85, outer: 1, feather: 0.2, opacity: 0.85 }] as Layers,
        highlights: [dab(r2(j(-0.12, 0.05)), -0.55, 0.36, 0.6, { shape: 'ellipse', aspect: 0.32 }), dab(0.4, -0.25, 0.07, 0.7)],
        detail: det({ filaments: [{ count: 150, from: 0.3, to: 0.92, width: 0.008, curl: 0, clump: 0.65, light: 0.85, delta: 0.5, branch: 0, opacity: 0.6, color: null }], grain: [{ count: 30, size: 0.009, spread: 0.8, zone: 'lower', tone: 'light', delta: 0.8, opacity: 0.9, soft: 0.3, ragged: 0, cluster: 0.3, color: '#fffbd0' }], density: 0, contrast: r2(j(0.12, 0.03)), bottomGlow: { color: '#f6e84a', strength: r2(j(0.85, 0.08)) }, topShade: 0.45, motifs: [
          { kind: 'rosette', petals: 0, inner: 0, outer: r2(j(0.3, 0.02)), sharp: 1, twist: 0, fill: '#c42a04', opacity: 0.55, shade: 0.6 }, light('#fff27a', 0.72, 0.2, 165, 0.85), light('#fffbe0', 0.86, 0.06, 110, 0.9),
          { kind: 'beads', count: pick([10, 12]), rho: 0.5, spread: 0.06, size: 0.028, elong: 3, taper: 0.9, jitter: 0.3, twist: r2(j(0, 15)), fill: '#ffd23a', opacity: 0.7 }, twinkles(pick([4, 6]), 0.68, 0.2, 0.04, '#fff6c0')] }),
        pupil: pup(0.2), pupilStyle: NO_PUPIL, limbalRing: 0.5, fibers: pick([16, 24]), glow: { color: '#ffd35a', strength: 0.25 }, lift: 0.25, vibrance: 0.25, centered: true };
    }
    case 'full-moon': {   // 36b : LUNE — globe éclairé, mers sombres irrégulières, lueur basse, ciel étoilé au bord, aucune pupille
      return { ...base(bC, bM, dL), layers: [{ color: dM, mask: 'ring', inner: 0.7, outer: 1, feather: 0.2, opacity: r2(j(0.92, 0.05)) }, { color: dL, mask: 'ring', inner: 0.9, outer: 1, feather: 0.15, opacity: 0.95 }] as Layers,
        highlights: [dab(r2(j(-0.32, 0.04)), -0.46, 0.2, 0.7, { shape: 'ellipse', aspect: 0.5 }), star(0.56, 0.42, 0.12, { points: 4, tint: '#ffffff' })],
        detail: det({ grain: [{ count: 36, size: 0.055, spread: 0.85, zone: 'all', tone: 'dark', delta: 0.35, opacity: 0.6, soft: 0.6, ragged: 0.75, cluster: 0.65, color: '#5a6488' }, { count: 110, size: 0.01, spread: 0.8, zone: 'all', tone: 'mix', delta: 0.45, opacity: 0.7, soft: 0.2, ragged: 0.5, cluster: 0.6, color: null }], density: 0.1, contrast: 0.2, topShade: 0.35, motifs: [
          { kind: 'rosette', petals: 0, inner: 0, outer: 0.72, sharp: 1, twist: 0, fill: '#c3cbdd', stroke: null, strokeWidth: 0.018, opacity: 0.55, shade: 0.75 },
          { kind: 'beads', count: pick([3, 4, 5]), rho: 0.42, spread: 0.1, size: r2(j(0.12, 0.012)), elong: r2(j(1.3, 0.15)), taper: 0.3, jitter: 0.55, twist: r2(j(0, 60)), fill: '#57607f', opacity: 0.62 },
          { kind: 'beads', count: pick([9, 11, 13]), rho: 0.45, spread: 0.2, size: 0.035, elong: 1.1, taper: 0, jitter: 0.8, twist: 20, fill: '#4a5272', opacity: 0.7 },
          light('#f4f8ff', 0.66, 0.16, 170, 0.8), motes(pick([28, 36, 44]), '#ffffff', 0.88, 0.09)] }),
        pupil: pup(0.1), pupilStyle: NO_PUPIL, limbalRing: 0.5, fibers: 0, glow: { color: '#cfdcff', strength: 0.15 }, lift: 0.1, vibrance: 0, centered: true };
    }
    case 'galaxy-lime': {   // 36c : haut noir semé de points, bas vert-jaune lumineux, poussière d'étoiles
      return { ...base(vM, dC, dL), layers: [] as Layers,
        highlights: [dab(r2(j(-0.2, 0.05)), -0.55, 0.22, 0.65, { shape: 'ellipse', aspect: 0.4 }), star(r2(j(0.4, 0.1)), r2(j(-0.2, 0.1)), 0.1, { points: 4, tint: '#e8ffd0' })],
        detail: det({ grain: [{ count: 10, size: 0.13, spread: 0.6, zone: 'upper', tone: 'light', delta: 0.3, opacity: 0.3, soft: 1, ragged: 0.6, cluster: 0.4, color: '#31589c' }, { count: 180, size: 0.0075, spread: 0.95, zone: 'all', tone: 'light', delta: 0.8, opacity: 0.95, soft: 0.1, ragged: 0, cluster: 0.45, color: '#f2ffe8' }, { count: 40, size: 0.02, spread: 0.7, zone: 'lower', tone: 'dark', delta: 0.45, opacity: 0.6, soft: 0.4, ragged: 0.7, cluster: 0.6, color: null }], density: 0, contrast: 0.08, bottomGlow: { color: '#b6e05a', strength: r2(j(0.6, 0.08)) }, topShade: 0.95, motifs: [light('#c9ee55', 0.64, 0.24, 175, 0.45), light('#f2ffb8', 0.78, 0.07, 120, 0.55), motes(pick([30, 40, 50]), '#ffffff'), twinkles(pick([6, 8]), 0.6, 0.28, 0.045, '#e8ffd0')] }),
        pupil: { shape: 'round', size: 0.2, squash: 0 }, limbalRing: 0.4, fibers: 0, glow: { color: '#c8ff70', strength: 0.3 }, lift: 0.2, vibrance: 0.25 };
    }
    case 'scallop-bloom': {   // 37 : liseré doré festonné, dégradé nuit → menthe, quatre-feuilles sombre autour d'une pupille crème
      const gold = pick(['#e0c7ab', '#d9b878', '#e6cf9a']);
      return { ...base(bM, vM, dC), layers: [] as Layers,
        highlights: [dab(r2(j(-0.3, 0.05)), -0.5, 0.12, 0.75), dab(0.4, 0.45, 0.06, 0.7)],
        detail: det({ density: 0.1, bottomGlow: { color: '#d2f5d8', strength: 0.8 }, topShade: 0.6, motifs: [light('#eafff0', 0.74, 0.1, 140, 0.7), { kind: 'rosette', petals: pick([5, 6]), inner: 0.5, outer: 0.72, sharp: 0.55, twist: 20, fill: '#9ad7bf', stroke: null, strokeWidth: 0.02, opacity: 0.4 }, { kind: 'rosette', petals: pick([5, 6]), inner: 0.2, outer: r2(j(0.42, 0.025)), sharp: 0.5, twist: 30, fill: '#1b2a45', stroke: null, strokeWidth: 0.02, opacity: 0.95 }] }),
        pupil: { shape: 'round', size: 0.1, squash: 0 }, pupilStyle: { fill: solid('#f2e8d0') }, contour: { lobes: pick([6, 7, 8]), depth: r2(j(0.11, 0.015)), twist: 0, rim: gold }, limbalRing: 0, fibers: 0, glow: { color: '#d2f5d8', strength: 0.1 }, lift: 0.1, vibrance: 0.1, centered: true };
    }
    case 'crimson-star': {   // 38 : haut rouge-violet, bas turquoise, pupille en étoile rouge à 4 branches concaves
      const red = pick(['#f0141c', '#e8202a', '#ff2a35']);
      return { ...base(vM, dM, dL), layers: [] as Layers,
        highlights: [dab(r2(j(-0.4, 0.06)), -0.45, 0.1, 0.75)],
        detail: det({ grain: [{ count: 40, size: 0.01, spread: 0.7, zone: 'lower', tone: 'light', delta: 0.4, opacity: 0.55, soft: 0.5, ragged: 0.3, cluster: 0.4, color: null }], density: 0, contrast: 0, bottomGlow: { color: '#89c7c4', strength: 0.7 }, topShade: 0.6, motifs: [light('#c4ecea', 0.78, 0.1, 140, 0.75)] }),
        pupil: { shape: 'star', size: r2(j(0.62, 0.04)), squash: 0 }, pupilStyle: { fill: solid(red), lobes: { count: 4, inner: 0.22, rounding: 0, curve: -0.5 }, depth: { rim: '#ff8a8a', rimWidth: 0.1, rimOpacity: 0.5 } }, limbalRing: 0.5, fibers: 0, glow: null, lift: 0.1, vibrance: 0.2 };
    }
    case 'molten-core': {   // 40 : bague rouge sombre, centre jaune-blanc éclaté, rayons clairs, braises, pupille rouge
      return { ...base('#fff4b0', bM, dL), layers: [{ color: '#fff0a0', mask: 'ring', inner: 0.1, outer: 0.55, feather: 0.5, opacity: 0.85, glow: 0.4 }] as Layers,
        highlights: [dab(r2(j(-0.3, 0.06)), r2(j(-0.55, 0.05)), 0.28, 0.65, { shape: 'ellipse', aspect: 0.35, rotationDeg: -20 }), dab(0.1, -0.2, 0.06, 0.9)],
        detail: det({ filaments: [{ count: 46, from: 0.28, to: 0.99, width: 0.0075, curl: 0.15, clump: 0.6, light: 1, delta: 0.8, branch: 0, opacity: 0.85, color: '#fff3e6' }], grain: [{ count: 18, size: 0.12, spread: 0.7, zone: 'upper', tone: 'dark', delta: 0.6, opacity: 0.75, soft: 0.6, ragged: 0.9, cluster: 0.6, color: '#5c0604' }, { count: 30, size: 0.06, spread: 0.95, zone: 'lower', tone: 'light', delta: 0.8, opacity: 0.85, soft: 0.3, ragged: 0.95, cluster: 0.75, color: '#fff6e4' }, { count: 110, size: 0.009, spread: 0.85, zone: 'all', tone: 'light', delta: 0.75, opacity: 0.9, soft: 0.1, ragged: 0, cluster: 0.45, color: null }], density: 1, contrast: 0.9, topShade: 0.85, limbal: { width: 0.22, strength: 0.95 }, collarette: { radius: 0.4, irregularity: 0.7, opacity: 0.4 }, accent: { color: '#ffe9a0', reach: 0.8, spikes: pick([36, 44, 48]), opacity: 0.45 }, embers: { count: pick([30, 40, 56]), ringRho: 0.6, spread: 0.3, size: 0.018, streak: 0.6, opacity: 0.85, color: '#ffd9a0', shape: 'lance', scatter: 0.4 }, motifs: [{ kind: 'beads', count: pick([9, 11, 13]), rho: 0.66, spread: 0.08, size: r2(j(0.075, 0.01)), elong: 2.4, taper: 0.9, wave: 0.9, jitter: 0.35, twist: r2(j(0, 30)), fill: '#ffb347', opacity: 0.8 }, light('#fff3c4', 0.82, 0.09, 150, 0.85), twinkles(pick([5, 7]), 0.55, 0.3, 0.045, '#fff6d8')] }),
        pupil: { shape: 'round', size: r2(j(0.27, 0.02)), squash: 0 }, pupilStyle: { fill: solid('#b3140a'), depth: { rim: '#ff9a70', rimWidth: 0.1, rimOpacity: 0.5 } }, limbalRing: 0.6, fibers: 120, glow: { color: '#ffcf70', strength: 0.35 }, lift: 0.3, vibrance: 0.3 };
    }
    case 'wheel': {   // 42a : ROUE — pneu bleu nuit, jante argent en volume, évidements entre les branches, moyeu à boulons ; aucune pupille
      const spokes = pick([6, 6, 5]); const tw = r2(j(0, 25));
      return { ...base(bC, bM, dL), layers: [{ color: '#17181f', mask: 'ring', inner: 0.74, outer: 1, feather: 0.05, opacity: 0.95 }, { color: '#15171c', mask: 'ring', inner: 0, outer: 0.76, feather: 0.03, opacity: 0.98 }] as Layers,
        highlights: [dab(-0.34, -0.48, 0.08, 0.75)],
        detail: det({ density: 0, contrast: 0, topShade: 0.3, motifs: [
          { kind: 'rosette', petals: 0, inner: 0, outer: 0.68, sharp: 1, twist: 0, fill: '#c6cad2', stroke: '#eef1f6', strokeWidth: 0.045, opacity: 1, shade: 0.8 },
          { kind: 'beads', shape: 'wedge', count: spokes, rho: 0.39, spread: 0, size: r2(j(spokes === 5 ? 0.172 : 0.148, 0.004)), elong: 1.15, taper: -0.45, jitter: 0, twist: tw, fill: '#14171e', opacity: 1 },
          { kind: 'rosette', petals: 0, inner: 0, outer: 0.21, sharp: 1, twist: 0, fill: '#d0d4db', stroke: '#565a63', strokeWidth: 0.022, opacity: 1, shade: 0.9 },
          { kind: 'beads', count: spokes, rho: 0.125, spread: 0, size: 0.028, elong: 1, taper: 0, jitter: 0, twist: r2(tw + 180 / spokes), fill: '#33363d', opacity: 1 },
          { kind: 'crescent', rho: 0.85, width: 0.1, span: 150, angle: 90, fill: '#2a2fd0', opacity: 0.95 }] }),
        pupil: pup(0.1), pupilStyle: NO_PUPIL, limbalRing: 0.4, fibers: 0, glow: null, lift: 0, vibrance: 0, centered: true };
    }
    case 'sun-medallion': {   // 42c : SOLEIL — ciel bleu, boule d'or en volume, huit flammes détachées, liseré rouge et blanc ; aucune pupille
      const gold = pick(['#f5c844', '#f2b630', '#f7d25a']); const rays = pick([8, 8, 9]);
      return { ...base('#8fd8f6', '#5cb6e8', vC), layers: [{ color: '#62bcec', mask: 'ring', inner: 0, outer: 0.86, feather: 0.1, opacity: 0.95 }, { color: '#f2f4f6', mask: 'ring', inner: 0.86, outer: 0.92, feather: 0.02, opacity: 0.95 }, { color: '#a8453f', mask: 'ring', inner: 0.92, outer: 1, feather: 0.05, opacity: 0.95 }] as Layers,
        highlights: [dab(-0.5, -0.4, 0.1, 0.8, { shape: 'ellipse', aspect: 0.5 }), dab(0.5, 0.52, 0.06, 0.7)],
        detail: det({ grain: [{ count: 14, size: 0.09, spread: 0.6, zone: 'all', tone: 'light', delta: 0.5, opacity: 0.4, soft: 0.8, ragged: 0.6, cluster: 0.3, color: '#bfeaff' }, { count: 40, size: 0.009, spread: 0.7, zone: 'all', tone: 'dark', delta: 0.3, opacity: 0.55, soft: 0, ragged: 0, cluster: 0.3, color: null }], density: 0, contrast: 0, topShade: 0.25, motifs: [
          { kind: 'beads', count: rays, rho: 0.56, spread: 0, size: r2(0.1), elong: 2.4, taper: 0.95, wave: 0.8, jitter: 0, twist: 9, fill: '#b5621a', opacity: 0.95 },
          { kind: 'beads', count: rays, rho: 0.56, spread: 0, size: 0.08, elong: 2.4, taper: 0.95, wave: 0.8, jitter: 0, twist: 9, fill: gold, opacity: 1, shade: 0.8 },
          { kind: 'rosette', petals: 0, inner: 0, outer: r2(j(0.29, 0.015)), sharp: 1, twist: 0, fill: gold, stroke: '#b56a14', strokeWidth: 0.022, opacity: 1, shade: 1 }] }),
        pupil: pup(0.1), pupilStyle: NO_PUPIL, limbalRing: 0.2, fibers: 0, glow: null, lift: 0.1, vibrance: 0.15, centered: true };
    }
    case 'frost-sparkle': {   // 43 : bleu profond semé de milliers de points clairs, fibres radiales fines, étincelles
      return { ...base(bM, vM, dL), layers: [] as Layers,
        highlights: [star(r2(j(-0.3, 0.08)), r2(j(-0.3, 0.08)), 0.12, { points: 4, tint: '#d8ecff', intensity: 0.4 }), dab(0.35, 0.3, 0.04, 0.7)],
        detail: det({ grain: [{ count: 520, size: 0.0065, spread: 0.85, zone: 'all', tone: 'light', delta: 0.75, opacity: 0.85, soft: 0.1, ragged: 0, cluster: 0.65, color: '#c4eaff' }, { count: 120, size: 0.02, spread: 0.7, zone: 'all', tone: 'dark', delta: 0.45, opacity: 0.6, soft: 0.4, ragged: 0.6, cluster: 0.5, color: null }], density: 0, contrast: 0.2, motifs: [motes(64, '#cfeaff'), motes(pick([40, 52]), '#8fd4ff', 0.62, 0.3), twinkles(pick([14, 18, 22]), 0.56, 0.34, r2(j(0.045, 0.006)), '#ffffff'), twinkles(pick([4, 6]), 0.5, 0.25, 0.085, '#e4f4ff'), light('#bfe6ff', 0.78, 0.14, 160, 0.55)] }),
        pupil: pup(0.1), limbalRing: 0.45, fibers: 16, glow: { color: '#7fb8ff', strength: 0.35 }, lift: 0.25, vibrance: 0.3 };
    }
    case 'amber-lantern': {   // 46 : ambre doré à facettes, cœur brûlé, reflets en bandes ; pupille discrète
      return { ...base(bC, vM, dM), layers: [{ color: dM, mask: 'ring', inner: 0.75, outer: 1, feather: 0.3, opacity: 0.8 }, { color: '#fff6a0', mask: 'ring', inner: 0.1, outer: 0.5, feather: 0.5, opacity: 0.8, glow: 0.5 }] as Layers,
        highlights: [dab(0, r2(j(-0.62, 0.03)), 0.32, 0.65, { shape: 'ellipse', aspect: 0.3 }), star(0, r2(j(0.62, 0.03)), 0.4, { points: 4, tint: '#fff2b0', intensity: 0.5, softness: 0.3 })],
        detail: det({ grain: [{ count: 70, size: 0.014, spread: 0.9, zone: 'all', tone: 'light', delta: 0.75, opacity: 0.8, soft: 0.7, ragged: 0.3, cluster: 0.55, color: '#fffbe0' }], density: 0.6, contrast: 0.6, facets: { count: pick([14, 18, 22]), rings: 2, contrast: 0.5, dispersion: 0, rays: 8, cut: r2(j(0.5, 0.1)), shard: 0.2, dust: 0, depth: 0, lit: '#fff2a0' }, sparkles: 10, bottomGlow: { color: '#ffef8a', strength: 0.8 }, motifs: [{ kind: 'beads', count: pick([14, 16, 18]), rho: 0.5, spread: 0.04, size: 0.035, elong: 3, taper: 0.7, jitter: 0.35, twist: r2(j(0, 20)), fill: '#fff6c0', opacity: 0.75 }, { kind: 'rosette', petals: 0, inner: 0, outer: 0.73, sharp: 1, twist: 0, fill: null, stroke: '#fff1a8', strokeWidth: 0.022, opacity: 0.8 }, light('#fffbe0', 0.82, 0.1, 150, 0.85), twinkles(pick([7, 9]), 0.56, 0.3, 0.05, '#ffffff'), motes(pick([30, 40]), '#fff6c0')] }),
        pupil: { shape: 'round', size: 0.12, squash: 0 }, pupilStyle: { fill: solid('#c8773a') }, limbalRing: 0.4, fibers: 60, glow: { color: '#ffe9a0', strength: 0.5 }, lift: 0.3, vibrance: 0.2 };
    }
  }
}
