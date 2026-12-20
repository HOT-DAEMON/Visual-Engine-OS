import { mulberry32 } from '../core/prng';
import { range, type EyeInput } from './random-eye-helpers';

/**
 * Détail PALPÉBRAL ET PÉRIOCULAIRE tiré pour une paire d'yeux (passe 30) : allume, pour `generateRandomFace`, les feuilles 01 / 02 des passes 25 à 30 qui ne s'allumaient que par spec explicite
 * (tension, bords libres, pli partiel, paupières supérieure et inférieure, compression, enveloppe périoculaire + orbite anatomique, canthi, épicanthus). Le tirage vient d'un flux DÉRIVÉ (`seed ^ 0x1d11d3a1`),
 * dans un ordre FIXE : aucun autre tirage du visage ne bouge, et la MÊME valeur sert aux deux yeux (une paire est symétrique : tous les champs sont miroir-neutres).
 * Les plages sont humaines (la vérification G/A/S ne doit rien signaler) et dépendent du FINI : en aplats (`flat`), les dégradés (orbite, lac lacrymal, commissure, bombement de joue) sont inertes — on ne les allume pas
 * (paramètres orphelins) ; en `cel` l'ombre portée dure rend l'ombre du raccord à la joue lisible.
 * TAILLE : appliqué APRÈS l'ajustement au visage, sur la largeur de l'œil en pixels (`shape.width × échelle`). Sous `LID_DETAIL_FINE_PX` (le LOD retire déjà les microdétails sous ~70 px) les détails fins (tension, bords, pli partiel,
 * compression, canthi, épicanthus) feraient moins d'un demi-pixel : ils ne sont PAS allumés (paramètres orphelins) ; l'enveloppe périoculaire, l'orbite, le raccord à la joue et les paupières restent allumés (lisibles sur une tête).
 * `eyeLidDetail` absent ou `null` : yeux inchangés, octet pour octet.
 */
export type LidDetailMode = 'auto' | null;
export const LID_DETAIL_SALT = 0x1d11d3a1;
/** Largeur d'œil (px) à partir de laquelle les détails fins sont allumés. */
export const LID_DETAIL_FINE_PX = 140;
/** Passe 48 : taille minimale (largeur d'œil en pixels) du bord supérieur pointu et du tarse renflé : ce sont des formes de la paupière (pas des microdétails), lisibles bien avant 140 px ; la règle `inner-clear-visible` élague ce qui ne se voit pas. */
export const LID_EDGE_SHAPE_PX = 60;
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const r2 = (n: number): number => Math.round(n * 100) / 100;

export function lidDetailPatch(seed: number, finish: 'shaded' | 'flat' | 'cel', eye: Pick<EyeInput, 'kind'> & Obj, eyePx: number, squeeze = 0): Obj {
  const rnd = mulberry32((seed ^ LID_DETAIL_SALT) >>> 0); const R = (a: number, b: number): number => r2(range(rnd, a, b));
  // Tirages dans l'ORDRE FIXE (même si une branche n'est pas utilisée : ajouter un trait plus tard ne bouge pas les précédents).
  const sgn = (): number => (rnd() < 0.5 ? -1 : 1);   // magnitude 0,3–0,6 : une tension plus faible ne se lirait pas (orphelin)
  const tens = { upper: r2(sgn() * R(0.3, 0.6)), lower: r2(sgn() * R(0.3, 0.6)) };
  const edge = { upperSharpness: R(0.45, 0.8), lowerProfile: R(0.3, 0.7), lowerContrast: R(0.4, 0.65) };
  const span = R(0.65, 1); const continuity = R(0.7, 1);
  const upper = { bulge: R(0.3, 0.7), visibility: R(0.3, 0.7) };
  const lower = { bulge: R(0.25, 0.6), crease: { visibility: R(0.3, 0.6), curvature: R(0.3, 0.6), softness: R(0.3, 0.7), segments: 1 } };
  const peri = { visibility: 1, volume: R(0.45, 0.7), transition: R(0.35, 0.7), cheekJoin: { shadow: R(0.3, 0.55), lift: R(0.2, 0.45) }, orbit: { brow: R(0.35, 0.7), malar: R(0.3, 0.65), margin: 0 } };
  const inner = { position: R(-0.4, 0.4), depth: R(0.2, 0.5), visibility: R(0.75, 1) };
  const outer = { visibility: R(0.15, 0.4), tension: R(0.4, 0.6) };
  const comp = { upper: 0, lower: 0, follow: R(0.7, 1) };   // pilotée par `shape.openness` (expression) : sans fermeture de l'œil, `follow` n'agirait pas
  const curvature = R(0.3, 0.7);
  const margin = R(0.3, 0.6);   // passe 31 : tirage AJOUTÉ EN DERNIER (les précédents ne bougent pas) ; biseau osseux continu, lisible à toute taille (bandes de ≥ 0,09 w)
  const taper = R(0.3, 0.7);   // passe 42 : tirage AJOUTÉ EN DERNIER ; le bord supérieur converge vers les canthi, au plus à 41 % de son épaisseur (plancher : le bord inférieur, 35 %)
  const clear = R(0.55, 1); const peak = R(0.3, 0.85);   // passe 48 : tirages AJOUTÉS EN DERNIER ; pointe du bord supérieur au canthus interne (dégage la caroncule) et renflement du tarse vers le tiers externe
  if (eye.kind !== 'eye') return {};
  const lids = obj(eye.lids); const crease = obj(lids.crease); const hasCrease = Number(crease.height ?? 0.2) > 0.005;
  const canthi = obj(eye.canthi); const fold = obj(eye.epicanthicFold);
  const gradients = finish === 'shaded'; const fine = eyePx >= LID_DETAIL_FINE_PX; const inr = obj(canthi.inner); const hasInner = Number(inr.caruncle ?? 0.5) > 0.005 || !!inr.plica;
  return {
    lids: {
      ...lids,
      ...(fine ? { tension: tens, edge: { ...(gradients ? edge : { ...edge, upperSharpness: 1, lowerContrast: 0.55 }), upperTaper: taper, innerClear: hasInner ? clear : 0, tarsalPeak: peak } }
        : eyePx >= LID_EDGE_SHAPE_PX ? { edge: { upperSharpness: 1, lowerProfile: 0, lowerContrast: 0.55, upperTaper: 0, innerClear: hasInner ? clear : 0, tarsalPeak: peak } } : {}),   // passe 48 : formes du bord, sous le seuil des microdétails
      ...(squeeze >= 0.15 ? { compression: comp } : {}),   // passe 31 : plus de seuil de taille ICI — les plis ont un plancher de pixels (render/eye/legibility.ts) et la règle `compression-separated` élague ce qui ne se sépare plus
      crease: fine && hasCrease ? { ...crease, span, continuity } : crease,
      upper: gradients || finish === 'cel' ? upper : lids.upper ?? null,
      lower,
    },
    periocular: finish === 'shaded' ? { ...peri, orbit: { ...peri.orbit, margin } } : finish === 'cel' ? { visibility: 1, volume: 0, transition: peri.transition, cheekJoin: { shadow: peri.cheekJoin.shadow, lift: 0 } } : null,
    ...(fine ? { canthi: { ...canthi, inner: { ...inr, position: inner.position, ...(hasInner && gradients ? { visibility: inner.visibility } : {}), ...(gradients ? { depth: inner.depth } : {}) }, outer: { ...obj(canthi.outer), ...(Number(obj(canthi.outer).roundness ?? 0.2) >= 0.15 ? { tension: outer.tension } : {}), ...(gradients ? { visibility: outer.visibility } : {}) } } } : {}),
    ...(fine && Number(fold.amount ?? 0) > 0.005 ? { epicanthicFold: { ...fold, curvature } } : {}),
  };
}
