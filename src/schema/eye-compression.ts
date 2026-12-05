import { z } from 'zod';
import { Unit } from './primitives';

/**
 * EYE-01 « compression des paupières » (passe 30, opt-in, `null` = historique octet pour octet). Quand l'œil se plisse (rire, effort, éblouissement) la peau est repoussée et se plisse
 * contre l'os : `upper` ajoute un pli SECONDAIRE de peau repoussée au-dessus du pli palpébral (un second au-delà de 0,66) ; `lower` gonfle le bourrelet de la paupière inférieure et dessine
 * les PLIS DU RACCORD PAUPIÈRE-JOUE (1 à 3 arcs fins entre le bourrelet et la joue). `follow` branche la compression sur `shape.openness` (0 = indépendant ; 1 = compression pleine à
 * `openness` ≤ 0,4) : une expression qui ferme l'œil (`applyExpression`) plisse alors la peau sans autre réglage. Fonctions : geometry/eye/lid-compression.ts ; rendu : render/eye/compression-render.ts.
 */
export const LidCompression = z
  .object({
    upper: Unit.default(0),
    lower: Unit.default(0),
    follow: Unit.default(0),
  })
  .strict();
