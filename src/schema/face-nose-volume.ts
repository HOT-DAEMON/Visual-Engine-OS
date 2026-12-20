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
    /** Brillance sébacée (pointe, ailes) : 0 = mat. */
    gloss: Unit.default(0.5),
    /** Longueur de l'ombre portée du nez sur la joue (choix de STYLE) : 0 = aucune, 1 = ombre physique complète. */
    shadow: Unit.default(0.24),
    /** Profondeur inégale des deux narines : approfondit la gauche (−1, jusqu'à ×1,6) ou la droite (+1) ; l'autre garde sa profondeur (0 = égales). Jamais de narine plus courte que prévu : une cavité peu profonde se lit moins bien de dessous et sa paroi est plus mince près de l'ouverture. */
    depthSkew: z.number().min(-1).max(1).default(0),
    /** Colonne (crus médiaux) : épaisseur vue de profil, perpendiculaire à son axe (0,5 = section ronde). Sa largeur est celle de la géométrie 2D ; sa courbure de profil est `morph.columella.drop`. */
    columella: z.object({ thickness: Unit.default(0.5) }).strict().default({}),
    /** Voûte : os propres (tiers haut) et cartilages latéraux supérieurs (tiers moyen), réglables séparément. −1 = pincé, +1 = large. */
    vault: z.object({ bone: z.number().min(-1).max(1).default(0), cartilage: z.number().min(-1).max(1).default(0) }).strict().default({}),
    /** Rétraction d'un seul rebord alaire : −1 = le gauche remonte (narine découverte), +1 = le droit. Indépendante de `morph.alae.asymmetry`. */
    alarRim: z.number().min(-1).max(1).default(0),
    /** Cassure sous la pointe (`nose-volume/sdf.ts`, `docs/NOSE-VOLUME-BREAK.md`) : creux de profil entre le lobule qui pend et la columelle (angle columelle-lobule) : 0 = dessous droit, sans inflexion (ancien rendu, défaut), 0,5 = valeur recommandée, 1 = lobule en crochet. Défaut 0 : à 0,5 la règle `vol.nose.shards` passe de 0,1186 à 0,1211 (borne 0,12) sur droit, graine 102 de la campagne. */
    infratip: Unit.default(0),
    /** Seuil narinaire (`nose-volume/sdf.ts`) : rebord en croissant derrière et du côté de la columelle de chaque ouverture (le plancher de la narine ; le bord alaire, devant et dehors, garde `nostrils.rim`) : 0 = ouverture à bord fondu (ancien rendu), 1 = seuil net (le maximum est celui qui se lit comme un plancher de narine). Défaut 0 (ancien rendu) ; valeur recommandée 0,8 ; elle ajoute des éclats de ton vus de dessous (+0,008 sur `vol.nose.shards`, borne 0,12 déjà à 0,1186). */
    sill: Unit.default(0),
    /** Matière (`nose-volume/matter.ts`). */
    material: z
      .object({
        /** Lumière renvoyée par en dessous dans l'ombre (lisière de columelle, rebords, sous-pointe) : 0 = ombre à plat. */
        bounce: Unit.default(0.5),
        /** Cœur de l'ombre (`nose-volume/core.ts`) : ton de cœur du modèle de lumière au contact de l'ombre portée et dans les plis du nez, lisible aussi dans l'ombre : 0 = ombre d'un seul ton. */
        core: Unit.default(0.6),
        /** Plis lus sous toute lumière (`nose-volume/core.ts`) : part de lumière retirée aux plis du nez (sillons, raccords), éclairés ou non : 0 = un pli éclairé disparaît (ancien rendu). */
        crease: Unit.default(0.6),
        /** Rugosité par région : 0 = reflet petit et net, 1 = mat. Défauts : pointe brillante, ailes plus mates (choix de style). */
        roughness: z.object({ tip: Unit.default(0.35), alae: Unit.default(0.7) }).strict().default({}),
      })
      .strict()
      .default({}),
  })
  .strict();
export type NoseVolume = z.infer<typeof NoseVolume>;
