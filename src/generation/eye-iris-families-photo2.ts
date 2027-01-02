import type { EyeInput } from './random-eye-helpers';
import { pupilFromMeasure, type CanthusMeasure, type PhotoIris } from './eye-iris-families-photo';

/**
 * FAMILLES D'IRIS « PHOTO 2 » (passe 10) : 5 familles ADDITIVES tirées des mesures pixel par pixel des réfs 04, 07, 08 (deux yeux) et 10 (deux yeux)
 * (`scripts/eye-refs/extract_iris_photos.py` -> `references/eyes/measures-iris-photos.json`, ids 04, 07, 08a, 08b, 10a, 10b). Elles s'ajoutent aux 6 de
 * `eye-iris-families.ts` et aux 4 de `eye-iris-families-photo.ts` (aucune des deux listes n'est modifiée : les 248 yeux existants gardent leur identité) ;
 * construites avec les seuls systèmes en place (`iris.layers`, `iris.detail` dont `facets` / `bubbles` / `accent`, `highlights.list`, `pupil`) : aucun moteur par référence.
 *
 * MESURÉ (constantes ci-dessous, comparées au JSON par tests/eye-iris-photo2.test.ts) : pupille / iris, aspect de la pupille (quand une étoile ou un reflet ne la coupe pas),
 * aspect du limbe (corrigé en passe 10 : le repère de l'ellipse était lu à 90° en passe 9), reflet principal, quartiles sombre / clair (centre 0,125 · milieu 0,458 · limbe 0,875),
 * teintes du haut et du bas. INTERPRÉTÉ : motifs (facettes, rayons, bulles, nombre de pointes), lueurs, valeurs de `detail`.
 * 10a : limbe coupé par la paupière (0,785 non fiable) et pupille noyée dans l'étoile (0,044, sous le plancher du schéma 0,08 -> bornée à 0,08) ; 07 : pupille coupée par le double reflet (aspect non fiable).
 */
export const PHOTO2_IRIS_FAMILIES = ['prism-star', 'emerald-facets', 'lime-cyan', 'fire-halo', 'ice-star'] as const;
export type Photo2IrisFamily = (typeof PHOTO2_IRIS_FAMILIES)[number];

type Tri = readonly [string, string, string];
export const PHOTO2_IRIS_MEASURES: Record<Photo2IrisFamily, {
  readonly ref: string; readonly pupilOverIris: number; readonly pupilAspectHW: number | null; readonly irisAspect: number | null;
  readonly specular: { readonly dx: number; readonly dy: number; readonly r: number };
  readonly dark: Tri; readonly bright: Tri; readonly vivid: Tri; readonly sectors: readonly string[]; readonly top: string; readonly bottom: string;
  /** Canthus mesurés (passes 32 et 34) : seuls ceux qui sont LISIBLES sur la référence ET adoptés par la règle d'incertitude de `measure_canthi.py` (07 : angle interne ; 10b et 10a : caroncule rouge ; 04 : angle externe). Non adoptés, consignés dans `measures-canthi.json` : 04 interne, 08a, 10a interne. */
  readonly canthus?: CanthusMeasure;
}> = {
  'prism-star': { ref: '04', pupilOverIris: 0.259, pupilAspectHW: 0.99, irisAspect: 0.978, specular: { dx: -0.669, dy: -0.49, r: 0.145 }, dark: ['#565627', '#4a371c', '#0a1115'], bright: ['#d5d3a6', '#b6dfbe', '#9ad4b6'], vivid: ['#a59f54', '#a59c59', '#58c2b0'], sectors: ['#c08243', '#69a690', '#35dab9', '#1fe5d5', '#9ac97a', '#e89563', '#40aca7', '#ae8546'], top: '#6f6365', bottom: '#99bd83', canthus: { outerAngleDeg: 132.4 } },
  'emerald-facets': { ref: '07', pupilOverIris: 0.145, pupilAspectHW: null, irisAspect: 0.931, specular: { dx: 0.433, dy: -0.399, r: 0.146 }, dark: ['#0b4627', '#176537', '#09201d'], bright: ['#6a994c', '#afe690', '#7ed398'], vivid: ['#45a249', '#59c367', '#45c091'], sectors: ['#398346', '#91b470', '#26ad6c', '#3ec88b', '#6ddf95', '#2ed99f', '#35ae6d', '#188245'], top: '#255b3f', bottom: '#96dd9b', canthus: { innerAngleDeg: 107.8 } },
  'lime-cyan': { ref: '08a', pupilOverIris: 0.162, pupilAspectHW: 1.062, irisAspect: 1.08, specular: { dx: -0.825, dy: -0.034, r: 0.053 }, dark: ['#326269', '#279f97', '#3d6351'], bright: ['#b5a283', '#caf448', '#d4da64'], vivid: ['#76918f', '#adef5b', '#d3ee46'], sectors: ['#2ca9a5', '#26a49a', '#3bba86', '#6be485', '#defb40', '#c8f64c', '#b8ee4c', '#2fa6a0'], top: '#5fac75', bottom: '#caf54b' },
  'fire-halo': { ref: '10a', pupilOverIris: 0.044, pupilAspectHW: null, irisAspect: null, specular: { dx: 0.508, dy: -0.419, r: 0.072 }, dark: ['#392657', '#181225', '#160e20'], bright: ['#73a9d1', '#f6be75', '#b08ab0'], vivid: ['#4896e4', '#e66a3a', '#6a4d7e'], sectors: ['#564b74', '#d17035', '#e67d47', '#eda662', '#f5b36d', '#e95f36', '#d96033', '#7d4256'], top: '#342b3b', bottom: '#ca9299', canthus: { caruncle: { color: '#8c2227', widthR: 0.287 } } },
  'ice-star': { ref: '10b', pupilOverIris: 0.116, pupilAspectHW: 0.935, irisAspect: 1.003, specular: { dx: 0.014, dy: -0.231, r: 0.139 }, dark: ['#2f365e', '#0a1020', '#1a2c50'], bright: ['#9f9fd9', '#6fd2e7', '#b8b7c6'], vivid: ['#6063bd', '#4fbde2', '#378ec5'], sectors: ['#4049a1', '#3695c2', '#38bee4', '#46daf2', '#59cee8', '#48c2e8', '#27a7df', '#3874ba'], top: '#2a2c4f', bottom: '#78a3bd', canthus: { caruncle: { color: '#b41319', widthR: 0.365 } } },
};
/** Réf. 08 : deux yeux de la même paire mesurés (08a 1,080 · 08b 1,202 : œil en perspective) -> l'aspect de `lime-cyan` est tiré ENTRE les deux valeurs mesurées. */
export const LIME_CYAN_ASPECT_RANGE = [1.08, 1.202] as const;
export const PHOTO2_PUPIL_FLOOR = 0.08;   // plancher du schéma (`pupil.size`) : 10a (0,044) y est ramené

export function pupilFor2(f: Photo2IrisFamily): { shape: 'round'; size: number; squash: number } {
  const M = PHOTO2_IRIS_MEASURES[f]; const p = pupilFromMeasure(M.pupilOverIris, M.pupilAspectHW);
  return { ...p, size: Math.max(PHOTO2_PUPIL_FLOOR, p.size) };
}

type Highlights = NonNullable<NonNullable<EyeInput['highlights']>['list']>;
type Detail = NonNullable<NonNullable<EyeInput['iris']>['detail']>;

function buildPhotoIris2(f: Photo2IrisFamily, rnd: () => number): PhotoIris {
  const M = PHOTO2_IRIS_MEASURES[f]; const [dC, dM, dL] = M.dark; const [, bM] = M.bright; const [vC, vM, vL] = M.vivid; const S = M.sectors; const pupil = pupilFor2(f);
  const j = (v: number, s: number): number => v + (rnd() - 0.5) * 2 * s;
  const spec = (k: number, sz: number, op = 1): Highlights[number] => ({ kind: 'reflection', anchor: 'iris', x: M.specular.dx * k + (rnd() - 0.5) * 0.06, y: M.specular.dy + (rnd() - 0.5) * 0.06, size: sz, opacity: op, confine: 'iris' }) as Highlights[number];
  const sparkle = (x: number, y: number, size: number, intensity = 0.9): Highlights[number] => ({ shape: 'sparkle', anchor: 'iris', x, y, size, intensity, confine: 'iris' }) as Highlights[number];   // passe 12 : `intensity` = halo (bloom) ; les grands éclats le réduisent (0,3) : sinon un voile gris lave l'iris
  /** ÉTOILE RAYONNANTE (passe 13) : corps `sparkle` + aiguilles (`rays`) + teinte des pointes et de l'aura (`tint`) + irrégularité déterministe (`jitter`) ; tailles calibrées sur `measures-iris-atoms.json` (Feret / rayon d'iris). */
  const flare = (x: number, y: number, size: number, o: Partial<Highlights[number]> = {}): Highlights[number] => ({ shape: 'sparkle', anchor: 'iris', x, y, size, intensity: 0.3, softness: 0.2, confine: 'iris', ...o }) as Highlights[number];
  /** Applique le rayonnement aux éclats `primary` / `secondary` d'une liste (les reflets-taches ne sont pas touchés). */
  const radiant = (l: Highlights, o: Partial<Highlights[number]>): Highlights => l.map((h) => (h.shape === 'sparkle' && h.role ? { softness: 0.2, ...h, ...o } : h) as Highlights[number]);
  // reflet principal : tache (réflexion de fenêtre : 04) ou ÉCLAT EN ÉTOILE (07, 10 : le reflet mesuré est un éclat, pas un blob)
  const hl = (star: boolean, ...extra: Highlights): Highlights => [
    star ? ({ ...sparkle(M.specular.dx, M.specular.dy, M.specular.r * 2.2, 0.3), role: 'primary' } as Highlights[number]) : ({ ...spec(1, M.specular.r * 1.25 + 0.02 * rnd()), role: 'primary' } as Highlights[number]),
    (star ? { ...sparkle(-M.specular.dx * 0.9 + (rnd() - 0.5) * 0.06, M.specular.dy + 0.04 + (rnd() - 0.5) * 0.06, M.specular.r * 2, 0.3), role: 'secondary' } : { ...spec(-0.7, M.specular.r * 0.6, 0.7), role: 'secondary', y: M.specular.dy + 0.05 }) as Highlights[number], ...extra];
  // 10b : SIX étoiles à six pointes en hexagone autour de la pupille (rayon 0,56 de l'iris, premier sommet à −90°) : l'étoile de la référence est répétée, pas unique.
  /** Écrasement vertical de l'hexagone (passe 12) : le sommet haut / bas à 0,7 sortait de la boîte de l'ouverture (règle `highlights-confined`) ; 0,8 = l'iris des enveloppes basses reste dans l'ouverture. */
  const stops = (a: string, b: string, c: string): readonly { offset: number; color: string }[] => [{ offset: 0, color: a }, { offset: 0.55, color: b }, { offset: 1, color: c }];
  switch (f) {
    case 'prism-star': // 04 : collerette dorée autour de la pupille, turquoise vif en haut à droite, orangé en bas à gauche, jaune-vert en bas (prisme), croix de lumière
      return {
        base: stops(vC, vM, dL),
        layers: [
          { color: vC, mask: 'ring', inner: 0.08, outer: 0.58, feather: 0.3, irregularity: 0.6, opacity: 0.92, glow: 0.4 },
          { color: S[3] as string, color2: S[2] as string, mask: 'sector', angleDeg: 112, span: 100, gradient: 'angular', inner: 0.55, outer: 0.93, feather: 0.5, opacity: 0.95, irregularity: 0.7 },
          { color: S[5] as string, mask: 'sector', angleDeg: j(225, 8), span: 70, inner: 0.55, outer: 0.92, feather: 0.5, opacity: 0.9, irregularity: 0.7 },
          { color: S[6] as string, mask: 'sector', angleDeg: 275, span: 50, inner: 0.35, outer: 0.9, feather: 0.5, opacity: 0.7, irregularity: 0.6 },
          { color: S[4] as string, mask: 'spot', angleDeg: 180, inner: 0.5, outer: 0.85, spotRadius: 0.28, feather: 0.6, opacity: 0.9, glow: 0.4 },
        ],
        highlights: [...hl(false), flare(0, 0, 0.4, { rays: 1.1, tint: '#ffd68a', jitter: 0.3 }), flare(0.38, 0.12, 0.2, { shape: 'star', points: 5, inner: 0.5, rays: 0.45, tint: '#9ff0e0', intensity: 0.4, jitter: 0.4 })], pupil, irisAspect: M.irisAspect, limbalRing: 0.9, fibers: 120, glow: { color: '#ffe9a0', strength: 0.1 },
        detail: { density: 1, fibreFlatten: 1, contrast: 0.9, collarette: { radius: 0.4, irregularity: 0.7, opacity: 0.5 }, innerZone: { color: vC, strength: 0.4 }, crypts: 4, accent: { color: vC, reach: 0.5, spikes: 32, opacity: 0.6 }, facets: { count: 14, rings: 2, contrast: 0.6, dispersion: 0.5, rays: 6 }, slits: { count: 34, long: 6, widthDeg: 3.8, depth: 1, inner: 0.3, outer: 0.92, taper: 0.55, curve: 8 }, rainbow: { angleDeg: 215, span: 150, inner: 0.3, outer: 0.97, hueFrom: 315, hueTo: 75, streaks: 30, opacity: 0.8 }, limbal: { width: 0.14, strength: 0.8 }, topShade: 0.35, bottomGlow: { color: S[4] as string, strength: 0.5 }, pupilHalo: 0.1, sparkles: 12 } as Detail,
        lift: 0.38, vibrance: 0.223, // calibrée par bissection sur la saturation des pics mesurée (scripts/eye-refs/calibrate-vibrance.ts)
      };
    case 'emerald-facets': // 07 : gemme à facettes, vert franc partout, plus clair en bas, collerette claire à r = 0,46, bulles dans la moitié basse, limbe presque noir ; passe 28 : `facets.shadeSide` 0,7 (le noir est un croissant d'ombre de paupière en haut, comme la réf. : 100 % des pixels sombres en moitié haute) + grappes de bulles `cluster` 0,7, parois `rim` 0,55 ; passe 14 : vide interne resserré (0,34 -> 0,22 : petite pupille à fin halo sombre comme la réf.), 36 facettes (cellules 50 -> 97 pour 105), `cut` 0,5
      return {
        base: stops(dC, '#2e8340', S[7] as string),   // passe 26 : milieu 0,55 assombri (profil radial de 07 : 140 niveaux de luminance, pas 190)
        layers: [
          { color: bM, mask: 'ring', inner: 0.4, outer: 0.58, feather: 0.4, irregularity: 0.6, opacity: 0.4, glow: 0.3 },
          { color: S[4] as string, mask: 'half', angleDeg: 180, gradient: 'radial', inner: 0.2, feather: 0.6, opacity: 0.7, glow: 0.3 },
          { color: S[0] as string, mask: 'half', angleDeg: 0, gradient: 'radial', inner: 0.2, feather: 0.5, opacity: 0.8 },
          { color: S[5] as string, mask: 'sector', angleDeg: 230, span: 70, inner: 0.3, outer: 0.9, feather: 0.5, opacity: 0.6, irregularity: 0.7 },
        ],
        highlights: [...radiant(hl(true), { size: 0.3, rays: 1.0, tint: '#8cf0a8', jitter: 0.3 }), flare(0.55, -0.3, 0.2, { shape: 'star', points: 5, inner: 0.5, rays: 0.45, tint: '#b6ffcb', jitter: 0.4 }), flare(-0.5, 0.25, 0.17, { shape: 'star', points: 5, inner: 0.5, rays: 0.35, tint: '#b6ffcb', jitter: 0.5 })], pupil, irisAspect: M.irisAspect, limbalRing: 0.85, fibers: 96, glow: { color: '#9af0b4', strength: 0.1 },
        detail: { density: 0.2, fibreFlatten: 1, contrast: 0.4, collarette: { radius: 0.46, irregularity: 0.5, opacity: 0.5 }, innerZone: { color: dC, strength: 0.5 }, crypts: 0, facets: { count: 36, rings: 4, contrast: 0.8, dispersion: 0.1, rays: 0, cut: 0.5, shard: 0.3, dust: 0.5, depth: 1, lit: '#d6ee8f', shadeSide: 0.7 }, accent: { color: '#c4e85a', reach: 0.5, spikes: 48, opacity: 0.55 }, bubbles: { count: 26, size: 0.088, opacity: 0.95, zone: 'lower', crisp: 0.8, sizeSpread: 0.8, rim: 0.55, cluster: 0.7 }, voids: [{ inner: 0.1, outer: 0.22, strength: 0.95 }, { inner: 0.8, outer: 1, strength: 0.35 }], limbal: { width: 0.15, strength: 0.6 }, topShade: 0.5, bottomGlow: { color: S[4] as string, strength: 0.5 }, pupilHalo: 0.1, sparkles: 6 } as Detail,
        lift: 0.1, vibrance: 0.45, // calibrée par bissection sur la saturation des pics mesurée (scripts/eye-refs/calibrate-vibrance.ts)
      };
    case 'lime-cyan': // 08 : style cel-shading, citron en bas, vert plus froid en haut, cyan autour d'une pupille bleue ; aspect tiré entre les deux yeux mesurés
      return {
        base: stops(vC, vM, vL),
        layers: [
          { color: S[0] as string, mask: 'ring', inner: 0.12, outer: 0.5, feather: 0.4, opacity: 0.85, glow: 0.3 },
          { color: S[0] as string, mask: 'half', angleDeg: 0, gradient: 'radial', inner: 0.15, feather: 0.55, opacity: 0.7 },
          { color: S[4] as string, mask: 'spot', angleDeg: 180, inner: 0.45, outer: 0.85, spotRadius: 0.3, feather: 0.5, opacity: 0.85, glow: 0.4 },
        ],
        highlights: hl(false, sparkle(-0.3, -0.35, 0.1)), pupil, irisAspect: LIME_CYAN_ASPECT_RANGE[0] + rnd() * (LIME_CYAN_ASPECT_RANGE[1] - LIME_CYAN_ASPECT_RANGE[0]), limbalRing: 0.8, fibers: 20, glow: { color: '#caf448', strength: 0.15 },
        detail: { density: 0.35, fibreFlatten: 1, contrast: 0.7, collarette: { radius: 0.45, irregularity: 0.4, opacity: 0.85 }, innerZone: { color: dC, strength: 0.6 }, crypts: 0, limbal: { width: 0.18, strength: 0.7 }, topShade: 0.35, bottomGlow: { color: S[4] as string, strength: 0.5 }, pupilHalo: 0.3, sparkles: 0, arcs: { ringRho: 0.62, width: 0.04, count: 3, duty: 1, color: '#ffe83a', opacity: 1 }, embers: { count: 16, ringRho: 0.4, spread: 0.12, size: 0.014, streak: 0, opacity: 0.9, color: '#8af2ff' } } as Detail,
        lift: 0.17, vibrance: 0.105, // calibrée par bissection sur la saturation des pics mesurée (scripts/eye-refs/calibrate-vibrance.ts)
      };
    case 'fire-halo': // 10a : fond violet presque noir, cœur bleu, anneau orange feu à r = 0,42, étoile à rayons blancs, braises
      return {
        base: stops(dC, dM, dL),
        layers: [
          { color: dM, mask: 'full', opacity: 0.3, feather: 0 },
          { color: vC, mask: 'ring', inner: 0.03, outer: 0.34, feather: 0.4, opacity: 0.46, glow: 0.166 },
          { color: '#ff9a5a', mask: 'ring', inner: 0.588, outer: 0.682, feather: 0.2, irregularity: 0.3, opacity: 0.5, glow: 0.46 },
          { color: '#ffe9a6', mask: 'sector', angleDeg: 205, span: 150, inner: 0.58, outer: 0.66, feather: 0.5, irregularity: 0.5, opacity: 0.77, glow: 0.7 },   // passe 42 : cœur jaune-blanc de l'anneau, côté bas / droite (réf. 10a : p90 de luminance 250 au bas, 98 en haut) : l'anneau n'est plus uniforme
          { color: '#463fa0', mask: 'ring', inner: 0.714, outer: 0.99, feather: 0.5, opacity: 0.7 },   // passe 43 : anneau, cœur et limbe recalés sur le profil radial de 10a (écart 37,7 -> 25,9 ; seuil de la passe 26 : 36 ; part sombre 0,352 pour 0,373 et luminance 83 pour 89 : passes 13 et 16) ; passe 42 : extérieur indigo (teinte médiane des pixels sombres : réf. 254°, moteur 274° avec vL violet)
        ],
        highlights: [...radiant(hl(true), { size: 0.087, rays: 1.0, tint: '#ffb070', jitter: 0.4 }), flare(0, 0, 0.1, { rays: 2.4, tint: '#9db8ff', intensity: 0.35, jitter: 0.3 }), flare(-0.45, -0.2, 0.131, { shape: 'star', points: 5, inner: 0.5, rays: 0.9, tint: '#ffc890', intensity: 0.4, jitter: 0.5 })], pupil, irisAspect: M.irisAspect, limbalRing: 0.01, fibers: 8, glow: { color: vM, strength: 0.12 },
        detail: { density: 0.248, contrast: 0.38, collarette: { radius: 0.43, irregularity: 0.6, opacity: 0.1 }, innerZone: null, crypts: 0, accent: { color: '#ff9a4a', reach: 0.9, spikes: 16, opacity: 0.3 }, voids: [{ inner: 0.1, outer: 0.23, strength: 0.85 }, { inner: 0.678, outer: 0.8, strength: 0.43 }, { inner: 0.84, outer: 1, strength: 0.1 }], embers: { count: 40, ringRho: 0.4, spread: 0.5, size: 0.024, streak: 1, opacity: 1, color: S[3] as string, shape: 'lance', scatter: 0.35 }, limbal: { width: 0.2, strength: 0.2 }, topShade: 0.674, bottomGlow: { color: vM, strength: 0.6 }, pupilHalo: 0.24, sparkles: 0 } as Detail,
        lift: 1, vibrance: 0.1, // calibrée par bissection sur la saturation des pics mesurée (scripts/eye-refs/calibrate-vibrance.ts)
      };
    case 'ice-star': // 10b : marine presque noire, cœur violet-bleu, anneau cyan givré à r = 0,46, collerette pâle au limbe, passe 40 : `iris.detail.constellation` (8 étoiles, 8 pétales sombres, cœur étoilé, mesurés sur 10b) remplace les 6 étoiles blanches saturées en reflets
      return {
        base: stops(dC, dM, dL),
        layers: [
          { color: dM, mask: 'full', opacity: 0.9, feather: 0 },
          { color: vC, mask: 'ring', inner: 0.03, outer: 0.42, feather: 0.7, opacity: 0.95, glow: 0.444 },      // passe 43 : cœur moins large et moins clair (profil de 10b : 175 -> 125 au centre, réf. 96) ; passe 42 : disque violet élargi à 0,42 (profil radial de 10b : 101-114 aux bandes 0,25-0,42, le moteur n'avait que 68-60)
          { color: vM, mask: 'ring', inner: 0.40, outer: 0.46, feather: 0.1, irregularity: 0.3, opacity: 0.776, glow: 0.5 },
          { color: '#3fb6ea', mask: 'ring', inner: 0.539, outer: 0.557, feather: 0.2, irregularity: 0.3, opacity: 0.92, glow: 0.48 },      // passe 11 : anneaux resserrés et nets -> le fond marine reste sombre entre eux (part sombre 0,06 -> ~0,2 ; réf. 0,297)
          { color: '#5cc6e6', mask: 'ring', inner: 0.6, outer: 0.8, feather: 0.6, irregularity: 0.35, opacity: 0.26 },      // passe 55 : halo cyan MESURÉ de 10b (bandes 0,45–0,75 : #6edfed / #5dc8e7 ; le moteur rendait #153049)
          { color: '#7f9fc6', mask: 'ring', inner: 0.82, outer: 0.99, feather: 0.45, irregularity: 0.8, opacity: 0.86 },      // passe 55 : collerette bleu mauve mesurée (#6f89ad), l'ancienne teinte claire lisait comme un cercle laiteux
        ],
        highlights: [...radiant(hl(true), { size: 0.104, intensity: 0.19, rays: 2, tint: '#9fe0ff', jitter: 0.3 }).map((h) => (h.role === 'secondary' ? { ...h, size: 0.087, intensity: 0.22, rays: 1.5 } : h)), flare(0, 0, 0.14, { intensity: 0.15, opacity: 0.62, points: 8, rays: 0.82, tint: '#cdb8ff', jitter: 0.3 })], pupil, irisAspect: M.irisAspect, limbalRing: 0, fibers: 0, glow: { color: vM, strength: 0.12 },
        detail: { density: 0.02, fibreFlatten: 1, contrast: 0.15, collarette: { radius: 0.46, irregularity: 0.5, opacity: 0.4 }, innerZone: null, crypts: 0, accent: { color: vM, reach: 0.7, spikes: 6, opacity: 0.85 }, arcs: { ringRho: 0.667, width: 0.09, count: 9, duty: 0.78, color: '#49c8ee', opacity: 0.756 }, constellation: { count: 8, ringRho: 0.74, jitter: 8, size: 0.154, radial: 1.3, points: 4, tint: '#fff4e2', bloom: '#58c4f2', glow: 0.55, spokes: 0.4, petals: 0.72, specks: 26, centre: 0 }, voids: [{ inner: 0.16, outer: 0.4, strength: 0.1 }], limbal: { width: 0.08, strength: 0.04 }, topShade: 0, bottomGlow: { color: vM, strength: 0.28 }, pupilHalo: 0.04, sparkles: 4 } as Detail,
        lift: 0.32, vibrance: 0.15, // calibrée par bissection sur la saturation des pics mesurée (scripts/eye-refs/calibrate-vibrance.ts)
      };
  }
}

/**
 * Passe 54 — DÉTAILS FINS relevés sur les références 04, 07, 08, 10a et 10b et qui manquaient aux cinq familles calibrées. Posés PAR-DESSUS, très peu couvrants, sans toucher aux couches
 * calibrées (tests des passes 11 à 43 rejoués) : couronne de fibres dorées et poussière blanche (04), fibres citron et points de lumière bas (07), pastille rouge au-dessus de la pupille (08a),
 * étincelles (10a), aucun pour 10b (essai refusé par la mesure de ses étoiles).
 */
type Fine = Pick<NonNullable<PhotoIris['detail']>, 'filaments' | 'grain' | 'ornaments'>;
const grain = (count: number, size: number, zone: 'all' | 'lower' | 'upper' | 'rim', color: string, opacity: number, cluster = 0.4) => ({ count, size, spread: 0.85, zone, tone: 'light' as const, delta: 0.8, opacity, soft: 0.1, ragged: 0, cluster, color });
const crown = (count: number, from: number, to: number, color: string, opacity: number) => ({ count, from, to, width: 0.006, curl: 0, clump: 0.4, light: 1, delta: 0.3, branch: 0, opacity, color });
export const PHOTO2_FINE54: Record<Photo2IrisFamily, Fine> = {
  'prism-star': { filaments: [crown(70, 0.24, 0.46, '#f2c14a', 0.6)], grain: [grain(70, 0.008, 'all', '#ffffff', 0.8)] },
  'emerald-facets': { filaments: [crown(80, 0.24, 0.45, '#d8f56a', 0.5)], grain: [grain(36, 0.01, 'lower', '#f4fff0', 0.85, 0.6)] },
  'lime-cyan': { ornaments: [{ shape: 'dot', path: 'center', orient: 'fixed', radius: 0.19, heading: 6, length: 0.04, width: 0.055, color: '#ff5a32', opacity: 0.9 }] },
  'fire-halo': { grain: [grain(26, 0.009, 'all', '#fff2d0', 0.8, 0.6)] },
  'ice-star': {},   // rien : tout grain clair ajouté au limbe fausse la mesure « étoiles seules » de 10b (test eye-pass41)
};

/** La famille + son canthus mesuré (passe 32) : `applyIrisPreset` l'applique à la forme réelle de l'œil (`eye-canthus-fit.ts`). */
export function photoIrisFamily2(f: Photo2IrisFamily, rnd: () => number): PhotoIris {
  const p = buildPhotoIris2(f, rnd); const c = PHOTO2_IRIS_MEASURES[f].canthus;
  const q = { ...p, detail: { ...(p.detail as NonNullable<PhotoIris['detail']>), ...PHOTO2_FINE54[f] }, pupilFollow: 1 };   // passe 43 : structure radiale mesurée à la taille de pupille de la référence -> elle suit le bord de la pupille quand la taille change (sans effet en réponse `fixed`)
  return c ? { ...q, canthus: c } : q;
}
