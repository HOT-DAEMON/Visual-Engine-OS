/**
 * ABLATION DES FIBRES (passe 38, outil de VÉRIFICATION — jamais utilisé par un rendu normal).
 *
 * Isoler les fibres d'un iris en regardant UNE image est impossible (le détecteur voit des stries radiales, quelle qu'en soit l'origine : fibres, familles photo, couches).
 * Mais le moteur est déterministe : on peut rendre le MÊME œil avec et sans fibres et mesurer la différence. Pour que la différence ne contienne QUE les fibres,
 * l'ablation ne retire que le tracé : tous les tirages pseudo-aléatoires sont faits comme d'habitude (même principe que le paramètre `keep` du LOD de `stromaFibers`),
 * donc les cryptes, la collerette et les flammes, tirés ensuite dans le même flux, restent identiques au pixel près.
 * Portée : fibres du stroma de l'iris détaillé (`stromaFibers`, 04) et fibres simples (`irisFibers`). Hors contexte d'ablation : aucun effet (SVG identiques octet pour octet).
 */
let ablated = false;

/** Vrai quand le rendu en cours est un rendu d'ablation. */
export const fibresAblated = (): boolean => ablated;

/** Exécute `fn` (synchrone) avec le tracé des fibres supprimé ; l'état précédent est toujours restauré. */
export function withFibresAblated<T>(fn: () => T): T {
  const prev = ablated;
  ablated = true;
  try {
    return fn();
  } finally {
    ablated = prev;
  }
}
