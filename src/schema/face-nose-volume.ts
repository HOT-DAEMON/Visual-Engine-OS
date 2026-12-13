import { z } from 'zod';
import { Unit } from './primitives';

/**
 * ANATOMIE VOLUMÉTRIQUE DU NEZ (`docs/NOSE-VOLUME.md`), opt-in : `nose.volume` avec `nose.finish = 'sculpted'`.
 * Absent : la tête 3D garde le nez par régions. Présent (même `{}`) : la tête 3D construit UNE surface anatomique (os → cartilages → tissus → peau)
 * à narines creusées. Ces cinq champs s'ajoutent aux paramètres du nez existants, qui pilotent tous les volumes.
 */
export const NoseVolume = z
  .object({
    /** Épaisseur de la peau : 0 = fine (cartilages lisibles : dômes, encoche, jonction os-cartilage), 1 = épaisse (pointe charnue, fondue). */
    skin: Unit.default(0.5),
    /** Profondeur des cavités narinaires. */
    depth: Unit.default(0.55),
    /** Déviation de la cloison : −1 … +1 ; déplace columelle et cloison, rend les deux narines inégales. */
    septum: z.number().min(-1).max(1).default(0),
    /** Brillance sébacée (pointe et arête) : 0 = mat. */
    gloss: Unit.default(0.5),
    /** Longueur de l'ombre portée du nez sur la joue (choix de STYLE) : 0 = aucune, 1 = ombre physique complète. */
    shadow: Unit.default(0.35),
  })
  .strict();
export type NoseVolume = z.infer<typeof NoseVolume>;
