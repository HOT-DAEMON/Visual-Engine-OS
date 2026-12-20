import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src';

/**
 * PREUVE VISUELLE de consommation des paramètres : pour chaque paramètre exposé par l'œil (enveloppe, canthi, pli, iris, pupille, reflets, cils, sourcil, regard…),
 * on rend l'œil de base avec la valeur BASSE puis HAUTE et on compte les pixels qui changent réellement (rastérisation resvg). Un paramètre lu par le code
 * mais sans effet visible aurait un compte nul : tests/eye-params-consumed.test.ts échoue alors. `region` documente OÙ l'effet doit apparaître.
 */
export type Spec = Record<string, unknown>;
export interface Sweep {
  readonly path: string; readonly lo: unknown; readonly hi: unknown; readonly region: string; readonly minPixels?: number;
  /** Pré-requis posés sur BASE avant le balayage (passe 29) : un paramètre qui n'agit que sur une brique allumée (tension inférieure → `lids.lower`, courbure d'épicanthus → pli présent). */
  readonly needs?: readonly (readonly [path: string, value: unknown])[];
}

export const BASE: Spec = {
  seed: 7,
  shape: { width: 300, height: 170, tiltDeg: 6, upperFraction: 0.62, openness: 1, style: 'almond', outerSide: 'right' },
  canthi: { inner: { roundness: 0.4, caruncle: 0.5 }, outer: { roundness: 0.2 } },
  epicanthicFold: { amount: 0, reach: 0.6 },
  lids: { crease: { height: 0.3, depth: 0.6 } },
  iris: { radius: 0.42, aspect: 1, fibers: 48, limbalRing: 0.5 },
  pupil: { shape: 'round', size: 0.36 },
  highlights: { primary: { size: 0.22, opacity: 1 }, secondary: { size: 0.1, opacity: 0.7 } },
  lashes: { upper: { count: 18, length: 0.24, curl: 0.5, sweep: 24 }, lower: { count: 6 } },
  eyebrow: { gap: 0.3, thickness: 0.12, arch: 0.5, tiltDeg: 4, length: 1.1, taper: 0.6, hairs: 60 },
  gaze: { yawDeg: 0, pitchDeg: 0, travel: 1 },
  expression: { kind: 'neutral', intensity: 1 },
};

export const SWEEPS: readonly Sweep[] = [
  { path: 'shape.width', lo: 240, hi: 340, region: 'toute l’ouverture' },
  { path: 'shape.height', lo: 120, hi: 220, region: 'toute l’ouverture' },
  { path: 'shape.tiltDeg', lo: -8, hi: 18, region: 'canthi, cils, pli' },
  { path: 'shape.upperFraction', lo: 0.45, hi: 0.78, region: 'paupière haute / basse' },
  { path: 'shape.openness', lo: 0.45, hi: 1.1, region: 'hauteur d’ouverture' },
  { path: 'shape.style', lo: 'almond', hi: 'chibi', region: 'silhouette' },
  { path: 'canthi.inner.roundness', lo: 0, hi: 1, region: 'canthus interne' },
  { path: 'canthi.inner.caruncle', lo: 0, hi: 1, region: 'caroncule', minPixels: 20 },
  { path: 'canthi.outer.roundness', lo: 0, hi: 1, region: 'canthus externe' },
  { path: 'epicanthicFold.amount', lo: 0, hi: 1, region: 'pli épicanthique', minPixels: 40 },
  { path: 'lids.crease.height', lo: 0, hi: 0.5, region: 'pli palpébral' },
  { path: 'iris.radius', lo: 0.3, hi: 0.5, region: 'iris' },
  { path: 'iris.aspect', lo: 0.9, hi: 1.25, region: 'iris' },
  { path: 'iris.fibers', lo: 20, hi: 90, region: 'texture de l’iris', minPixels: 60 },
  { path: 'iris.limbalRing', lo: 0, hi: 1, region: 'limbe', minPixels: 60 },
  // Détail atomique de l'iris (facettes de gemme, bulles de cristal) : `iris.detail` absent de BASE, créé par le chemin ; `lo: undefined` = brique absente.
  { path: 'iris.detail.facets', lo: undefined, hi: { count: 20, rings: 3, contrast: 0.8 }, region: 'facettes d’iris (présence)', minPixels: 1500 },
  { path: 'iris.detail.facets.count', lo: 8, hi: 34, region: 'facettes d’iris', minPixels: 1500 },
  { path: 'iris.detail.facets.rings', lo: 1, hi: 4, region: 'facettes d’iris', minPixels: 1500 },
  { path: 'iris.detail.facets.contrast', lo: 0.05, hi: 1, region: 'facettes d’iris (ton, biseau)', minPixels: 1500 },
  { path: 'iris.detail.bubbles', lo: undefined, hi: { count: 12, size: 0.09, opacity: 0.9, zone: 'lower' }, region: 'bulles d’iris (présence)', minPixels: 300 },
  { path: 'iris.detail.bubbles.count', lo: 2, hi: 24, region: 'bulles d’iris', minPixels: 300 },
  { path: 'iris.detail.bubbles.size', lo: 0.03, hi: 0.18, region: 'bulles d’iris', minPixels: 300 },
  { path: 'iris.detail.bubbles.opacity', lo: 0.1, hi: 1, region: 'bulles d’iris', minPixels: 300 },
  { path: 'iris.detail.bubbles.zone', lo: 'lower', hi: 'all', region: 'bulles d’iris (zone)', minPixels: 300 },
  { path: 'pupil.size', lo: 0.2, hi: 0.5, region: 'pupille' },
  { path: 'pupil.shape', lo: 'round', hi: 'slit_vertical', region: 'pupille' },
  // Passe 47 — silhouettes organiques, courbure des côtés, profondeur de la pupille, inclinaison de la caroncule (preuve en pixels : la région change, le reste de l'œil non)
  { path: 'pupil.shape', lo: 'round', hi: 'lens', region: 'pupille (lentille féline)', minPixels: 100 }, { path: 'pupil.shape', lo: 'round', hi: 'teardrop', region: 'pupille (goutte)', minPixels: 100 },
  { path: 'pupil.shape', lo: 'round', hi: 'heart', region: 'pupille (cœur)', minPixels: 100 }, { path: 'pupil.shape', lo: 'round', hi: 'crescent', region: 'pupille (croissant)', minPixels: 100 },
  { path: 'pupil.lobes.curve', lo: 0, hi: -0.7, region: 'bords de la pupille en étoile (côtés concaves)', minPixels: 60, needs: [['pupil.shape', 'star'], ['pupil.lobes.count', 5], ['pupil.size', 0.5]] },
  { path: 'pupil.lobes.curve', lo: 0, hi: 0.7, region: 'bords de la pupille en étoile (côtés convexes)', minPixels: 60, needs: [['pupil.shape', 'star'], ['pupil.lobes.count', 5], ['pupil.size', 0.5]] },
  { path: 'pupil.depth.core', lo: null, hi: '#3a6bff', region: 'cœur de la pupille', minPixels: 100, needs: [['pupil.size', 0.5]] },
  { path: 'pupil.depth.coreSize', lo: 0.2, hi: 1, region: 'étendue du cœur de la pupille', minPixels: 60, needs: [['pupil.size', 0.5], ['pupil.depth.core', '#3a6bff']] },
  { path: 'pupil.depth.focus', lo: -1, hi: 1, region: 'décalage vertical du cœur', minPixels: 60, needs: [['pupil.size', 0.5], ['pupil.depth.core', '#3a6bff']] },
  { path: 'pupil.depth.coreOpacity', lo: 0.2, hi: 1, region: 'opacité du cœur', minPixels: 60, needs: [['pupil.size', 0.5], ['pupil.depth.core', '#3a6bff']] },
  { path: 'pupil.depth.rim', lo: null, hi: '#9ad0ff', region: 'liseré interne de la pupille', minPixels: 40, needs: [['pupil.size', 0.5]] },
  { path: 'pupil.depth.rimWidth', lo: 0.04, hi: 0.3, region: 'épaisseur du liseré interne', minPixels: 30, needs: [['pupil.size', 0.5], ['pupil.depth.rim', '#9ad0ff']] },
  { path: 'pupil.depth.rimOpacity', lo: 0.1, hi: 1, region: 'opacité du liseré interne', minPixels: 30, needs: [['pupil.size', 0.5], ['pupil.depth.rim', '#9ad0ff']] },
  { path: 'pupil.depth.shade', lo: 0, hi: 0.9, region: 'ombre de paupière sur le cœur', minPixels: 60, needs: [['pupil.size', 0.5], ['pupil.depth.core', '#3a6bff']] },
  { path: 'canthi.inner.tilt', lo: 0, hi: 24, region: 'caroncule (inclinaison du bout libre)', minPixels: 30, needs: [['canthi.inner.caruncle', 1.2]] },
  { path: 'highlights.primary.size', lo: 0.1, hi: 0.3, region: 'reflet principal' },
  { path: 'highlights.secondary.size', lo: 0.05, hi: 0.18, region: 'reflet secondaire', minPixels: 30 },
  // Cornée (EYE-03C→H, OPT-02) : `cornea` absent de BASE, créé par le chemin (les autres champs gardent leur défaut) ; la réfraction se lit sur la pupille et le halo sur la sclère voisine du limbe.
  { path: 'cornea.curvature', lo: 0.35, hi: 1.05, region: 'pupille (taille apparente)', minPixels: 60 },
  { path: 'cornea.depth', lo: 0.25, hi: 1.1, region: 'pupille (taille apparente)', minPixels: 60 },
  { path: 'cornea.index', lo: 1.1, hi: 1.9, region: 'pupille (taille apparente)', minPixels: 60 },
  { path: 'cornea.refraction', lo: 0, hi: 3, region: 'pupille (taille apparente)', minPixels: 150 },
  { path: 'cornea.haze', lo: 0, hi: 1, region: 'sclère au limbe (transition cornéosclérale)', minPixels: 100 },
  // Bords palpébraux irréguliers (EYE-07E) : `microdetail.edge` ; le LOD explicite à 8 px retire le festonnage fin (EYE-07).
  { path: 'microdetail.edge.irregularity', lo: 0, hi: 1, region: 'bords libres des paupières', minPixels: 100 },
  { path: 'microdetail.edge.grain', lo: 0, hi: 1, region: 'bords libres des paupières (festonnage)', minPixels: 40 },
  // Petits plis des canthi (EYE-07G) : `microdetail.canthusLines` ; la preuve se lit hors de l'ouverture (coin externe en éventail, sous le canthus interne).
  { path: 'microdetail.canthusLines', lo: undefined, hi: { outer: 0.6, count: 4, spread: 0.6, inner: 0.5 }, region: 'plis des canthi (présence)', minPixels: 60 },
  { path: 'microdetail.canthusLines.outer', lo: 0.05, hi: 1, region: 'ridules du coin externe (longueur, opacité)', minPixels: 40 },
  { path: 'microdetail.canthusLines.count', lo: 1, hi: 6, region: 'ridules du coin externe (nombre)', minPixels: 30 },
  { path: 'microdetail.canthusLines.spread', lo: 0, hi: 1, region: 'ridules du coin externe (éventail)', minPixels: 20 },
  { path: 'microdetail.canthusLines.inner', lo: 0, hi: 1, region: 'pli sous le canthus interne', minPixels: 20 },
  // Passe 28 — contact des paupières (EYE-03H), surface antérieure de la cornée (EYE-03E), microrelief cutané (EYE-07D), limbe net (EYE-03C).
  { path: 'microdetail.lidContact', lo: undefined, hi: { depth: 0.8, lower: 0.8, softness: 0.5 }, region: 'ombre de contact des paupières sur le globe (présence)', minPixels: 100 },
  { path: 'microdetail.lidContact.depth', lo: 0, hi: 1, region: 'ombre sous la paupière haute', minPixels: 80 },
  { path: 'microdetail.lidContact.lower', lo: 0, hi: 1, region: 'ombre de la paupière basse', minPixels: 60 },
  { path: 'microdetail.surface', lo: undefined, hi: { gloss: 0.8, wear: 0.3 }, region: 'surface de la cornée (présence)', minPixels: 100 },
  { path: 'microdetail.surface.gloss', lo: 0, hi: 1, region: 'arc spéculaire du limbe côté lumière', minPixels: 100 },
  { path: 'microdetail.surface.wear', lo: 0, hi: 1, region: 'voile et éclats sur la cornée', minPixels: 100 },
  { path: 'microdetail.skinRelief', lo: undefined, hi: { pores: 0.8, lines: 0.6, bump: 0.8 }, region: 'peau périoculaire hors ouverture (présence)', minPixels: 100 },
  { path: 'microdetail.skinRelief.pores', lo: 0, hi: 1, region: 'pores de la peau haute et basse', minPixels: 60 },
  { path: 'microdetail.skinRelief.lines', lo: 0, hi: 1, region: 'ridules le long des paupières', minPixels: 40 },
  { path: 'microdetail.skinRelief.bump', lo: 0, hi: 1, region: 'amplitude ombre / liseré du relief', minPixels: 30 },
  { path: 'lids.upper', lo: undefined, hi: { bulge: 0.8, visibility: 0.8 }, region: 'peau de la paupière supérieure (présence)', minPixels: 300 },
  { path: 'lids.upper.bulge', lo: 0, hi: 1, region: 'dôme éclairé entre le bord libre et le pli', minPixels: 300 },
  { path: 'lids.upper.visibility', lo: 0, hi: 1, region: 'ton de la peau de la paupière', minPixels: 300 },
  { path: 'canthi.inner.relief', lo: 0, hi: 1, region: 'caroncule (liseré, modelé, reflet humide)', minPixels: 30 },
  { path: 'microdetail.tearFilm.ridge', lo: 0, hi: 1, region: 'liseré du bord lacrymal (tiers interne)', minPixels: 40 },
  // Passe 29 — tension des paupières, bords libres, pli partiel, périoculaire / raccord paupière-joue, canthi, épicanthus.
  { path: 'lids.tension.upper', lo: -0.9, hi: 0.9, needs: [['lids.upper', { bulge: 1, visibility: 1 }]], region: 'bande de peau de la paupière haute et netteté du pli', minPixels: 200 },
  { path: 'lids.tension.lower', lo: -0.9, hi: 0.9, needs: [['lids.lower', { bulge: 0.8, crease: {} }]], region: 'bourrelet et pli de la paupière basse', minPixels: 100 },
  { path: 'lids.edge.upperSharpness', lo: 1, hi: 0.1, region: 'bord libre supérieur (halo, trait)', minPixels: 60 },
  { path: 'lids.edge.lowerProfile', lo: 0, hi: 1, region: 'bord libre inférieur (tiers externe plus épais)', minPixels: 40 },
  { path: 'lids.edge.lowerContrast', lo: 0.1, hi: 1, region: 'bord libre inférieur (encre)', minPixels: 20 },
  { path: 'lids.edge.upperTaper', lo: 0, hi: 1, region: 'bord libre supérieur (convergence aux canthi)', minPixels: 30 },
  { path: 'lids.edge.innerClear', lo: 0, hi: 1, region: 'bord libre supérieur au canthus interne (pointe, caroncule dégagée)', minPixels: 25 },
  { path: 'lids.edge.tarsalPeak', lo: 0, hi: 1, region: 'bord libre supérieur (tarse renflé vers le tiers externe)', minPixels: 25 },
  { path: 'lids.crease.span', lo: 1, hi: 0.4, region: 'pli et ombre côté interne', minPixels: 60 },
  { path: 'lids.crease.continuity', lo: 1, hi: 0, region: 'vides du trait du pli', minPixels: 8 },
  { path: 'periocular.visibility', lo: 0, hi: 1, needs: [['periocular.cheekJoin', { shadow: 0.6, lift: 0.4 }]], region: 'anneau orbitaire et raccord à la joue (gain)', minPixels: 300 },
  { path: 'periocular.volume', lo: 0, hi: 1, region: 'creux orbitaire et rebord clair', minPixels: 300 },
  { path: 'periocular.transition', lo: 0, hi: 1, needs: [['periocular.cheekJoin', { shadow: 0.6, lift: 0.4 }]], region: 'étalement de l’anneau et du raccord', minPixels: 300 },
  { path: 'periocular.cheekJoin', lo: undefined, hi: { shadow: 0.8, lift: 0.6 }, needs: [['periocular.volume', 0]], region: 'raccord paupière-joue (présence)', minPixels: 200 },
  { path: 'periocular.cheekJoin.shadow', lo: 0, hi: 1, needs: [['periocular.volume', 0]], region: 'ombre du sillon sous-orbitaire', minPixels: 150 },
  { path: 'periocular.cheekJoin.lift', lo: 0, hi: 1, needs: [['periocular.volume', 0], ['shape.height', 70]],   // œil bas : le bombement de joue (0,6 h sous le bord) tient dans le cadre du balayage
    region: 'bombement de la joue', minPixels: 60 },
  { path: 'canthi.inner.position', lo: -1, hi: 1, region: 'ancrage de la caroncule', minPixels: 20 },
  { path: 'canthi.inner.depth', lo: 0, hi: 1, region: 'lac lacrymal (ombre)', minPixels: 30 },
  { path: 'canthi.outer.visibility', lo: 0, hi: 1, region: 'commissure du canthus externe (ombre)', minPixels: 30 },
  { path: 'canthi.outer.tension', lo: 0, hi: 1, needs: [['canthi.outer.roundness', 0.6]], region: 'coin externe (angle)', minPixels: 60 },
  { path: 'epicanthicFold.curvature', lo: 0, hi: 1, needs: [['epicanthicFold.amount', 0.8]], region: 'arête du pli épicanthique', minPixels: 20 },
  // Passe 30 — compression des paupières, orbite anatomique, visibilité propre du canthus interne.
  { path: 'lids.compression.upper', lo: 0, hi: 1, region: 'pli de peau repoussée au-dessus du pli palpébral et cale d’ombre', minPixels: 60 },
  { path: 'lids.compression.lower', lo: 0, hi: 1, needs: [['lids.lower', { bulge: 0.5, crease: null }], ['shape.height', 90]], region: 'bourrelet gonflé et plis du raccord paupière-joue', minPixels: 120 },
  { path: 'lids.compression.follow', lo: 0, hi: 1, needs: [['shape.openness', 0.45], ['lids.lower', { bulge: 0.5, crease: null }], ['shape.height', 120]], region: 'plis déclenchés par la fermeture de l’œil (`shape.openness`)', minPixels: 100 },
  { path: 'canthi.inner.visibility', lo: 1, hi: 0, region: 'caroncule et plica (opacité)', minPixels: 20 },
  { path: 'periocular.orbit', lo: undefined, hi: { brow: 0.8, malar: 0.8 }, needs: [['periocular.volume', 0.7], ['shape.width', 170], ['shape.height', 70]], region: 'orbite anatomique (présence)', minPixels: 400 },
  { path: 'periocular.orbit.brow', lo: 0, hi: 1, needs: [['periocular.volume', 0.7], ['periocular.orbit', { malar: 0 }], ['shape.width', 170], ['shape.height', 70]], region: 'ombre de l’arcade, paroi médiale, rebord clair', minPixels: 300 },
  { path: 'periocular.orbit.malar', lo: 0, hi: 1, needs: [['periocular.volume', 0.7], ['periocular.orbit', { brow: 0 }], ['shape.width', 170], ['shape.height', 70]], region: 'gouttière lacrymale et reflet de la pommette', minPixels: 200 },
  { path: 'periocular.orbit.margin', lo: 0, hi: 1, needs: [['periocular.volume', 0.7], ['periocular.orbit', { brow: 0, malar: 0 }], ['lids.lower', { bulge: 0.4, crease: null }], ['shape.width', 170], ['shape.height', 70]], region: 'marge orbitaire osseuse : biseau ombre / crête au-dessus du pli et sous le bourrelet', minPixels: 300 },
  { path: 'iris.detail.limbal.sharpness', lo: 0, hi: 1, region: 'liseré du limbe (iris)', minPixels: 30 },
  // Passe 38 — aplatissement de la densité des fibres (EYE-04N) : les fibres fines naissent plus près de la pupille.
  { path: 'iris.detail.fibreFlatten', lo: 0, hi: 1, region: 'fibres fines du stroma (départ plus proche de la pupille)', minPixels: 200 },
  { path: 'lashes.upper.count', lo: 8, hi: 30, region: 'cils hauts' },
  { path: 'lashes.upper.length', lo: 0.12, hi: 0.34, region: 'cils hauts' },
  { path: 'lashes.upper.curl', lo: 0.1, hi: 0.95, region: 'cils hauts' },
  { path: 'lashes.upper.sweep', lo: 5, hi: 45, region: 'cils hauts' },
  { path: 'lashes.lower.count', lo: 0, hi: 12, region: 'cils bas', minPixels: 40 },
  { path: 'eyebrow.thickness', lo: 0.06, hi: 0.2, region: 'sourcil' },
  { path: 'eyebrow.arch', lo: 0.1, hi: 0.9, region: 'sourcil' },
  { path: 'eyebrow.tiltDeg', lo: -6, hi: 14, region: 'sourcil' },
  { path: 'eyebrow.gap', lo: 0.15, hi: 0.55, region: 'sourcil' },
  { path: 'gaze.yawDeg', lo: -25, hi: 25, region: 'iris + pupille + reflets (suivent le regard)' },
  { path: 'gaze.pitchDeg', lo: -18, hi: 18, region: 'iris + pupille + reflets' },
  { path: 'expression.kind', lo: 'neutral', hi: 'angry', region: 'paupières, sourcil' },
];

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
export function withPath(base: Spec, path: string, value: unknown): Spec {
  const out = clone(base);
  const keys = path.split('.');
  let cur = out as Record<string, unknown>;
  for (const k of keys.slice(0, -1)) cur = (cur[k] ??= {}) as Record<string, unknown>;
  cur[keys[keys.length - 1] as string] = value;
  return out;
}

export const W = 460, H = 380;
export function renderEyeRgba(eye: Spec): Uint8Array {
  const r = compileScene({ width: W, height: H, background: '#d9b8a0', objects: [{ kind: 'eye', id: 'e', transform: { x: W / 2, y: H - 100 }, ...eye }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as unknown as Uint8Array;
}

/** Nombre de pixels dont l'écart cumulé (R+G+B) dépasse `thr`. */
export function changedPixels(a: Uint8Array, b: Uint8Array, thr = 24): number {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs((a[i] as number) - (b[i] as number)) + Math.abs((a[i + 1] as number) - (b[i + 1] as number)) + Math.abs((a[i + 2] as number) - (b[i + 2] as number)) > thr) n++;
  return n;
}

export function sweepResult(s: Sweep, base: Spec = BASE): { changed: number; lo: Uint8Array; hi: Uint8Array } {
  const ready = (s.needs ?? []).reduce((b, [p, v]) => withPath(b, p, v), base);
  const lo = renderEyeRgba(withPath(ready, s.path, s.lo));
  const hi = renderEyeRgba(withPath(ready, s.path, s.hi));
  return { changed: changedPixels(lo, hi), lo, hi };
}
