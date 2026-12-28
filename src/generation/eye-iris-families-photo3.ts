import type { EyeInput } from './random-eye-helpers';
import type { PhotoIris } from './eye-iris-families-photo';
import { IRIS_CHROMA } from './eye-iris-chroma.data';

/**
 * FAMILLES D'IRIS « PHOTO 3 » (passe 49) : 4 iris À PART, ajoutés à ceux des passes précédentes (aucune liste existante n'est modifiée), chacun tiré d'UNE référence mesurée pixel par pixel
 * (`scripts/eye-refs/extract_iris_photo3.py` -> `references/eyes/measures-iris-photo3.json`, qui réutilise `measure()` de `extract_iris_photos.py`) : 41 → `sunburst-gold`, 44 → `pop-halftone`, 45a → `sun-gold`, 45b → `moon-night`.
 * Une référence = un iris : aucune famille n'est greffée sur une autre (l'iris de la réf. 10 n'est pas touché). La RICHESSE vient de la variation DANS la famille (nombre de rayons, d'étoiles, de points, teintes, orientation, brillance) :
 * `variant` (tirée de la graine) change le contenu sans changer l'identité de l'iris. Construites avec les seuls systèmes en place (`iris.layers`, `iris.detail` dont `emblem` / `halftone` / `accent` / `bubbles`, `highlights.list`).
 * MESURÉ (constantes ci-dessous, comparées au JSON par tests/eye-pass49.test.ts) : aspect du limbe, couleurs sombre / claire / vive du centre, du milieu et du limbe. INTERPRÉTÉ : nombre de rayons, d'étoiles, pas de la trame, tailles.
 * Pas de reflet spéculaire mesuré : les deux iris de la réf. 45 sont des croquis sans reflet, 41 et 44 ont des étoiles (reflets-étoiles de la famille, non des reflets de fenêtre).
 */
export const PHOTO3_IRIS_FAMILIES = ['sunburst-gold', 'pop-halftone', 'sun-gold', 'moon-night'] as const;
export type Photo3IrisFamily = (typeof PHOTO3_IRIS_FAMILIES)[number];
type Tri = readonly [string, string, string];

export const PHOTO3_IRIS_MEASURES: Record<Photo3IrisFamily, { readonly ref: string; readonly irisAspect: number; readonly dark: Tri; readonly bright: Tri; readonly vivid: Tri }> = {
  'sunburst-gold': { ref: '41', irisAspect: 1.023, dark: ['#c9381e', '#db7f11', '#e47958'], bright: ['#f4f490', '#f4de37', '#f6f279'], vivid: ['#d54911', '#f2c30d', '#f2b42f'] },
  'pop-halftone': { ref: '44', irisAspect: 1.063, dark: ['#e77d89', '#ec58a0', '#530d2f'], bright: ['#f2da96', '#f5c3a0', '#f8d192'], vivid: ['#f18489', '#ed6195', '#e0618b'] },
  'sun-gold': { ref: '45a', irisAspect: 1.068, dark: ['#d0a24f', '#c6a96f', '#342a1d'], bright: ['#e6bd5f', '#e7d9b5', '#d8ccb0'], vivid: ['#e1b558', '#cfac65', '#b79961'] },
  'moon-night': { ref: '45b', irisAspect: 1.015, dark: ['#2d343f', '#222831', '#0e0e12'], bright: ['#808181', '#b5b3ab', '#777a7d'], vivid: ['#404852', '#656768', '#404751'] },
};

type Highlights = NonNullable<NonNullable<EyeInput['highlights']>['list']>;
type Detail = NonNullable<NonNullable<EyeInput['iris']>['detail']>;
const stops = (a: string, b: string, c: string): readonly { offset: number; color: string }[] => [{ offset: 0, color: a }, { offset: 0.55, color: b }, { offset: 1, color: c }];
const r2 = (n: number): number => Math.round(n * 100) / 100;

/** Reflet discret (les deux croquis de la réf. 45 n'ont pas de reflet : un seul petit point, pour que l'œil ne reprenne pas les reflets par défaut de l'identité). */
const dab = (x: number, y: number, size: number, opacity: number): Highlights[number] => ({ kind: 'reflection', anchor: 'iris', x, y, size, opacity, confine: 'iris', role: 'primary' }) as Highlights[number];
/** Pupille discrète (les croquis de la réf. 45 la réduisent) : l'emblème naît à son bord. */
/** Pupille discrète (les quatre iris la noient ou la réduisent) : l'emblème / l'étoile naît à son bord. */
const pupil = (size: number): PhotoIris['pupil'] => ({ shape: 'round', size, squash: 0 });

export function photoIrisFamily3(f: Photo3IrisFamily, rnd: () => number): PhotoIris {
  return { ...buildPhotoIris3(f, rnd), chroma: IRIS_CHROMA[f] ?? null };
}

function buildPhotoIris3(f: Photo3IrisFamily, rnd: () => number): PhotoIris {
  const M = PHOTO3_IRIS_MEASURES[f]; const [dC, dM, dL] = M.dark; const [bC, bM, bL] = M.bright; const [vC, vM, vL] = M.vivid;
  const j = (v: number, s: number): number => v + (rnd() - 0.5) * 2 * s; const pick = <T,>(xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]!;
  switch (f) {
    case 'sunburst-gold': {   // 41 : aiguille de lumière continue qui déborde le cœur, pupille en FUSEAU rouge, cœur orange brûlé, champ jaune fibreux, COURONNE de tirets magenta brisés, liseré blanc, rayons de lentille
      const accent = pick(['#d81f5c', '#c81e6e', '#e0303c']);
      const needle = j(0, 4);
      return {
        base: stops(vC, vM, vL),
        layers: [{ color: '#a83c00', mask: 'ring', inner: 0, outer: 0.44, feather: 0.7, opacity: r2(j(0.82, 0.06)), glow: 0.2 }],
        highlights: [dab(r2(j(0.5, 0.06)), r2(j(-0.5, 0.05)), 0.06, 0.9)],
        detail: {
          density: 1, fibreFlatten: 1, contrast: r2(j(0.85, 0.08)), collarette: { radius: 0.4, irregularity: 0.7, opacity: 0.25 }, innerZone: { color: '#9a3000', strength: 0.55 }, crypts: 0,
          filaments: [
            { count: 280, from: 0.14, to: 0.82, width: 0.0062, curl: 0, clump: 0.5, light: 0.7, delta: 0.6, branch: 0, opacity: 0.85, color: null },
            { count: 170, from: 0.14, to: 0.62, width: 0.007, curl: 0, clump: 0.6, light: 0, delta: 0.36, branch: 0, opacity: 0.75, color: null },
            { count: 90, from: 0.4, to: 0.8, width: 0.009, curl: 0, clump: 0.7, light: 1, delta: 0, branch: 0, opacity: 0.8, color: '#ffe600' },
          ],
          grain: [{ count: 70, size: 0.012, spread: 0.85, zone: 'core', tone: 'light', delta: 0.8, opacity: 0.95, soft: 0.2, ragged: 0.4, cluster: 0.7, color: '#fff6b8' }],
          ornaments: [
            { shape: 'bar', path: 'ring', count: pick([150, 170, 190]), radius: 0.86, length: 0.07, width: 0.0085, irregularity: 0.9, color: accent, color2: '#8a1590', opacity: 0.92 },
            { shape: 'bar', path: 'ring', count: 80, radius: 0.73, length: 0.06, width: 0.006, irregularity: 1, heading: 2, color: '#d4480a', color2: accent, opacity: 0.75 },
            { shape: 'ring', path: 'center', radius: 0, length: 0.945, width: 0.01, color: '#fffaf0', opacity: 0.75, glow: 0.6 },
            { shape: 'bar', path: 'ring', count: 4, radius: 0.5, heading: r2(j(34, 5)), length: 0.52, width: 0.006, color: '#fffbe0', opacity: 0.7, irregularity: 0.35 },
            { shape: 'star', path: 'center', radius: 0, points: 4, arms: [1, 0.86, 0.96, 0.9], length: 1.12, width: 0.052, tilt: r2(needle), color: '#fff6c8', stroke: '#ffb400', strokeWidth: 0.016, glow: 0.5, opacity: 0.97 },
            { shape: 'star', path: 'center', radius: 0, points: 4, arms: [1, 0.6, 1, 0.6], length: 0.3, width: 0.085, tilt: r2(needle), color: '#fffdf0', glow: 0.7 },
            { shape: 'dot', path: 'scatter', count: 34, radius: 0.34, length: 0.012, width: 0.012, irregularity: 1, color: '#fffbe6', color2: '#ffe14a', opacity: 0.95, glow: 0.4 },
          ],
        } as Detail,
        pupil: { shape: 'slit_vertical', size: 0.11, squash: 0 }, pupilStyle: { fill: { type: 'solid', color: '#c4161c' }, depth: { rim: '#ff7a3a', rimWidth: 0.12, rimOpacity: 0.8 } },
        irisAspect: M.irisAspect, limbalRing: 0.12, fibers: pick([100, 120]), glow: { color: '#fff2b0', strength: r2(j(0.3, 0.06)) }, lift: 0.3, vibrance: 0.35,
      };
    }
    case 'pop-halftone': {   // 44 : bille rose-violet, TRAME DE LOSANGES en haut, grand éclat concave CERNÉ de magenta et incliné, guirlande de confettis, limbe violet brisé, bouquet de lumière en bas
      const dot = pick(['#fff0e4', '#ffdcef', '#fff2c8']);
      const tilt = r2(j(9, 4));
      return {
        base: stops(bC, vM, dL),
        layers: [{ color: '#ffb0a0', mask: 'ring', inner: 0, outer: 0.5, feather: 0.9, opacity: 0.55, glow: 0.3 }],
        highlights: [dab(r2(j(-0.42, 0.05)), r2(j(-0.3, 0.05)), 0.05, 0.85)],
        detail: {
          density: 0, contrast: 0.4, collarette: null, innerZone: null, crypts: 0,
          halftone: { pitch: r2(j(0.12, 0.008)), angle: 45, size: r2(j(0.29, 0.02)), falloff: r2(j(0.92, 0.04)), axisDeg: -90, shape: pick(['diamond', 'diamond', 'diamond', 'dot'] as const), color: dot, opacity: r2(j(0.85, 0.06)) },
          grain: [{ count: 70, size: 0.035, spread: 0.85, zone: 'all', tone: 'light', delta: 0.45, opacity: 0.5, soft: 0.5, ragged: 0.6, cluster: 0.6, color: null }],
          ornaments: [
            { shape: 'dot', path: 'scatter', count: 16, radius: 0.85, heading: 318, span: 110, length: 0.085, width: 0.06, irregularity: 1, color: '#c23cf0', color2: '#8a2ad8', opacity: 0.62, glow: 0.3 },
            { shape: 'drop', path: 'ring', count: 30, radius: 0.66, length: 0.085, width: 0.05, orient: 'tangent', irregularity: 0.95, color: '#e86a72', color2: '#ffd9c4', opacity: 0.75 },
            { shape: 'diamond', path: 'ring', count: 22, radius: 0.57, heading: 9, length: 0.055, width: 0.038, irregularity: 1, color: '#fff0d8', color2: '#f08ab0', opacity: 0.8 },
            { shape: 'ring', path: 'center', radius: 0, length: 0.955, width: 0.038, color: '#7a1ca8', opacity: 0.72, glow: 0.3 },
            { shape: 'bar', path: 'arc', count: 14, radius: 0.9, heading: 285, span: 200, orient: 'tangent', length: 0.1, width: 0.018, irregularity: 0.8, color: '#4c0f80', color2: '#b04ae0', opacity: 0.7 },
            { shape: 'drop', path: 'arc', count: 15, radius: 0.78, heading: 180, span: 130, length: 0.2, width: 0.042, orient: 'inward', irregularity: 0.8, color: '#fff2a8', color2: '#ffd070', opacity: 0.55, glow: 1 },
            { shape: 'star', path: 'center', radius: 0.05, heading: 180, points: 4, arms: [1.02, 0.8, 1.3, 0.8], length: 0.6, width: 0.17, tilt, color: '#fff3a6', stroke: '#c8347c', strokeWidth: 0.026, glow: 0.45, opacity: 0.98 },
            { shape: 'star', path: 'scatter', count: 5, radius: 0.72, points: 4, length: 0.085, width: 0.022, orient: 'fixed', irregularity: 0.5, color: '#ffe35a', glow: 0.5 },
            { shape: 'star', path: 'scatter', count: 3, radius: 0.9, heading: 140, span: 120, points: 4, length: 0.12, width: 0.03, orient: 'fixed', irregularity: 0.4, color: '#ffd860', fill: false, strokeWidth: 0.016 },
          ],
        } as Detail,
        pupil: { shape: 'round', size: 0.12, squash: 0 }, pupilStyle: { visible: false }, irisAspect: M.irisAspect, limbalRing: 0.55, fibers: 0, glow: { color: '#ff9ab0', strength: 0.14 }, lift: 0.22, vibrance: 0.25,
      };
    }
    case 'sun-gold': {   // 45a : disque solaire annelé au centre, rayons alternés droits / ondulés, limbe brun, petites étoiles
      const ray = pick([bM, bL, '#f3e3b5', '#ffe9b0']);
      return {
        base: stops(dC, vM, dL),
        layers: [{ color: dL, mask: 'ring', inner: 0.9, outer: 1, feather: 0.15, opacity: r2(j(0.4, 0.08)) }],
        highlights: [dab(-0.42, -0.4, 0.09, 0.5)],
        detail: { filaments: [{ count: 70, from: 0.32, to: 0.9, width: 0.0035, curl: 0.2, clump: 0.3, light: 0.25, delta: 0.45, branch: 0.2, opacity: 0.75, color: null }], grain: [{ count: 60, size: 0.008, spread: 0.7, zone: 'all', tone: 'dark', delta: 0.4, opacity: 0.6, soft: 0, ragged: 0.3, cluster: 0.3, color: null }], density: 0.1, fibreFlatten: 1, contrast: 0.3, collarette: { radius: 0.3, irregularity: 0.3, opacity: 0.2 }, innerZone: null, crypts: 0, emblem: { rays: pick([12, 16, 16, 20]), rayInner: r2(j(0.36, 0.04)), rayReach: r2(j(0.9, 0.04)), rayWidth: r2(j(0.08, 0.015)), wave: r2(j(0.8, 0.15)), alternate: r2(j(0.4, 0.1)), rayTint: ray, disc: r2(j(0.27, 0.03)), discRing: r2(j(0.8, 0.1)), moon: 0, stars: pick([0, 2, 3]), opacity: r2(j(0.88, 0.06)) } } as Detail,
        pupil: pupil(0.16), irisAspect: M.irisAspect, limbalRing: 0.25, fibers: 0, glow: null, lift: 0.1, vibrance: 0.1, centered: true,
      };
    }
    case 'moon-night': {   // 45b : fond bleu nuit, croissant crème qui épouse la pupille, rayons de soleil fins gris-crème, étoiles à 4 branches
      const moon = pick(['#d6cfbb', '#e8e0c8', '#cfd6e6']);
      return {
        base: stops(dC, dM, dL),
        layers: [{ color: bL, mask: 'ring', inner: 0.93, outer: 1, feather: 0.2, opacity: 0.5 }],
        highlights: [dab(-0.42, -0.4, 0.09, 0.5)],
        detail: { filaments: [{ count: 150, from: 0.42, to: 0.92, width: 0.004, curl: 0.25, clump: 0.55, light: 0.85, delta: 0.45, branch: 0.15, opacity: 0.6, color: null }], grain: [{ count: 70, size: 0.008, spread: 0.85, zone: 'all', tone: 'light', delta: 0.7, opacity: 0.9, soft: 0, ragged: 0, cluster: 0.3, color: '#e8e6dc' }], density: 0.05, fibreFlatten: 1, contrast: 0.2, collarette: { radius: 0.5, irregularity: 0.3, opacity: 0.15 }, innerZone: null, crypts: 0, emblem: { rays: pick([12, 14, 16]), rayInner: r2(j(0.5, 0.05)), rayReach: r2(j(0.9, 0.04)), rayWidth: r2(j(0.045, 0.01)), wave: r2(j(0.6, 0.2)), alternate: r2(j(0.4, 0.1)), rayTint: bC, disc: 0, moon: r2(j(0.36, 0.04)), moonBite: r2(j(0.8, 0.06)), moonDeg: r2(j(0, 25)), moonTint: moon, stars: pick([3, 4, 5, 6]), opacity: r2(j(0.8, 0.1)) } } as Detail,
        pupil: pupil(0.16), irisAspect: M.irisAspect, limbalRing: 0.2, fibers: 0, glow: null, lift: 0, vibrance: 0, centered: true,
      };
    }
  }
}
