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
 * EYE-02 orbite ANATOMIQUE (passe 30) : remplace l'ellipse douce de la passe 29 par les zones du modelé de l'orbite, posées dans le repère de l'axe des canthi (inclinaison de l'œil suivie, côté externe connu).
 *   `brow` = arcade sourcilière : ombre sous l'arcade (bande au-dessus du pli, maximale au tiers interne), paroi orbitaire médiale (ombre côté nez), rebord osseux clair sur l'arcade ;
 *   `malar` = os malaire : gouttière lacrymale (ombre allongée sous le canthus interne, qui descend vers l'extérieur) et reflet de la pommette (clair, côté externe, plus bas et plus loin que le bombement de joue).
 * Géométrie : geometry/eye/orbit.ts ; rendu : render/eye/orbit-render.ts.
 */
export const Orbit = z
  .object({
    brow: Unit.default(0.5),
    malar: Unit.default(0.5),
    /** MARGE OSSEUSE continue (passe 31) : biseau (ombre → crête claire) au-dessus du pli (arcade) et sous la paupière inférieure (rebord infra-orbitaire). 0 = absente (SVG identique à la passe 30). */
    margin: Unit.default(0),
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
    /** Orbite anatomique (passe 30) : `null` = ellipse douce de la passe 29. Si présente, elle REMPLACE l'ellipse (`volume` en règle le gain, `transition` l'étalement). */
    orbit: Orbit.nullable().default(null),
  })
  .strict();
