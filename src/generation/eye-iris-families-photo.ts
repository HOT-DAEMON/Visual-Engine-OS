import type { EyeInput } from './random-eye-helpers';
import { IRIS_CHROMA } from './eye-iris-chroma.data';

/**
 * FAMILLES D'IRIS « PHOTO » (passe 9) : 4 familles ADDITIVES tirées des mesures pixel par pixel des réfs 03, 05, 06, 09
 * (`scripts/eye-refs/extract_iris_photos.py` -> `references/eyes/measures-iris-photos.json`). Elles s'ajoutent aux 6 de `eye-iris-families.ts`
 * (`IRIS_FAMILIES` est INCHANGÉ : les 148 yeux existants gardent leur identité) ; elles sont construites uniquement avec les systèmes existants
 * (`iris.layers`, `iris.detail`, `highlights.list`, `pupil`) : aucun moteur par référence.
 *
 * Ce qui est MESURÉ (constantes ci-dessous, comparées au JSON par tests/eye-iris-photo.test.ts) : pupille / iris, aspect de la pupille, aspect du limbe,
 * position + rayon du reflet principal, palette radiale (centre, médiane, limbe) et angulaire (haut / bas). Ce qui est INTERPRÉTÉ (artistique, non mesurable) :
 * le motif des filigranes / fougères, le nombre de rayons, la lueur.
 * Enseignement anatomique des mesures : le reflet spéculaire est toujours dans la moitié HAUTE de l'iris (dy -0,66 à -0,15) et la tache claire de caustique
 * (lumière qui traverse la cornée) est dans la moitié BASSE, du côté opposé (réf. 03 : dy +0,65, rayon 0,33 ; réf. 09 : dy +0,44) -> `bottomGlow`.
 */
export const PHOTO_IRIS_FAMILIES = ['slit-sunburst', 'ember-sky', 'gold-filigree', 'frost-fern'] as const;
export type PhotoIrisFamily = (typeof PHOTO_IRIS_FAMILIES)[number];

/**
 * Mesures reprises du JSON (référence -> famille). Les couleurs sont les QUARTILES sombre (`dark`) et clair (`bright`) de la luminance par bande radiale
 * (centre 0,125 · milieu 0,458 · limbe 0,875), pas la moyenne : la moyenne mélange fond et filigrane en un ton moyen qui n'existe pas dans l'image (premier essai :
 * iris délavés). `pupilAspectHW` = `null` quand la composante sombre est coupée par un reflet ou une traînée (05 : 0,912 ; 09 : 0,51 = trait de lumière horizontal) :
 * non consommé, documenté dans docs/EYES-PASS-9.md.
 */
type Tri = readonly [string, string, string];
export const PHOTO_IRIS_MEASURES: Record<PhotoIrisFamily, {
  readonly ref: string; readonly pupilOverIris: number; readonly pupilAspectHW: number | null; readonly irisAspect: number | null;
  readonly specular: { readonly dx: number; readonly dy: number; readonly r: number };
  readonly dark: Tri; readonly bright: Tri; readonly top: string; readonly bottom: string;
}> = {
  'slit-sunburst': { ref: '03', pupilOverIris: 0.232, pupilAspectHW: 1.471, irisAspect: 1.106, specular: { dx: -0.519, dy: -0.614, r: 0.184 }, dark: ['#8d2d17', '#85633d', '#1b1d24'], bright: ['#d19c64', '#f9e488', '#ebc979'], top: '#2d465b', bottom: '#f1db8e' },
  'ember-sky': { ref: '05', pupilOverIris: 0.174, pupilAspectHW: null, irisAspect: 0.947, specular: { dx: 0.177, dy: -0.238, r: 0.132 }, dark: ['#4c292b', '#7a3025', '#321414'], bright: ['#8eb5d8', '#d1a790', '#f5a577'], top: '#534857', bottom: '#e98754' },
  'gold-filigree': { ref: '06', pupilOverIris: 0.1, pupilAspectHW: 1.079, irisAspect: 0.929, specular: { dx: 0.181, dy: -0.314, r: 0.082 }, dark: ['#8a4118', '#6e2e13', '#4d1c0c'], bright: ['#f0cf3b', '#f9f755', '#cc8a35'], top: '#91491c', bottom: '#eedd4b' },
  'frost-fern': { ref: '09', pupilOverIris: 0.105, pupilAspectHW: null, irisAspect: 0.957, specular: { dx: 0.57, dy: -0.381, r: 0.103 }, dark: ['#112665', '#274993', '#15296c'], bright: ['#3b96dd', '#7ceeef', '#489cde'], top: '#2a5da2', bottom: '#4bb7e1' },
};

/** Pupille à aspect mesuré : `deform.squash` (< 0 = étirée, sx = 1 + 0,5·s, sy = 1 − s) et taille corrigée pour que le rayon d'aire équivalente reste le rayon mesuré. */
export function pupilFromMeasure(overIris: number, aspectHW: number | null): { shape: 'round'; size: number; squash: number } {
  const A = aspectHW ?? 1; const squash = (1 - A) / (1 + 0.5 * A);
  return { shape: 'round', size: overIris / Math.sqrt((1 + squash * 0.5) * (1 - squash)), squash };
}
export function pupilFor(f: PhotoIrisFamily): { shape: 'round'; size: number; squash: number } {
  const M = PHOTO_IRIS_MEASURES[f]; return pupilFromMeasure(M.pupilOverIris, M.pupilAspectHW);
}

type Layers = NonNullable<NonNullable<EyeInput['iris']>['layers']>;
type Highlights = NonNullable<NonNullable<EyeInput['highlights']>['list']>;
type Detail = NonNullable<NonNullable<EyeInput['iris']>['detail']>;
export interface PhotoIris {
  readonly layers: Layers; readonly highlights: Highlights; readonly detail: Detail;
  /** Passe 53 : fond peint mesuré (`iris.chroma`, eye-iris-chroma.data.ts) ; absent : matériau seul. */
  readonly chroma?: NonNullable<EyeInput['iris']>['chroma'];
  readonly pupil: { readonly shape: 'round' | 'star' | 'slit_vertical'; readonly size: number; readonly squash: number };
  readonly irisAspect: number | null; readonly limbalRing: number; readonly fibers: number;
  /** Lueur d'iris (`iris.glow`) : teinte de la famille, pas le bleu glacé par défaut du schéma (qui délavait les iris chauds). */
  readonly glow: { readonly color: string; readonly strength: number } | null;
  /** Matériau de base de l'iris (dégradé radial : centre -> limbe) qui REMPLACE le matériau hérité de l'œil ; absent : celui de l'œil est gardé (familles de la passe 9). */
  readonly base?: readonly { readonly offset: number; readonly color: string }[];
  /** Saturation du disque d'iris (`iris.vibrance`, passe 11) ; absent : 0 (aucun filtre). */
  readonly vibrance?: number;
  /** Luminosité des demi-teintes du disque d'iris (`iris.lift`, passe 13) ; absent : 0 (aucun filtre). */
  readonly lift?: number;
  /** Suivi de la pupille (`iris.pupilFollow`, passe 43) : part de la structure radiale (anneaux, collerette, arcs…) qui glisse avec le bord de la pupille ; absent : 0 (positions fixes). */
  readonly pupilFollow?: number;
  /** Canthus INTERNE mesuré sur la référence de la famille (passe 32, `references/eyes/measures-canthi.json`) : appliqué par `applyIrisPreset` à la forme réelle de l'œil. Absent : canthi de l'œil gardés. */
  readonly canthus?: CanthusMeasure;
  /** Passe 49 : pupille ramenée au centre de l'iris (`pupil.center` = 0) — l'emblème (croissant, anneau solaire) l'enveloppe et n'a pas de sens décentrée. Absent : le décentrage de l'œil est gardé. */
  readonly centered?: boolean;
  /** Passe 50 : style de la pupille propre à la famille, fusionné sur `pupil` (remplissage, profil à sommets, profondeur, visibilité) : étoile rouge de la réf. 38, pupille crème de la réf. 37, pupille absente des réfs 36b / 42. Absent : pupille de l'œil gardée. */
  /** Passe 52 : contour festonné de l'iris (réf. 37) → `iris.contour`. Absent : disque. */
  readonly contour?: { readonly lobes: number; readonly depth: number; readonly twist: number; readonly rim: string | null };
  readonly pupilStyle?: { readonly shape?: NonNullable<NonNullable<EyeInput['pupil']>['shape']>; readonly multiple?: NonNullable<NonNullable<EyeInput['pupil']>['multiple']>; readonly fill?: { readonly type: 'solid'; readonly color: string }; readonly visible?: boolean; readonly lobes?: { readonly count: number; readonly inner: number; readonly rounding?: number; readonly curve?: number }; readonly depth?: Record<string, unknown>; readonly orientationDeg?: number };
}

/** Mesures de canthus d'une référence (en rayons d'iris R) : `innerAngleDeg` / `outerAngleDeg` = angle d'ouverture du canthus (cordes de 0,1 w) — SEULS les angles dont l'incertitude mesurée respecte la règle d'adoption de `measure_canthi.py` (passe 34) ; `caruncle` = teinte médiane et largeur / R de la caroncule visible. */
export interface CanthusMeasure {
  readonly innerAngleDeg?: number;
  readonly outerAngleDeg?: number;
  readonly caruncle?: { readonly color: string; readonly widthR: number };
}

export function photoIrisFamily(f: PhotoIrisFamily, rnd: () => number): PhotoIris {
  return { ...buildPhotoIris(f, rnd), chroma: IRIS_CHROMA[f] ?? null };
}

function buildPhotoIris(f: PhotoIrisFamily, rnd: () => number): PhotoIris {
  const M = PHOTO_IRIS_MEASURES[f]; const [dC] = M.dark; const [bC, bM, bL] = M.bright; const pupil = pupilFor(f);
  const j = (v: number, s: number): number => v + (rnd() - 0.5) * 2 * s;     // jitter borné : deux yeux de la même famille ne sont pas identiques
  const spec = (k: number, sz: number, op = 1): Highlights[number] => ({ kind: 'reflection', anchor: 'iris', x: M.specular.dx * k + (rnd() - 0.5) * 0.06, y: M.specular.dy + (rnd() - 0.5) * 0.06, size: Math.max(0.035, sz * 0.82), opacity: op, shape: 'ellipse', aspect: 0.72, rotationDeg: -28, softness: 0.14, intensity: 0.35, confine: 'iris' }) as Highlights[number];
  const sparkle = (x: number, y: number, size: number): Highlights[number] => ({ shape: 'sparkle', anchor: 'iris', x, y, size, intensity: 0.8, confine: 'iris' }) as Highlights[number];
  const hl = (...extra: Highlights): Highlights => [{ ...spec(1, M.specular.r * 1.25 + 0.02 * rnd()), role: 'primary' } as Highlights[number], { ...spec(-0.78, M.specular.r * 0.62, 0.75), role: 'secondary', y: M.specular.dy - 0.04 } as Highlights[number], ...extra];
  switch (f) {
    case 'slit-sunburst': // 03 : base jaune clair, rayons sombres (fibres à fort contraste), calotte bleu-vert en haut (ombre de paupière + ciel), caustique pâle en bas, pupille brun-rouge étirée
      return {
        layers: [
          { color: dC, mask: 'ring', inner: 0.04, outer: 0.2, feather: 0.4, opacity: 0.95, irregularity: 0.5 },
          { color: '#fff3c4', mask: 'spot', angleDeg: 180, inner: 0.55, outer: 0.8, spotRadius: 0.3, feather: 0.55, opacity: 0.85, glow: 0.3 },
        ],
        highlights: hl(sparkle(0.45, 0.3, 0.12)), pupil, pupilStyle: { fill: { type: 'solid', color: '#6a2410' }, depth: { rim: '#d8702a', rimWidth: 0.14, rimOpacity: 0.7 } }, irisAspect: M.irisAspect, limbalRing: 0.85, fibers: 96, glow: { color: '#ffe9a0', strength: 0.15 },
        detail: { filaments: [{ count: 240, from: 0.2, to: 0.96, width: 0.008, curl: 0, clump: 0.55, light: 0.82, delta: 0.55, branch: 0, opacity: 0.8, color: '#ffd45e' }, { count: 90, from: 0.42, to: 1, width: 0.022, curl: 0, clump: 0.75, light: 0, delta: 0.62, branch: 0.25, opacity: 0.65, color: '#232a14' }], grain: [{ count: 90, size: 0.011, spread: 0.8, zone: 'lower', tone: 'light', delta: 0.75, opacity: 0.9, soft: 0.2, ragged: 0, cluster: 0.4, color: '#fff6c8' }, { count: 60, size: 0.02, spread: 0.7, zone: 'upper', tone: 'dark', delta: 0.5, opacity: 0.7, soft: 0, ragged: 0.8, cluster: 0.5, color: null }], density: 0.95, fibreFlatten: 1, contrast: 0.9, collarette: { radius: 0.4, irregularity: 0.7, opacity: 0.5 }, innerZone: { color: dC, strength: 0.6 }, crypts: 6, limbal: { width: 0.18, strength: 0.95 }, topShade: 0.95, bottomGlow: { color: '#fff3c4', strength: 0.75 }, pupilHalo: 0.1, sparkles: 5 } as Detail,
      };
    case 'ember-sky': // 05 : fond brun-rouge sombre, accents orange vif en bas et à droite, calotte de ciel bleu-gris en haut (reflet de fenêtre), pupille ronde 0,17
      return {
        layers: [
          { color: bC, color2: '#3d4a78', mask: 'sector', angleDeg: j(8, 10), span: 105, gradient: 'radial', inner: 0.2, outer: 0.9, feather: 0.7, opacity: 0.45 },
        ],
        highlights: hl(sparkle(-0.4, 0.55, 0.1)), pupil, irisAspect: M.irisAspect, limbalRing: 0.7, fibers: 80, glow: { color: '#ffb36b', strength: 0.2 },
        detail: { filaments: [{ count: 90, from: 0.25, to: 0.9, width: 0.01, curl: 0, clump: 0.6, light: 0.6, delta: 0.4, branch: 0, opacity: 0.55, color: null }], grain: [{ count: 13, size: 0.1, spread: 0.75, zone: 'upper', tone: 'light', delta: 0.7, opacity: 0.6, soft: 0.85, ragged: 0.6, cluster: 0.8, color: '#a8cdf2' }, { count: 26, size: 0.028, spread: 0.8, zone: 'upper', tone: 'light', delta: 0.7, opacity: 0.95, soft: 0, ragged: 0.7, cluster: 0.7, color: '#f4fbff' }, { count: 70, size: 0.012, spread: 0.8, zone: 'lower', tone: 'light', delta: 0.65, opacity: 0.85, soft: 0.2, ragged: 0.3, cluster: 0.5, color: null }], density: 0.85, fibreFlatten: 1, contrast: 0.8, collarette: { radius: 0.38, irregularity: 0.6, opacity: 0.45 }, innerZone: null, crypts: 8, limbal: { width: 0.2, strength: 0.95 }, topShade: 0.85, bottomGlow: { color: '#ffb36b', strength: 0.55 }, pupilHalo: 0.1, sparkles: 8 } as Detail,
      };
    case 'gold-filigree': // 06 : fond brun-orangé, filigrane jaune vif, collerette vive à r = 0,41, pupille minuscule, limbe presque noir
      return {
        layers: [
          { color: bM, mask: 'ring', inner: 0.38, outer: 0.46, feather: 0.2, opacity: 0.95, glow: 0.7 },
        ],
        highlights: hl(sparkle(-0.3, 0.45, 0.1)), pupil, irisAspect: M.irisAspect, limbalRing: 0.95, fibers: 110, glow: { color: '#ffd34a', strength: 0.4 },
        detail: { motifs: [{ kind: 'rosette', petals: 0, inner: 0, outer: 0.43, sharp: 1, twist: 0, fill: '#8a3a04', stroke: '#ffd43c', strokeWidth: 0.038, opacity: 0.7, shade: 0.4 }, { kind: 'rosette', petals: 0, inner: 0, outer: 0.29, sharp: 1, twist: 0, fill: '#5e2502', stroke: '#ffb52a', strokeWidth: 0.026, opacity: 0.75, shade: 0 }, { kind: 'crescent', rho: 0.74, width: 0.15, span: 170, angle: 90, fill: '#fff27a', opacity: 0.8, shade: 0 }], filaments: [{ count: 300, from: 0.28, to: 0.95, width: 0.0065, curl: 0.45, clump: 0.6, light: 0.92, delta: 0.62, branch: 0.55, opacity: 0.9, volute: 0.4, color: '#ffe35c' }, { count: 90, from: 0.12, to: 0.55, width: 0.014, curl: -0.3, clump: 0.5, light: 0.1, delta: 0.55, branch: 0, opacity: 0.6, color: null }], grain: [{ count: 220, size: 0.0085, spread: 0.85, zone: 'all', tone: 'light', delta: 0.8, opacity: 0.95, soft: 0.15, ragged: 0, cluster: 0.55, color: '#fff3a8' }], density: 0.9, fibreFlatten: 1, contrast: 0.75, collarette: { radius: 0.41, irregularity: 0.35, opacity: 0.85 }, innerZone: { color: bC, strength: 0.5 }, crypts: 4, accent: { color: '#fff0a8', reach: 0.35, spikes: 36, opacity: 0.5 }, limbal: { width: 0.24, strength: 1 }, topShade: 0.75, bottomGlow: { color: bM, strength: 0.6 }, pupilHalo: 0.2, sparkles: 12 } as Detail,
      };
    case 'frost-fern': // 09 : marine sombre, fougères cyan vif dans l'anneau externe, collerette fibreuse, pupille quasi noire, bas plus clair
      return {
        layers: [
          { color: bC, mask: 'ring', inner: 0.1, outer: 0.3, feather: 0.4, opacity: 0.8 },
        ],
        highlights: hl(sparkle(-0.35, -0.12, 0.14)), pupil, irisAspect: M.irisAspect, limbalRing: 0.9, fibers: 120, glow: { color: '#5ab8ff', strength: 0.35 },
        detail: { motifs: [{ kind: 'rosette', petals: 0, inner: 0, outer: 0.44, sharp: 1, twist: 0, fill: '#0a1c5c', stroke: '#7fd8ff', strokeWidth: 0.012, opacity: 0.45, shade: 0 }, { kind: 'crescent', rho: 0.8, width: 0.09, span: 150, angle: 90, fill: '#b8fbff', opacity: 0.65, shade: 0 }], filaments: [{ count: 84, from: 0.44, to: 0.96, width: 0.011, curl: 1, clump: 0.55, light: 1, delta: 0.6, branch: 1, opacity: 0.95, volute: 0.85, color: '#c4fbff' }, { count: 120, from: 0.3, to: 0.95, width: 0.014, curl: -0.25, clump: 0.6, light: 0.25, delta: 0.55, branch: 0.4, opacity: 0.7, color: null }], grain: [{ count: 170, size: 0.008, spread: 0.9, zone: 'all', tone: 'light', delta: 0.8, opacity: 0.95, soft: 0.2, ragged: 0, cluster: 0.45, color: '#e8fdff' }], density: 0.9, fibreFlatten: 1, contrast: 0.7, collarette: { radius: 0.5, irregularity: 0.8, opacity: 0.7 }, innerZone: { color: bC, strength: 0.55 }, crypts: 0, bubbles: { count: 8, size: 0.06, opacity: 0.8, zone: 'lower' }, limbal: { width: 0.2, strength: 1 }, topShade: 0.75, bottomGlow: { color: bL, strength: 0.6 }, pupilHalo: 0.25, sparkles: 10 } as Detail,
      };
  }
}
