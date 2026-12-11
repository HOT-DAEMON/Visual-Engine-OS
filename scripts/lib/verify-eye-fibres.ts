import { check, type Check } from '../../src/verify/types';
import { FIBRE_GROWTH_FIT_MAX } from '../../src/verify/eye-iris-fibres';
import { fibreMetric } from './eye-iris-atoms';

/**
 * VÉRIFICATION DE RENDU DES FIBRES D'IRIS (passe 37) — mesurée sur les PIXELS avec le détecteur `fibre_coherence` (`scripts/eye-refs/extract_iris_atoms.py`, le MÊME code que pour les références :
 * aucune formule dupliquée ici). Une fibre est une strie RADIALE : le passe-haut angulaire de la luminance garde le même signe sur toute sa longueur, ce qu'un ombrage, un anneau ou un reste de reflet n'a pas.
 *   géométrie : `fibres-radial`  — cohérence radiale ≥ 0,50 (références : 0,569 à 0,936 ; passe 38 : flou normalisé par le masque, plus de débordement des zones exclues) ;
 *   anatomie  : `fibres-visible` — amplitude des stries radiales ≥ 1,0 niveau de luminance. Iris SANS fibres (contrôle) : 0,2 ; références : 2,54 à 22,9 ;
 *   style     : `fibres-amplitude-natural` — amplitude ≤ 34,3 (= 1,5 × le maximum mesuré sur les références, 22,85) : des stries plus fortes que toute référence font un iris « gravé ». Avertissement.
 * Ne s'applique QU'AUX irises qui déclarent des fibres (`iris.detail` ou `iris.fibers` > 0) en fini ombré : un œil en aplats (flat / cel) n'a pas de fibres peintes.
 * LIMITE (mesurée, `artefacts/eyes-pass37/rapport.json`, `sansFibresGalerie`) : le détecteur prouve la présence de stries RADIALES, pas qu'elles viennent des fibres. Sur des yeux de galerie dont on retire `fibers` et `detail`, l'amplitude reste de 0,05 à 7,7
 * (iris sans fibres déclarées de familles photo / couches radiales : mêmes valeurs qu'avec) ; seul un iris plat tombe sous le plancher (0,2). `fibres-visible` détecte donc un iris SANS aucune strie radiale, pas une fibre manquante parmi d'autres structures.
 * Constantes verrouillées par `tests/eye-pass37.test.ts` contre `references/eyes/measures-iris-coherence.json`.
 */
export const FIBRE_COHERENCE_MIN = 0.5;
export const FIBRE_AMP_FLOOR = 1.0;
export const FIBRE_AMP_MAX = 34.3;
export interface FibreEvidence { readonly coherence: number | null; readonly radialAmp: number | null }
type EyeLike = { finish?: string; iris?: { fibers?: number; detail?: unknown } };

export const wantsFibres = (e: EyeLike): boolean => (e.finish ?? 'shaded') === 'shaded' && (!!e.iris?.detail || (e.iris?.fibers ?? 0) > 0);

/** Mesure (rendu à l'échelle 3,2 puis détecteur Python, ≈ 2 s). */
export const fibreEvidence = (eye: Record<string, unknown>, light?: { azimuthDeg: number; elevationDeg: number }): FibreEvidence => fibreMetric<FibreEvidence>(eye, 'coherence', light);

/** Les trois contrôles pour une mesure donnée (fonction pure : testable avec des mesures fabriquées, contrôles négatifs compris). Mesure absente (fenêtres exploitables < 1) = échec. */
export function checkFibreEvidence(ev: FibreEvidence): Check[] {
  const coh = ev.coherence ?? 0, amp = ev.radialAmp ?? 0;
  return [
    check('geometry', 'fibres-radial', '>=', coh, FIBRE_COHERENCE_MIN, 'les stries de l’iris ne sont pas radiales (ombrage ou anneau pris pour des fibres)'),
    check('anatomy', 'fibres-visible', '>=', amp, FIBRE_AMP_FLOOR, 'l’iris déclare des fibres mais le rendu n’en montre aucune (amplitude des stries radiales sous le plancher)'),
    check('style', 'fibres-amplitude-natural', '<=', amp, FIBRE_AMP_MAX, 'stries plus fortes que toute référence mesurée (iris gravé)', 'warn'),
  ];
}

/**
 * Passe 38 — croissance de densité des fibres (EYE-04N) MESURÉE sur le rendu (`fibre_rings` : densité par degré à ρ 0,90 / ρ 0,50, même détecteur que sur les références) ≤ `FIBRE_GROWTH_MAX` (1,8 = maximum des références).
 * Médiane des références : 0,98. Sans objet si l'iris fait moins de 60 px de rayon (détecteur peu fiable, mesure à l'échelle 3,2) ou si la croissance n'est pas mesurable. Avertissement (anatomie).
 */
export interface GrowthEvidence { readonly growth: number | null; readonly radiusPx: number }
export const fibreGrowth = (eye: Record<string, unknown>): GrowthEvidence => fibreMetric<GrowthEvidence>(eye, 'rings');
export function checkFibreGrowth(ev: GrowthEvidence): Check[] {
  if (ev.growth === null || ev.radiusPx < 60) return [];
  return [check('anatomy', 'fibres-density-growth', '<=', ev.growth, FIBRE_GROWTH_FIT_MAX, 'la densité des fibres croît plus vite avec le rayon que le maximum mesuré sur les références (2,04, croissance ajustée) : voir `iris.detail.fibreFlatten`', 'warn')];
}
