import { chain, type Cubic } from '../sweep/curves';
import type { P2 } from '../puff/kit';

/**
 * OURLET EN MÈCHES (passe 52) : le bas d'une grande nappe, décrit comme des DONNÉES (pointes et creux), pas comme des pièces posées.
 * Une seule courbe continue relie creux → pointe → creux : la nappe reste d'UN SEUL TENANT et se divise seulement vers le bas (atlas 05 G06/G08).
 * Toutes les pointes se recourbent dans le même sens (`curl`), ce qui donne un geste commun au lieu de lames parallèles.
 * Primitive générique : aucune valeur propre à une coiffure ici. Repère (s, t) de la tête, unité H.
 */
export interface Clump {
  readonly tip: P2;
  readonly left: P2; readonly right: P2;          // creux qui bornent la mèche (le premier et le dernier sont les extrémités des bords de la nappe)
  readonly leftEdge: Cubic;                      // creux gauche → pointe
  readonly rightEdge: Cubic;                     // pointe → creux droit
}
/**
 * `notches` : n + 1 points, de gauche à droite ; `tips` : n pointes ; `curl` : retour de la pointe en H (< 0 vers la gauche, > 0 vers la droite).
 * Le bord qui mène à la pointe par le côté opposé au retour BOMBE (extérieur du crochet) ; l'autre reste tendu (intérieur).
 */
export function hemClumps(notches: readonly P2[], tips: readonly P2[], curl: number): Clump[] {
  return tips.map((tip, i) => {
    const left = notches[i] as P2; const right = notches[i + 1] as P2;
    const d = curl < 0 ? 1 : -1; const k = Math.abs(curl);
    const outerFrom = curl < 0 ? right : left; const innerFrom = curl < 0 ? left : right;
    const outer: Cubic = [outerFrom, [outerFrom[0] + d * k * 0.12, outerFrom[1] + (tip[1] - outerFrom[1]) * 0.62], [tip[0] + d * k * 1.9, tip[1] - 0.012], tip];
    const inner: Cubic = [innerFrom, [innerFrom[0] + d * k * 0.5, innerFrom[1] + (tip[1] - innerFrom[1]) * 0.55], [tip[0] + d * k * 1.05, tip[1] - 0.075], tip];
    const rev = (c: Cubic): Cubic => [c[3], c[2], c[1], c[0]];
    return { tip, left, right, leftEdge: curl < 0 ? inner : outer, rightEdge: curl < 0 ? rev(outer) : rev(inner) };
  });
}
/** Chemin continu de l'ourlet, du premier creux au dernier. */
export const hemPath = (clumps: readonly Clump[]): P2[] => clumps.flatMap((c, i) => chain(c.leftEdge, c.rightEdge).slice(i ? 1 : 0));
