/**
 * GRAMMAIRE EXPRESSIVE DE LA BOUCHE (T4, docs/MOUTH-ENGINE-GRAMMAR.md).
 * Une expression n'est PAS un jeu de valeurs absolues : c'est une somme de PULSIONS relatives à la morphologie (une bouche fine reste fine en souriant).
 * Chaque variante d'une famille produit un `Variant` : `add` (déplacements ajoutés), `to` (cibles vers lesquelles on INTERPOLE : visèmes) et `set` (valeurs imposées non numériques).
 */
export const EXPRESSION_FAMILIES = ['smile', 'laugh', 'sadness', 'anger', 'contempt', 'surprise', 'fear', 'disgust', 'defiance', 'speech', 'pain', 'caricature'] as const;
export type ExpressionFamily = (typeof EXPRESSION_FAMILIES)[number];

export type Rec = Readonly<Record<string, number>>;
export interface Variant {
  /** Déplacements à intensité 1, ajoutés à la valeur de la morphologie (chemins pointés de `FaceParams`). */
  readonly add?: Rec;
  /** Cibles absolues : la valeur glisse de la morphologie vers la cible, proportionnellement à l'intensité. */
  readonly to?: Rec;
  /** Valeurs imposées (énumérations, graines) ; appliquées dès que l'intensité dépasse 0. */
  readonly set?: Readonly<Record<string, string | number>>;
  /** Part d'instabilité (tremblement) portée par la variante : 0–1, multipliée par `ExpressionLayer.tremor`. */
  readonly shake?: number;
}
/** Une variante dépend du côté actif (−1 gauche de l'image, +1 droite) pour les expressions unilatérales. */
export type VariantFn = (side: -1 | 1) => Variant;
export interface FamilyDef { readonly default: string; readonly variants: Readonly<Record<string, VariantFn>> }

/** Une couche d'expression. Plusieurs couches se COMBINENT (un sourire forcé + une douleur…). */
export interface ExpressionLayer {
  readonly family: ExpressionFamily;
  readonly variant?: string;
  /** 0 = neutre exact (aucun champ modifié), 1 = pleine expression de la variante. */
  readonly intensity: number;
  /** Côté actif des variantes unilatérales : −1 gauche de l'image, +1 droite. */
  readonly side: -1 | 1;
  /** Asymétrie ajoutée à n'importe quelle variante (0 = symétrique, 1 = très asymétrique du côté `side`). */
  readonly asymmetry: number;
  /** Exagération contrôlée (caricature) de TOUTES les structures de la couche. */
  readonly exaggeration: number;
  /** Tremblement déterministe (ondulation de la fente et de la ligne de fermeture). */
  readonly tremor: number;
  readonly seed: number;
}

export interface CompileOptions {
  /** `extended` active les moteurs étendus (lèvres détaillées, dents individuelles, cavité anatomique, lumière) ; `legacy` ne touche qu'aux champs historiques. */
  readonly engine?: 'extended' | 'legacy';
}
