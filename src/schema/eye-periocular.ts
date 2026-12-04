import { z } from 'zod';
import { Unit } from './primitives';

/**
 * EYE-02E (passe 29) — raccord paupière-joue : sillon sous-orbitaire (ombre) et bombement de la joue juste dessous (lumière). Géométrie : geometry/eye/periocular.ts ; rendu : render/eye/periocular-render.ts.
 */
export const CheekJoin = z
  .object({
    /** Ombre du sillon (en couches translucides sous le bord libre, sans filtre). */
    shadow: Unit.default(0.4),
    /** Bombement de la joue : ellipse claire sous le sillon, côté externe. */
    lift: Unit.default(0.3),
  })
  .strict();

/**
 * Enveloppe cutanée PÉRIOCULAIRE (passe 29, opt-in, `null` = historique) : le modelé de l'orbite autour de l'ouverture. `volume` = creux orbitaire sombre au ras des paupières + rebord clair (du côté de la lumière) ;
 * `transition` = étalement de TOUS les raccords (anneau orbitaire et raccord à la joue) ; `visibility` = gain général ; `cheekJoin` = raccord paupière-joue (`null` = aucun).
 */
export const Periocular = z
  .object({
    visibility: Unit.default(1),
    volume: Unit.default(0.5),
    transition: Unit.default(0.5),
    cheekJoin: CheekJoin.nullable().default(null),
  })
  .strict();
