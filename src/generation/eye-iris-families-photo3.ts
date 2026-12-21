import type { EyeInput } from './random-eye-helpers';
import type { PhotoIris } from './eye-iris-families-photo';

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
const star = (x: number, y: number, size: number, o: Record<string, unknown> = {}): Highlights[number] => ({ shape: 'sparkle', anchor: 'iris', x, y, size, intensity: 0.3, softness: 0.2, confine: 'iris', ...o }) as Highlights[number];

/** Reflet discret (les deux croquis de la réf. 45 n'ont pas de reflet : un seul petit point, pour que l'œil ne reprenne pas les reflets par défaut de l'identité). */
const dab = (x: number, y: number, size: number, opacity: number): Highlights[number] => ({ kind: 'reflection', anchor: 'iris', x, y, size, opacity, confine: 'iris', role: 'primary' }) as Highlights[number];
/** Étoiles : taille ≤ 0,72 — au-delà de ≈ 0,82, resvg panique quand une grande étoile `confine: iris` à halo croise un reflet graphique (constaté sur la graine 2 en mode rich). */
/** Pupille discrète (les quatre iris la noient ou la réduisent) : l'emblème / l'étoile naît à son bord. */
const pupil = (size: number): PhotoIris['pupil'] => ({ shape: 'round', size, squash: 0 });

export function photoIrisFamily3(f: Photo3IrisFamily, rnd: () => number): PhotoIris {
  const M = PHOTO3_IRIS_MEASURES[f]; const [dC, dM, dL] = M.dark; const [bC, bM, bL] = M.bright; const [vC, vM, vL] = M.vivid;
  const j = (v: number, s: number): number => v + (rnd() - 0.5) * 2 * s; const pick = <T,>(xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))]!;
  switch (f) {
    case 'sunburst-gold': {   // 41 : fibres radiales denses jaune-orange, centre orangé, bout rouge-magenta au limbe, étoile à 4 branches qui noie la pupille
      const accent = pick(['#e8504a', '#d8365e', '#e0602a']);
      return {
        base: stops(vC, vM, vL),
        layers: [{ color: dC, mask: 'ring', inner: 0.05, outer: 0.42, feather: 0.4, opacity: r2(j(0.7, 0.1)), glow: 0.3 }, { color: vM, mask: 'ring', inner: 0.45, outer: 0.85, feather: 0.3, opacity: 0.8, irregularity: 0.4 }, { color: accent, mask: 'ring', inner: 0.9, outer: 1, feather: 0.2, opacity: r2(j(0.6, 0.15)) }],
        highlights: [star(0, 0, r2(j(0.66, 0.06)), { points: 4, inner: 0.12, rays: r2(j(0.3, 0.08)), tint: '#fff3b0', intensity: 0.4, softness: 0.1, jitter: 0.15 }), star(r2(j(0.45, 0.1)), r2(j(-0.4, 0.1)), r2(j(0.18, 0.04)), { points: 4, inner: 0.3, rays: 0.5, tint: '#ffe9a0' })],
        detail: { density: 1, fibreFlatten: 1, contrast: r2(j(0.85, 0.1)), collarette: { radius: 0.4, irregularity: 0.7, opacity: 0.4 }, innerZone: { color: dC, strength: 0.5 }, crypts: 0, accent: { color: accent, reach: 0.95, spikes: pick([32, 40, 48]), opacity: r2(j(0.75, 0.1)) }, sparkles: pick([0, 4, 8]) } as Detail,
        pupil: pupil(0.16), irisAspect: M.irisAspect, limbalRing: 0.25, fibers: pick([100, 120]), glow: { color: '#ffe9a0', strength: r2(j(0.2, 0.08)) }, lift: 0.3, vibrance: 0.2,
      };
    }
    case 'pop-halftone': {   // 44 : bille rose-violet, trame de points en haut (taille décroissante vers le bas), étoile dorée à 4 branches, bulles orangées autour de l'étoile
      const dot = pick(['#fff2d0', '#ffd9e8', '#ffe9a8']);
      return {
        base: stops(bC, vM, dL),
        layers: [{ color: dM, mask: 'ring', inner: 0.55, outer: 1, feather: 0.4, opacity: 0.7 }, { color: vC, mask: 'half', angleDeg: 0, gradient: 'radial', inner: 0.1, feather: 0.6, opacity: 0.55 }, { color: bM, mask: 'ring', inner: 0.05, outer: 0.4, feather: 0.5, opacity: 0.6, glow: 0.4 }],
        highlights: [star(0, r2(j(0.05, 0.05)), r2(j(0.62, 0.06)), { points: 4, inner: 0.15, rays: r2(j(0.3, 0.08)), tint: '#ffe08a', intensity: 0.4, softness: 0.1, jitter: 0.2 }), star(r2(j(-0.55, 0.08)), r2(j(-0.3, 0.06)), r2(j(0.14, 0.03)), { points: 4, inner: 0.2, rays: 0.2, tint: '#fff0b0', softness: 0.1 }), star(r2(j(0.5, 0.08)), r2(j(0.5, 0.06)), r2(j(0.12, 0.03)), { points: 4, inner: 0.2, rays: 0.2, tint: '#fff0b0', softness: 0.1 })],
        detail: { density: 0.3, fibreFlatten: 1, contrast: 0.5, collarette: { radius: 0.4, irregularity: 0.5, opacity: 0.2 }, innerZone: null, crypts: 0, halftone: { pitch: r2(j(0.085, 0.015)), angle: pick([45, 0, 30]), size: r2(j(0.34, 0.05)), falloff: r2(j(0.85, 0.1)), axisDeg: pick([-90, -90, -60]), shape: pick(['dot', 'dot', 'diamond'] as const), color: dot, opacity: r2(j(0.65, 0.1)) }, bubbles: { count: pick([8, 10, 12]), size: r2(j(0.06, 0.015)), opacity: 0.7, zone: 'all' } } as Detail,
        pupil: pupil(0.15), irisAspect: M.irisAspect, limbalRing: 0.6, fibers: 12, glow: { color: '#ff9ab0', strength: 0.12 }, lift: 0.2, vibrance: 0.15,
      };
    }
    case 'sun-gold': {   // 45a : disque solaire annelé au centre, rayons alternés droits / ondulés, limbe brun, petites étoiles
      const ray = pick([bM, bL, '#f3e3b5', '#ffe9b0']);
      return {
        base: stops(dC, vM, dL),
        layers: [{ color: vC, mask: 'ring', inner: 0.05, outer: 0.5, feather: 0.4, opacity: 0.7, glow: 0.3 }, { color: dL, mask: 'ring', inner: 0.8, outer: 1, feather: 0.2, opacity: r2(j(0.8, 0.1)) }],
        highlights: [dab(-0.42, -0.4, 0.09, 0.5)],
        detail: { density: 0.1, fibreFlatten: 1, contrast: 0.3, collarette: { radius: 0.3, irregularity: 0.3, opacity: 0.2 }, innerZone: null, crypts: 0, emblem: { rays: pick([12, 16, 16, 20]), rayInner: r2(j(0.36, 0.04)), rayReach: r2(j(0.9, 0.04)), rayWidth: r2(j(0.08, 0.015)), wave: r2(j(0.8, 0.15)), alternate: r2(j(0.4, 0.1)), rayTint: ray, disc: r2(j(0.27, 0.03)), discRing: r2(j(0.8, 0.1)), moon: 0, stars: pick([0, 2, 3]), opacity: r2(j(0.88, 0.06)) } } as Detail,
        pupil: pupil(0.16), irisAspect: M.irisAspect, limbalRing: 0.5, fibers: 0, glow: null, lift: 0.1, vibrance: 0.1, centered: true,
      };
    }
    case 'moon-night': {   // 45b : fond bleu nuit, croissant crème qui épouse la pupille, rayons de soleil fins gris-crème, étoiles à 4 branches
      const moon = pick(['#d6cfbb', '#e8e0c8', '#cfd6e6']);
      return {
        base: stops(dC, dM, dL),
        layers: [{ color: dM, mask: 'full', opacity: 0.9, feather: 0 }, { color: bL, mask: 'ring', inner: 0.93, outer: 1, feather: 0.2, opacity: 0.5 }],
        highlights: [dab(-0.42, -0.4, 0.09, 0.5)],
        detail: { density: 0.05, fibreFlatten: 1, contrast: 0.2, collarette: { radius: 0.5, irregularity: 0.3, opacity: 0.15 }, innerZone: null, crypts: 0, emblem: { rays: pick([12, 14, 16]), rayInner: r2(j(0.5, 0.05)), rayReach: r2(j(0.9, 0.04)), rayWidth: r2(j(0.045, 0.01)), wave: r2(j(0.6, 0.2)), alternate: r2(j(0.4, 0.1)), rayTint: bC, disc: 0, moon: r2(j(0.36, 0.04)), moonBite: r2(j(0.8, 0.06)), moonDeg: r2(j(0, 25)), moonTint: moon, stars: pick([3, 4, 5, 6]), opacity: r2(j(0.8, 0.1)) } } as Detail,
        pupil: pupil(0.16), irisAspect: M.irisAspect, limbalRing: 0.2, fibers: 0, glow: null, lift: 0, vibrance: 0, centered: true,
      };
    }
  }
}
