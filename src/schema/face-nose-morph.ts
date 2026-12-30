import { z } from 'zod';

/**
 * AXES DE FORME DU NEZ (`docs/TODO-RENFORCEMENT.md` §5.2–5.5 ; détail : `docs/NOSE-GRAMMAR.md`).
 * Les axes historiques du nez réglaient des NUANCES (la pointe ne variait que de 12 à 22 % de la largeur des ailes, la paroi était fixe) :
 * ceux-ci atteignent des formes franchement différentes. TOUS valent 0 par défaut et sont alors neutres : la géométrie d'avant ne bouge pas.
 */
const Signed = z.number().min(-1).max(1).default(0);
const Part = z.number().min(0).max(1).default(0);

export const NoseMorph = z
  .object({
    bridge: z
      .object({
        /** Arête et parois : −1 = étroite et saillante, +1 = large et plate. */
        width: Signed,
        /** Relief du dorsum : −1 = creusé (ensellure), +1 = bosse (aquilin, busqué). Agit de face (élargissement, reflet) ET de profil. */
        hump: Signed,
        /** Position de ce relief entre la racine (−1) et la supra-pointe (+1) : haut = busqué, médian = aquilin. */
        humpAt: Signed,
        /** Longueur de ce relief : −1 = bosse courte et anguleuse, +1 = longue convexité (dos « romain »). Sans effet si `hump` = 0. */
        humpSpan: Signed,
        /** Relief du tiers CARTILAGINEUX, indépendant de la bosse osseuse : −1 = creux (tremplin ; avec une bosse : profil en S), +1 = bombé (dos « en bec »). */
        cartilage: Signed,
        /** Arête irrégulière (bosselures successives). */
        irregular: Part,
        /** Déviation latérale en C, vers la gauche (−1) ou la droite (+1) de l'image. La déviation en S reste `dorsum.shape = 'asymmetric'`. */
        deviation: Signed,
      })
      .strict()
      .default({}),
    tip: z
      .object({
        /** Volume du lobule : −1 = menu et défini, +1 = très gros. */
        size: Signed,
        /** Contour du lobule : −1 = carré (large et plat), +1 = pointu (en losange). */
        point: Signed,
        /** −1 = pointe retroussée, +1 = pointe tombante (descend vers la lèvre). */
        droop: Signed,
        /** Pointe bifide : sillon médian et deux lobes. */
        cleft: Part,
        /** Déport latéral du lobule seul (pointe asymétrique). */
        deviation: Signed,
        /** Cassure supra-pointe : séparation marquée entre l'arête et le lobule. */
        supratip: Part,
      })
      .strict()
      .default({}),
    alae: z
      .object({
        /** Écartement de la crête alaire : −1 = ailes serrées, +1 = ailes très évasées. */
        spread: Signed,
        /** Hauteur de l'aile : −1 = aile fine et basse, +1 = aile haute et charnue. */
        size: Signed,
        /** Bord inférieur de l'aile : −1 = aile qui descend (couvre la narine), +1 = aile rétractée (découvre la narine). */
        arch: Signed,
        /** Différence gauche / droite des ailes et de leurs narines (positif : la droite de l'image est plus grande). */
        asymmetry: Signed,
      })
      .strict()
      .default({}),
    nostril: z
      .object({
        /** Taille des ouvertures : −1 = fentes minuscules, +1 = narines très grandes. */
        size: Signed,
        /** Orientation de l'axe : −1 = hauts des narines tournés vers l'extérieur, +1 = fortement convergents. */
        splay: Signed,
      })
      .strict()
      .default({}),
    columella: z
      .object({
        /** Descente de la columelle sous le bord des ailes, en plus de `columella.hang` : −1 = rétractée, +1 = pendante. */
        drop: Signed,
      })
      .strict()
      .default({}),
  })
  .strict();
export type NoseMorph = z.infer<typeof NoseMorph>;

/** `veil` = dessin historique (voiles translucides) ; `sculpted` = volumes lisibles où chaque axe de forme se voit (`render/face/nose/sculpt.ts`). */
export const NOSE_FINISHES = ['veil', 'sculpted'] as const;
