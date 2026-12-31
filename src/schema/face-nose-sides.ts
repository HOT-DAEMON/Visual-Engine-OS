import { z } from 'zod';

/**
 * ASYMÉTRIE PAR CÔTÉ ET PAR RÉGION (`docs/NOSE-P3-SIDES.md`). Chaque valeur est un écart SIGNÉ d'un seul côté, ajouté à la morphologie commune : l'aile,
 * la narine, la paroi et le sillon se règlent séparément. `left` = côté gauche de l'IMAGE de face. Absent : nez strictement identique.
 */
const Signed = z.number().min(-1).max(1).default(0);

export const NoseSide = z.object({
  /** Évasement de l'aile (+ = s'écarte). */ flare: Signed,
  /** Hauteur de l'aile (+ = plus charnue en hauteur). */ height: Signed,
  /** Insertion de l'aile (+ = attachée plus haut). */ lift: Signed,
  /** Taille de la narine. */ nostrilSize: Signed,
  /** Forme de la narine (− = ronde, + = fente). */ nostrilShape: Signed,
  /** Inclinaison de la narine (+ = le haut converge vers la ligne médiane). */ nostrilTilt: Signed,
  /** Pente de la paroi latérale (+ = flanc raide et étroit, − = flanc étalé). */ wall: Signed,
  /** Sillon aile-joue (+ = plus marqué, − = fondu). */ groove: Signed,
}).strict();
export type NoseSide = z.infer<typeof NoseSide>;

export const NoseSides = z.object({ left: NoseSide.default({}), right: NoseSide.default({}) }).strict();
export type NoseSides = z.infer<typeof NoseSides>;
