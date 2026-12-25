import { z } from 'zod';
import { Unit } from './primitives';

/**
 * ANATOMIE VOLUMÉTRIQUE DU NEZ (`docs/NOSE-VOLUME.md`), opt-in : `nose.volume` avec `nose.finish = 'sculpted'`.
 * Absent : la tête 3D garde le nez par régions. Présent (même `{}`) : la tête 3D construit UNE surface anatomique (os → cartilages → tissus → peau)
 * à narines creusées. Ces cinq champs s'ajoutent aux paramètres du nez existants, qui pilotent tous les volumes.
 */
const Signed = z.number().min(-1).max(1).default(0);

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
    columella: z.object({
      thickness: Unit.default(0.5),
      /** Saillie sous le plancher narinaire : 0 = columelle noyée dans le plan de la base, 1 = columelle pendante. */
      relief: Unit.default(0.2),
      /** Écartement des deux crus médiaux : 0 = une tige unique, 1 = sillon médian net et pieds évasés. */
      crura: Unit.default(0.2),
    }).strict().default({}),
    /** Voûte : os propres (tiers haut) et cartilages latéraux supérieurs (tiers moyen), réglables séparément. −1 = pincé, +1 = large. */
    vault: z.object({ bone: z.number().min(-1).max(1).default(0), cartilage: z.number().min(-1).max(1).default(0) }).strict().default({}),
    /** Rétraction d'un seul rebord alaire : −1 = le gauche remonte (narine découverte), +1 = le droit. Indépendante de `morph.alae.asymmetry`. */
    alarRim: z.number().min(-1).max(1).default(0),
    /** Cassure sous la pointe (`nose-volume/sdf.ts`, `docs/NOSE-VOLUME-BREAK.md`) : creux de profil entre le lobule qui pend et la columelle (angle columelle-lobule) : 0 = dessous droit, sans inflexion (ancien rendu, défaut), 0,5 = valeur recommandée, 1 = lobule en crochet. Défaut 0 : à 0,5 la règle `vol.nose.shards` passe de 0,1186 à 0,1211 (borne 0,12) sur droit, graine 102 de la campagne. */
    infratip: Unit.default(0),
    /** Seuil narinaire (`nose-volume/sdf.ts`) : rebord en croissant derrière et du côté de la columelle de chaque ouverture (le plancher de la narine ; le bord alaire, devant et dehors, garde `nostrils.rim`) : 0 = ouverture à bord fondu (ancien rendu), 1 = seuil net (le maximum est celui qui se lit comme un plancher de narine). Défaut 0 (ancien rendu) ; valeur recommandée 0,8 ; elle ajoute des éclats de ton vus de dessous (+0,008 sur `vol.nose.shards`, borne 0,12 déjà à 0,1186). */
    sill: Unit.default(0),
    /** CRUS LATÉRAUX (`nose-volume/anatomy.ts`), le pont cartilagineux pointe–aile. `width` : 0 = grêle (pointe pincée), 1 = large (pointe fondue dans l'aile). `cephalic` : −1 = rabattu vers le rebord, +1 = remonté vers le dorsum. `asymmetry` : +1 = le droit plus fort. */
    lateralCrus: z.object({ width: Unit.default(0.5), cephalic: z.number().min(-1).max(1).default(0), asymmetry: z.number().min(-1).max(1).default(0) }).strict().default({}),
    /** ÉPAISSEUR DE PEAU PAR RÉGION, écart à `skin` (−1 = amincie de 0,5, +1 = épaissie de 0,5) : surface qui s'étoffe ou se resserre et transitions fondues ou nettes, région par région. */
    skinRegions: z.object({ dorsum: Signed, tip: Signed, alae: Signed }).strict().default({}),
    /** TISSUS FIBRO-GRAISSEUX (`nose-volume/anatomy.ts`). `supratip` : −1 = cassure au-dessus de la pointe (« supratip break »), +1 = supra-pointe comblée. `alarLobule` : coussinet postéro-inférieur de l'aile, là où le cartilage ne va pas : −1 = pincé, +1 = charnu. */
    fat: z.object({ supratip: Signed, alarLobule: Signed }).strict().default({}),
    /** Septum dorsal cartilagineux (tiers moyen) : −1 = dos plat (toit ouvert, deux arêtes), +1 = crête médiane vive. */
    septalDorsum: Signed,
    /** Dômes inégaux : +1 = le dôme droit plus haut et plus fort, −1 = le gauche (son crus latéral le suit). */
    domeSkew: Signed,
    /** Matière (`nose-volume/matter.ts`). */
    material: z
      .object({
        /** Ombres en styles à aplats : `drawn` = formes DESSINÉES (`nose-volume/cel.ts`), un ton à bord net sous le nez, narines pleines ; `computed` = calcul par pixel, seul mode où `bounce`, `core` et `crease` agissent. Le style `soft` est toujours calculé. */
        shading: z.enum(['drawn', 'computed']).default('drawn'),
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
