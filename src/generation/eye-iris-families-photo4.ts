import type { EyeInput } from './random-eye-helpers';
import type { PhotoIris } from './eye-iris-families-photo';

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
const solid = (color: string): { type: 'solid'; color: string } => ({ type: 'solid', color });

export function photoIrisFamily4(f: Photo4IrisFamily, rnd: () => number): PhotoIris {
  const M = PHOTO4_IRIS_MEASURES[f]; const [dC, dM, dL] = M.dark; const [bC, bM] = M.bright; const [vC, vM, vL] = M.vivid;
  const j = (v: number, s: number): number => v + (rnd() - 0.5) * 2 * s; const pick = <T,>(xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]!;
  const pup = (size: number): PhotoIris['pupil'] => ({ shape: 'round', size, squash: 0 });
  const base = (a: string, b: string, c: string, extra: Partial<PhotoIris> = {}): Pick<PhotoIris, 'irisAspect' | 'base'> & Partial<PhotoIris> => ({ base: stops(a, b, c), irisAspect: M.irisAspect, ...extra });
  const det = (o: Record<string, unknown>): Detail => ({ density: 0.2, fibreFlatten: 1, contrast: 0.3, collarette: null, innerZone: null, crypts: 0, ...o }) as Detail;
  switch (f) {
    case 'forget-me-not': {   // 30 : 5 pétales veinés bleu glacé sur fond marine, cœur étoilé sombre, petites étincelles
      const tint = pick(['#cbdae2', '#bcd3e8', '#dfe6ef', '#b4cfe6']);
      return { ...base(vC, vM, dL), layers: [{ color: dL, mask: 'ring', inner: 0.8, outer: 1, feather: 0.2, opacity: 0.85 }, { color: dC, mask: 'ring', inner: 0.05, outer: 0.2, feather: 0.4, opacity: 0.8 }] as Layers,
        highlights: [dab(r2(j(-0.38, 0.05)), r2(j(0.46, 0.05)), 0.08, 0.8), star(r2(j(0.2, 0.08)), r2(j(0.5, 0.06)), 0.1, { points: 4, tint: '#e8f6ff' })],
        detail: det({ density: 0.25, flower: { count: 5, reach: r2(j(0.84, 0.04)), innerRho: 0.12, width: r2(j(1.05, 0.08)), notch: 0.15, vein: r2(j(0.7, 0.1)), rim: 0.35, gap: 0.85, tint, twist: r2(j(0, 14)), irregularity: 0.3, stamens: 0, core: '#0d1e34', coreSize: 0.08, opacity: 0.95 }, sparkles: pick([4, 6, 8]), limbal: { width: 0.25, strength: 0.9 } }),
        pupil: pup(0.12), limbalRing: 0.6, fibers: 20, glow: { color: '#bfe3ff', strength: 0.2 }, lift: 0.15, vibrance: 0.1 };
    }
    case 'sakura': {   // 33 : cerisier rose, pétales échancrés blanc-rose, couronne d'étamines, cœur clair
      const tint = pick(['#fbe3e6', '#f9d9de', '#fff0f0']);
      return { ...base(bC, bM, dL), layers: [{ color: dM, mask: 'ring', inner: 0.8, outer: 1, feather: 0.25, opacity: 0.5 }] as Layers,
        highlights: [dab(r2(j(-0.1, 0.06)), r2(j(-0.6, 0.04)), 0.3, 0.6, { shape: 'ellipse', aspect: 0.55 }), dab(0.55, 0.62, 0.06, 0.85)],
        detail: det({ density: 0.2, flower: { count: 5, reach: r2(j(0.86, 0.04)), innerRho: 0.14, width: r2(j(1.0, 0.06)), notch: r2(j(0.85, 0.1)), vein: r2(j(0.35, 0.1)), rim: 0.3, gap: 0.55, tint, twist: r2(j(0, 12)), irregularity: 0.2, stamens: pick([8, 10, 12]), core: '#f6efee', coreSize: 0.07, opacity: 0.97 } }),
        pupil: pup(0.14), limbalRing: 0.35, fibers: 0, glow: { color: '#ffd5e0', strength: 0.15 }, lift: 0.2, vibrance: 0.05 };
    }
    case 'camellia': {   // 34 : turquoise, pétales arrondis qui se recouvrent (2 couronnes), pompon magenta pointillé, reflet carré
      const tint = pick(['#64e6f2', '#59cfe6', '#72eef5']);
      return { ...base(bM, vM, dL), layers: [{ color: dL, mask: 'ring', inner: 0.78, outer: 1, feather: 0.2, opacity: 0.9 }, { color: dC, mask: 'ring', inner: 0.05, outer: 0.25, feather: 0.4, opacity: 0.7 }] as Layers,
        highlights: [dab(r2(j(-0.22, 0.05)), -0.55, 0.12, 0.7, { shape: 'diamond', rotationDeg: 0, aspect: 1, softness: 0.15 }), dab(0.52, 0.6, 0.05, 0.9)],
        detail: det({ density: 0.3, flower: { count: pick([5, 6, 6]), reach: r2(j(0.86, 0.03)), innerRho: 0.15, width: 1.3, notch: 0, vein: r2(j(0.2, 0.08)), rim: 0.6, gap: 0.5, tint, twist: r2(j(0, 14)), irregularity: 0.3, stamens: pick([8, 12, 16]), core: '#bf42a9', coreSize: r2(j(0.09, 0.015)), opacity: 0.97, whorl: { reach: r2(j(0.64, 0.05)), tint: '#8af3fa', opacity: 0.9 } }, limbal: { width: 0.2, strength: 0.9 } }),
        pupil: pup(0.13), limbalRing: 0.6, fibers: 0, glow: { color: '#a8f2ff', strength: 0.2 }, lift: 0.15, vibrance: 0.2 };
    }
    case 'sun-flare': {   // 36a : haut rouge-orange, bas jaune-vert, éclats radiaux fins
      return { ...base(vC, vM, dL), layers: [{ color: dM, mask: 'half', angleDeg: 0, gradient: 'radial', inner: 0.1, feather: 0.6, opacity: 0.6 }, { color: vL, mask: 'half', angleDeg: 180, gradient: 'radial', inner: 0.2, feather: 0.6, opacity: r2(j(0.7, 0.1)) }, { color: dL, mask: 'ring', inner: 0.85, outer: 1, feather: 0.2, opacity: 0.85 }] as Layers,
        highlights: [dab(r2(j(-0.12, 0.05)), -0.55, 0.36, 0.6, { shape: 'ellipse', aspect: 0.32 }), dab(0.4, -0.25, 0.07, 0.7)],
        detail: det({ density: 1, contrast: r2(j(0.85, 0.08)), collarette: { radius: 0.35, irregularity: 0.6, opacity: 0.3 }, bottomGlow: { color: '#e8d23a', strength: r2(j(0.6, 0.1)) }, topShade: 0.8, sparkles: pick([0, 4]) }),
        pupil: { shape: 'round', size: 0.2, squash: 0 }, pupilStyle: { fill: solid('#7a1708') }, limbalRing: 0.5, fibers: pick([100, 120]), glow: { color: '#ffd35a', strength: 0.25 }, lift: 0.25, vibrance: 0.25 };
    }
    case 'full-moon': {   // 36b : disque lunaire blanc-gris tacheté de cratères, bord de ciel nocturne étoilé, aucune pupille
      return { ...base(bC, bM, dL), layers: [{ color: dM, mask: 'ring', inner: 0.72, outer: 1, feather: 0.3, opacity: r2(j(0.8, 0.08)) }, { color: dL, mask: 'ring', inner: 0.92, outer: 1, feather: 0.15, opacity: 0.9 }] as Layers,
        highlights: [dab(-0.3, -0.45, 0.32, 0.55, { shape: 'ellipse', aspect: 0.6 }), star(0.5, 0.35, 0.1, { points: 4, tint: '#ffffff' })],
        detail: det({ density: 0.1, contrast: 0.2, motifs: [{ kind: 'beads', count: pick([7, 9, 11]), rho: 0.42, spread: 0.3, size: r2(j(0.085, 0.015)), elong: r2(j(1.2, 0.2)), taper: 0, jitter: 0.6, twist: r2(j(0, 60)), fill: '#4a5068', opacity: 0.55 }, { kind: 'beads', count: pick([24, 32, 40]), rho: 0.9, spread: 0.08, size: 0.012, elong: 1, taper: 0, jitter: 0.7, twist: 0, fill: '#ffffff', opacity: 0.9 }] }),
        pupil: pup(0.1), pupilStyle: NO_PUPIL, limbalRing: 0.4, fibers: 0, glow: null, lift: 0.1, vibrance: 0, centered: true };
    }
    case 'galaxy-lime': {   // 36c : haut noir semé de points, bas vert-jaune lumineux, poussière d'étoiles
      return { ...base(vM, dC, dL), layers: [{ color: dM, mask: 'half', angleDeg: 0, gradient: 'radial', inner: 0.05, feather: 0.5, opacity: 0.92 }, { color: vC, mask: 'half', angleDeg: 180, gradient: 'radial', inner: 0.1, feather: 0.6, opacity: 0.85 }] as Layers,
        highlights: [dab(r2(j(-0.2, 0.05)), -0.55, 0.22, 0.65, { shape: 'ellipse', aspect: 0.4 }), star(r2(j(0.4, 0.1)), r2(j(-0.2, 0.1)), 0.1, { points: 4, tint: '#e8ffd0' })],
        detail: det({ density: 0.6, contrast: 0.6, bottomGlow: { color: '#b6e05a', strength: r2(j(0.9, 0.08)) }, topShade: 0.7, motifs: [{ kind: 'beads', count: pick([30, 40, 50]), rho: 0.5, spread: 0.4, size: r2(j(0.014, 0.003)), elong: 1, taper: 0, jitter: 0.8, twist: 0, fill: '#ffffff', opacity: 0.9 }], sparkles: pick([6, 10]) }),
        pupil: { shape: 'round', size: 0.2, squash: 0 }, limbalRing: 0.4, fibers: 40, glow: { color: '#c8ff70', strength: 0.3 }, lift: 0.2, vibrance: 0.25 };
    }
    case 'scallop-bloom': {   // 37 : liseré doré festonné, dégradé nuit → menthe, quatre-feuilles sombre autour d'une pupille crème
      const gold = pick(['#e0c7ab', '#d9b878', '#e6cf9a']);
      return { ...base(bM, vM, dC), layers: [{ color: dC, mask: 'half', angleDeg: 0, gradient: 'radial', inner: 0.1, feather: 0.6, opacity: 0.85 }] as Layers,
        highlights: [dab(r2(j(-0.3, 0.05)), -0.5, 0.12, 0.75), dab(0.4, 0.45, 0.06, 0.7)],
        detail: det({ density: 0.1, bottomGlow: { color: '#d2f5d8', strength: 0.8 }, topShade: 0.6, motifs: [{ kind: 'rosette', petals: pick([6, 7, 8]), inner: 0.84, outer: 1, sharp: 0.5, twist: 0, fill: null, stroke: gold, strokeWidth: 0.05, opacity: 0.95 }, { kind: 'rosette', petals: pick([5, 6]), inner: 0.5, outer: 0.72, sharp: 0.55, twist: 20, fill: '#9ad7bf', stroke: null, strokeWidth: 0.02, opacity: 0.4 }, { kind: 'rosette', petals: 4, inner: 0.1, outer: r2(j(0.34, 0.03)), sharp: 0.6, twist: 45, fill: '#1b2a45', stroke: null, strokeWidth: 0.02, opacity: 0.95 }] }),
        pupil: { shape: 'round', size: 0.1, squash: 0 }, pupilStyle: { fill: solid('#f2e8d0') }, limbalRing: 0.3, fibers: 0, glow: { color: '#d2f5d8', strength: 0.1 }, lift: 0.1, vibrance: 0.1, centered: true };
    }
    case 'crimson-star': {   // 38 : haut rouge-violet, bas turquoise, pupille en étoile rouge à 4 branches concaves
      const red = pick(['#f0141c', '#e8202a', '#ff2a35']);
      return { ...base(vM, dM, dL), layers: [{ color: dC, mask: 'half', angleDeg: 0, gradient: 'radial', inner: 0.1, feather: 1, opacity: 0.8 }, { color: '#6fb5b5', mask: 'half', angleDeg: 180, gradient: 'radial', inner: 0.1, feather: 1, opacity: 0.75 }] as Layers,
        highlights: [dab(r2(j(-0.4, 0.06)), -0.45, 0.1, 0.75)],
        detail: det({ density: 0.3, contrast: 0.4, bottomGlow: { color: '#89c7c4', strength: 0.7 }, topShade: 0.6 }),
        pupil: { shape: 'star', size: r2(j(0.62, 0.04)), squash: 0 }, pupilStyle: { fill: solid(red), lobes: { count: 4, inner: 0.22, rounding: 0, curve: -0.5 }, depth: { rim: '#ff8a8a', rimWidth: 0.1, rimOpacity: 0.5 } }, limbalRing: 0.5, fibers: 30, glow: null, lift: 0.1, vibrance: 0.2 };
    }
    case 'molten-core': {   // 40 : bague rouge sombre, centre jaune-blanc éclaté, rayons clairs, braises, pupille rouge
      return { ...base('#fff4b0', bM, dL), layers: [{ color: dM, mask: 'ring', inner: 0.7, outer: 1, feather: 0.3, opacity: 0.9 }, { color: '#fff0a0', mask: 'ring', inner: 0.1, outer: 0.55, feather: 0.5, opacity: 0.85, glow: 0.4 }] as Layers,
        highlights: [dab(r2(j(-0.3, 0.06)), r2(j(-0.55, 0.05)), 0.28, 0.65, { shape: 'ellipse', aspect: 0.35, rotationDeg: -20 }), dab(0.1, -0.2, 0.06, 0.9)],
        detail: det({ density: 1, contrast: 0.9, collarette: { radius: 0.4, irregularity: 0.7, opacity: 0.4 }, accent: { color: '#ffe9a0', reach: 0.9, spikes: pick([36, 44, 48]), opacity: 0.7 }, embers: { count: pick([30, 40, 56]), ringRho: 0.6, spread: 0.3, size: 0.018, streak: 0.6, opacity: 0.85, color: '#ffd9a0', shape: 'lance', scatter: 0.4 }, sparkles: 8 }),
        pupil: { shape: 'round', size: r2(j(0.27, 0.02)), squash: 0 }, pupilStyle: { fill: solid('#b3140a'), depth: { rim: '#ff9a70', rimWidth: 0.1, rimOpacity: 0.5 } }, limbalRing: 0.6, fibers: 120, glow: { color: '#ffcf70', strength: 0.35 }, lift: 0.3, vibrance: 0.3 };
    }
    case 'wheel': {   // 42a : bague bleu nuit, jante argent à branches, moyeu à boulons ; aucune pupille
      const spokes = pick([5, 6, 7]);
      return { ...base(bC, bM, dL), layers: [{ color: dL, mask: 'ring', inner: 0.78, outer: 1, feather: 0.1, opacity: 0.95 }, { color: '#171a1f', mask: 'ring', inner: 0, outer: 0.78, feather: 0.05, opacity: 0.95 }] as Layers,
        highlights: [dab(-0.3, -0.5, 0.07, 0.5)],
        detail: det({ density: 0.05, contrast: 0.1, motifs: [{ kind: 'beads', count: spokes, rho: 0.46, spread: 0, size: r2(j(0.09, 0.008)), elong: 3, taper: 0, jitter: 0, twist: r2(j(0, 25)), fill: '#a9acb1', opacity: 0.98 }, { kind: 'rosette', petals: 0, inner: 0, outer: 0.76, sharp: 1, twist: 0, fill: null, stroke: '#cfd2d6', strokeWidth: 0.035, opacity: 0.9 }, { kind: 'rosette', petals: 0, inner: 0, outer: 0.2, sharp: 1, twist: 0, fill: '#b9bcc1', stroke: '#6b6e73', strokeWidth: 0.015, opacity: 1 }, { kind: 'beads', count: pick([4, 5, 6]), rho: 0.12, spread: 0, size: 0.022, elong: 1, taper: 0, jitter: 0, twist: r2(j(0, 30)), fill: '#3a3d42', opacity: 1 }] }),
        pupil: pup(0.1), pupilStyle: NO_PUPIL, limbalRing: 0.3, fibers: 0, glow: null, lift: 0, vibrance: 0, centered: true };
    }
    case 'sun-medallion': {   // 42c : médaillon bleu ciel, soleil doré (disque + flammes) cerclé de rouge ; aucune pupille
      const gold = pick(['#f5c844', '#f2b630', '#f7d25a']);
      return { ...base(vL, vM, vC), layers: [{ color: '#a8453f', mask: 'ring', inner: 0.9, outer: 1, feather: 0.1, opacity: 0.95 }] as Layers,
        highlights: [dab(0.55, -0.45, 0.06, 0.6)],
        detail: det({ density: 0.05, contrast: 0.1, motifs: [{ kind: 'rosette', petals: pick([8, 9, 10]), inner: 0.3, outer: r2(j(0.74, 0.03)), sharp: r2(j(2.2, 0.4)), twist: r2(j(0, 20)), fill: gold, stroke: '#9a5a1a', strokeWidth: 0.018, opacity: 0.97 }, { kind: 'rosette', petals: 0, inner: 0, outer: 0.24, sharp: 1, twist: 0, fill: gold, stroke: '#a3591c', strokeWidth: 0.02, opacity: 1 }] }),
        pupil: pup(0.1), pupilStyle: NO_PUPIL, limbalRing: 0.2, fibers: 0, glow: null, lift: 0.1, vibrance: 0.15, centered: true };
    }
    case 'frost-sparkle': {   // 43 : bleu profond semé de milliers de points clairs, fibres radiales fines, étincelles
      return { ...base(bM, vM, dL), layers: [{ color: dL, mask: 'ring', inner: 0.8, outer: 1, feather: 0.2, opacity: 0.8 }] as Layers,
        highlights: [star(r2(j(-0.3, 0.08)), r2(j(-0.3, 0.08)), 0.12, { points: 4, tint: '#d8ecff', intensity: 0.4 }), dab(0.35, 0.3, 0.04, 0.7)],
        detail: det({ density: 0.8, contrast: 0.6, motifs: [{ kind: 'beads', count: pick([40, 52, 64]), rho: 0.5, spread: 0.42, size: r2(j(0.011, 0.003)), elong: 1, taper: 0, jitter: 0.7, twist: 0, fill: '#cfeaff', opacity: 0.85 }, { kind: 'beads', count: pick([14, 20]), rho: 0.55, spread: 0.38, size: r2(j(0.02, 0.004)), elong: 1, taper: 0, jitter: 0.5, twist: 30, fill: '#ffffff', opacity: 0.7 }], sparkles: pick([8, 12]) }),
        pupil: pup(0.1), limbalRing: 0.45, fibers: 90, glow: { color: '#7fb8ff', strength: 0.35 }, lift: 0.25, vibrance: 0.3 };
    }
    case 'amber-lantern': {   // 46 : ambre doré à facettes, cœur brûlé, reflets en bandes ; pupille discrète
      return { ...base(bC, vM, dM), layers: [{ color: dM, mask: 'ring', inner: 0.75, outer: 1, feather: 0.3, opacity: 0.8 }, { color: '#fff6a0', mask: 'ring', inner: 0.1, outer: 0.5, feather: 0.5, opacity: 0.8, glow: 0.5 }] as Layers,
        highlights: [dab(0, r2(j(-0.62, 0.03)), 0.32, 0.65, { shape: 'ellipse', aspect: 0.3 }), star(0, r2(j(0.62, 0.03)), 0.4, { points: 4, tint: '#fff2b0', intensity: 0.5, softness: 0.3 })],
        detail: det({ density: 0.6, contrast: 0.6, facets: { count: pick([14, 18, 22]), rings: 2, contrast: 0.6, dispersion: 0, rays: 8, cut: r2(j(0.5, 0.1)), shard: 0.3, dust: 0, depth: 0, lit: '#fff2a0' }, sparkles: 10 }),
        pupil: { shape: 'round', size: 0.12, squash: 0 }, pupilStyle: { fill: solid('#c8773a') }, limbalRing: 0.4, fibers: 60, glow: { color: '#ffe9a0', strength: 0.5 }, lift: 0.3, vibrance: 0.2 };
    }
  }
}
