/**
 * LISIBILITÉ À L'ÉCHELLE (passe 31, source unique du « plancher de pixels » des détails cutanés). Un pli de compression ou un biseau d'orbite est tracé en unités d'œil ; sur une
 * tête entière (œil < 140 px) son trait tombe sous le pixel et disparaît : le générateur les ÉTEIGNAIT (`LID_DETAIL_FINE_PX`). Ici on les garde allumés et on les rend LISIBLES :
 *   trait      : jamais plus fin que `READABLE_STROKE_PX` (en unités d'œil : px / pxPerUnit) ; l'opacité est conservée (le trait élargi se lit, il n'est pas plus foncé que prévu) ;
 *   résolution : deux plis voisins à moins de `RESOLVE_MIN_PX` ne se séparent plus (bavure) : le second est omis plutôt que dessiné en tache.
 * `pxPerUnit = null` (pleine précision, rendu hors scène) : valeurs nominales, octet pour octet comme avant.
 */
export const READABLE_STROKE_PX = 0.9;
export const RESOLVE_MIN_PX = 2;
export const legibleStroke = (units: number, pxPerUnit: number | null): number => (pxPerUnit === null || pxPerUnit <= 0 ? units : Math.max(units, READABLE_STROKE_PX / pxPerUnit));
/** Vrai si deux traits distants de `spacingUnits` se séparent à cette échelle (`null` : toujours). */
export const resolvable = (spacingUnits: number, pxPerUnit: number | null): boolean => pxPerUnit === null || pxPerUnit <= 0 || spacingUnits * pxPerUnit >= RESOLVE_MIN_PX;
