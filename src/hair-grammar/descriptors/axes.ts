import type { Prop } from '../structure/state';

/**
 * AXES DU VECTEUR DE DESCRIPTEURS (docs/HAIR-DESCRIPTORS.md). Un descripteur n'est pas un calque : c'est un nombre MESURÉ (ou déduit, ou inconnu) dans un repère de tête normalisé (`mask.ts`).
 * Chaque axe dit : de quoi il dépend (`needs`), si deux sources de natures différentes peuvent être comparées (`comparable`), et sa TOLÉRANCE `tol` = demi-largeur minimale d'une plage de famille.
 * `tol` est un PLANCHER DE MESURE (bruit de la grille 0,02 H, de la fermeture 3×3 et du seuil de comptage), pas une largeur de famille : la largeur vient des membres (min − tol … max + tol). Elle n'est PAS ajustée sur l'écart-type des graines ;
 * `scripts/hair-grammar/calibrate-tol.ts` publie le rapport tol / σ-graines (artefacts/hair-descriptors-pass23/data/tol-calibration.md) : les axes « trop serrés » sont ceux dont la plage ne tient que grâce aux membres (docs/HAIR-DESCRIPTORS-REMAINING.md).
 *  - `needs: 'face'` : exige un visage ancré (sommet + menton) ; `'scale'` : exige une échelle (tête ou face) ; `'none'` : dimensionnel indépendant du visage.
 *  - `comparable: 'any'` : mesurable à l'identique sur un masque de référence ou une coiffure générée ; `'same-kind'` : n'a de sens qu'entre sources de même nature (traits d'une illustration ≠ mèches du moteur).
 */
export type AxisGroup = 'mass' | 'layout' | 'strand' | 'tone';
export interface AxisDef { readonly id: string; readonly group: AxisGroup; readonly unit: string; readonly needs: 'none' | 'scale' | 'face'; readonly comparable: 'any' | 'same-kind'; readonly tol: number; readonly doc: string; /** vrai : la valeur est comparée en MAGNITUDE (une coiffure et son miroir sont la même coiffure ; le signe n'est pas une information de famille) */ readonly mirror?: true }

export const AXES = [
  // — masses (silhouette) : raster d'encre visible, repère de tête —
  { id: 'mass.cover', group: 'mass', unit: 'H²', needs: 'scale', comparable: 'any', tol: 0.12, doc: 'aire d\'encre visible' },
  { id: 'mass.spanW', group: 'mass', unit: 'H', needs: 'scale', comparable: 'any', tol: 0.08, doc: 'largeur totale de la chevelure' },
  { id: 'mass.above', group: 'mass', unit: 'H', needs: 'face', comparable: 'any', tol: 0.06, doc: 'hauteur au-dessus du sommet du crâne (inconnue si l\'image coupe le haut)' },
  { id: 'mass.below', group: 'mass', unit: 'H', needs: 'face', comparable: 'any', tol: 0.08, doc: 'retombée sous le menton (inconnue si l\'image coupe le bas)' },
  { id: 'mass.balance', group: 'mass', unit: '[-1,1]', needs: 'face', comparable: 'any', tol: 0.12, mirror: true, doc: 'encre à droite − à gauche de l\'axe du visage (comparée en magnitude : le miroir est la même coiffure)' },
  { id: 'mass.symmetry', group: 'mass', unit: '[0,1]', needs: 'face', comparable: 'any', tol: 0.08, doc: 'recouvrement de la silhouette avec son miroir' },
  { id: 'mass.lobes', group: 'mass', unit: 'nombre', needs: 'face', comparable: 'any', tol: 0.5, doc: 'masses détachées du crâne au-dessus des oreilles (chignons, touffes)' },
  { id: 'mass.lobeSize', group: 'mass', unit: 'H²', needs: 'face', comparable: 'any', tol: 0.05, doc: 'aire du plus gros lobe' },
  { id: 'mass.lobeT', group: 'mass', unit: 'H', needs: 'face', comparable: 'any', tol: 0.1, doc: 'hauteur (t) du centre du plus gros lobe' },
  { id: 'mass.peaks', group: 'mass', unit: 'nombre', needs: 'face', comparable: 'any', tol: 0.5, doc: 'sommets marqués du contour supérieur (un chignon = 1, deux chignons = 2)' },
  { id: 'mass.peakGap', group: 'mass', unit: 'H', needs: 'face', comparable: 'any', tol: 0.08, doc: 'écart horizontal entre les deux sommets les plus hauts (inconnu s\'il y en a moins de deux)' },
  { id: 'mass.fringe', group: 'mass', unit: '[0,1]', needs: 'face', comparable: 'any', tol: 0.1, doc: 'part de la bande du front couverte par l\'encre' },
  { id: 'mass.holes', group: 'mass', unit: '[0,1]', needs: 'scale', comparable: 'any', tol: 0.04, doc: 'espace négatif enclos / encre (trous de la silhouette)' },
  { id: 'mass.outline', group: 'mass', unit: 'ratio', needs: 'scale', comparable: 'any', tol: 0.2, doc: 'complexité du contour : périmètre / périmètre du disque de même aire' },
  { id: 'lay.hairline', group: 'layout', unit: 'H', needs: 'face', comparable: 'any', tol: 0.08, doc: 'ordonnée t du bas de la frange sur l\'axe (front dégagé si petite)' },
  // — mèches (statistiques par trait ou par mèche ; nature `stroke` ou `lock`) —
  { id: 'str.count', group: 'strand', unit: 'nombre', needs: 'none', comparable: 'same-kind', tol: 10, doc: 'nombre de traits (références) ou de mèches (moteur)' },
  { id: 'str.len', group: 'strand', unit: 'H', needs: 'scale', comparable: 'same-kind', tol: 0.03, doc: 'longueur médiane' },
  { id: 'str.lenP90', group: 'strand', unit: 'H', needs: 'scale', comparable: 'same-kind', tol: 0.08, doc: 'longueur du 90e centile' },
  { id: 'str.wid', group: 'strand', unit: 'H', needs: 'scale', comparable: 'same-kind', tol: 0.01, doc: 'largeur moyenne médiane' },
  { id: 'str.head', group: 'strand', unit: 'ratio', needs: 'none', comparable: 'same-kind', tol: 0.25, doc: 'largeur de la TÊTE de mèche (premier quart, côté racine) / largeur moyenne' },
  { id: 'str.body', group: 'strand', unit: 'ratio', needs: 'none', comparable: 'same-kind', tol: 0.2, doc: 'largeur du CORPS (moitié centrale) / largeur moyenne' },
  { id: 'str.tail', group: 'strand', unit: 'ratio', needs: 'none', comparable: 'same-kind', tol: 0.25, doc: 'largeur de la QUEUE (dernier quart, côté pointe) / largeur moyenne' },
  { id: 'str.curv', group: 'strand', unit: '1/H', needs: 'scale', comparable: 'same-kind', tol: 1.5, doc: 'courbure absolue moyenne médiane' },
  { id: 'str.infl', group: 'strand', unit: '1/H', needs: 'scale', comparable: 'same-kind', tol: 2, doc: 'inflexions par unité de longueur' },
  { id: 'str.flow', group: 'strand', unit: '[0,1]', needs: 'none', comparable: 'same-kind', tol: 0.1, doc: 'cohérence d\'écoulement (longueur résultante moyenne des cordes, angle doublé)' },
  { id: 'str.perGroup', group: 'strand', unit: 'nombre', needs: 'none', comparable: 'same-kind', tol: 3, doc: 'nombre médian de traits / mèches par groupe' },
  // — matière et couleur —
  { id: 'tone.root', group: 'tone', unit: '[0,1]', needs: 'none', comparable: 'same-kind', tol: 0.08, doc: 'luminance à la racine (0 noir, 1 papier)' },
  { id: 'tone.mid', group: 'tone', unit: '[0,1]', needs: 'none', comparable: 'same-kind', tol: 0.08, doc: 'luminance au milieu' },
  { id: 'tone.tip', group: 'tone', unit: '[0,1]', needs: 'none', comparable: 'same-kind', tol: 0.08, doc: 'luminance à la pointe' },
  { id: 'tone.solid', group: 'tone', unit: '[0,1]', needs: 'scale', comparable: 'same-kind', tol: 0.06, doc: 'part de l\'encre en noir franc (contour / ombre) — séparation contour-remplissage' },
] as const satisfies readonly AxisDef[];

export type AxisId = (typeof AXES)[number]['id'];
export const AXIS_IDS: readonly AxisId[] = AXES.map((a) => a.id);
/**
 * Deux questions distinctes (docs/HAIR-FAMILY-VALIDATION.md). FORME : « est-ce la même COUPE ? » — silhouette et disposition des masses (`mass.*`, `lay.*`), mesurées à l'identique sur n'importe quelle source.
 * TEXTURE : « est-ce le même TRAIT / la même matière ? » — statistiques de mèches et de ton (`str.*`, `tone.*`), qui dépendent de l'illustrateur, de la résolution et du support autant que de la coiffure
 * (h14 : 485 rubans ; h09 : 185 — pour le même type de coupe). L'appartenance à une famille se juge sur la FORME ; la TEXTURE se juge contre le style visé (couche « style » de la vérification), jamais contre une autre coupe.
 */
export const SHAPE_AXES: readonly AxisId[] = AXES.filter((a) => a.group === 'mass' || a.group === 'layout').map((a) => a.id);
export const TEXTURE_AXES: readonly AxisId[] = AXES.filter((a) => a.group === 'strand' || a.group === 'tone').map((a) => a.id);
export const AXIS: Readonly<Record<string, AxisDef>> = Object.fromEntries(AXES.map((a) => [a.id, a]));

/** Nature de la source : `stroke` = traits d'une illustration EXTRAITE ; `gen-stroke` = rubans GÉNÉRÉS (une spirale générée n'est pas un fragment tracé : leurs statistiques de trait ne se comparent pas) ; `lock` = mèches du moteur ; `image` = raster sans trait ni mèche. */
export type SourceKind = 'stroke' | 'gen-stroke' | 'lock' | 'image';
export interface Descriptor { readonly id: string; readonly kind: SourceKind; readonly axes: Readonly<Record<AxisId, Prop<number>>> }
