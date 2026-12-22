import { z } from 'zod';
import { Hex, Unit } from './primitives';

/**
 * EXTENSIONS DE LA BOUCHE, 2e PASSE (docs/MOUTH-ENGINE-LIGHT.md, -LIPS-2.md, -SURFACE.md, -ORAL-2.md). Même contrat que la 1re passe : TOUS les défauts
 * sont NEUTRES (rendu identique à l'octet près tant que rien n'est demandé) et la visibilité (geo/ink/light/intensity) est portée par chaque composant.
 */
/** Visibilité à 4 canaux (docs/MOUTH-ENGINE-LIPS.md) : `geo` présence du relief, `ink` du trait, `light` du modelé, `intensity` amplitude (0,5 neutre). */
export const MouthVis = z.object({ geo: Unit.default(1), ink: Unit.default(1), light: Unit.default(1), intensity: Unit.default(0.5) }).strict();
const vis = (geo = 1, ink = 1, light = 1, intensity = 0.5): z.ZodDefault<typeof MouthVis> => MouthVis.default({ geo, ink, light, intensity });
const Signed = z.number().min(-1).max(1);
const Seed = z.number().int().min(0).max(0xffffffff);

/**
 * Lumière de la CAVITÉ. La direction et l'intensité viennent de la scène (la lumière ne se règle pas ici) ; ces réglages décident COMMENT la cavité y répond :
 * profondeur (assombrissement vers le fond), occlusion des lèvres et des dents supérieures (ombre portée sur la langue et l'arcade inférieure),
 * réponse directionnelle (0 = diffuse, 1 = très contrastée), translucidité (contre-jour : liseré chaud des lèvres minces), lumière ambiante de remplissage,
 * ombre induite sur le menton et la mâchoire quand la bouche s'ouvre.
 */
export const MouthCavityLight = z
  .object({
    mode: z.enum(['off', 'on']).default('off'),
    depth: Unit.default(0.6),
    occlusion: Unit.default(0.5),
    response: Unit.default(0.5),
    translucency: Unit.default(0.4),
    ambient: Unit.default(0.35),
    /** Contre-jour SIMULÉ : la lumière de scène ne peut pas passer derrière la tête (élévation ≥ 10°) ; `backlit` ajoute le liseré translucide et l'assombrissement du contre-jour. */
    backlit: Unit.default(0),
    chinShadow: Unit.default(0.5),
    /** Reflet ROUGE de la langue et de la muqueuse sur le bord libre des dents (références 02, 10, 13 : intérieur humide) ; 0 = absent. */
    bounce: Unit.default(0),
    /** Translucidité de l'émail à contre-jour : bord libre chaud et lumineux, couronne éclaircie (la lumière traverse la dent) ; 0 = absente. */
    enamel: Unit.default(0),
    vis: z.object({ depth: vis(1, 1, 1, 0.5), occlusion: vis(1, 1, 1, 0.5), rim: vis(1, 1, 1, 0.5), chin: vis(1, 1, 1, 0.5) }).strict().default({}),
  })
  .strict();

/** Noms des rouges à lèvres : naturels (rose pâle → brun) puis fantaisistes. `null` = aucune palette (couleur libre ou `mouth.color`). */
export const LIP_PALETTES = {
  rosePale: '#e8a0a8', rose: '#d4707e', nude: '#c98f7c', peach: '#e8957f', coral: '#e8685a', red: '#b8202c', cherry: '#8f1628', berry: '#8a2850', wine: '#5e1730', plum: '#6b3358', mauve: '#a8728a', brown: '#7a4034', caramel: '#a8683e',
  orange: '#e07a2f', blue: '#3a5fcf', violet: '#7a3fc4', green: '#2f9a5a', teal: '#1f9a9a', black: '#1a1216', white: '#eee8ea', gold: '#c9962b', neonPink: '#ff3fa4',
} as const;
export type LipPalette = keyof typeof LIP_PALETTES;
export const PALETTE_NAMES = Object.keys(LIP_PALETTES) as [LipPalette, ...LipPalette[]];

/**
 * Surface des lèvres : grain (0 lisse → 1 granuleux), sécheresse (0 humide → 1 sèche : voile mat, gerçures), microrelief (plis fins transverses),
 * `dryZone` = où se concentre la sécheresse (−1 bords externes … 0 uniforme … +1 centre), graine = rendu déterministe. La surface ne modifie JAMAIS la couleur de base.
 */
export const MouthSurface = z.object({ grain: Unit.default(0), dryness: Unit.default(0), micro: Unit.default(0), dryZone: Signed.default(0), seed: Seed.default(1) }).strict();

/** Visibilité propre des contours supérieur/inférieur (bord du vermillon ET liner de chaque lèvre), de la brillance et de la pigmentation (qui n'en avaient pas). */
export const MouthFinishVis = z.object({ upperContour: vis(1, 1, 1, 0.5), lowerContour: vis(1, 1, 1, 0.5), gloss: vis(1, 1, 1, 0.5), pigment: vis(1, 1, 1, 0.5) }).strict();

/** Ouverture LOCALE de la fente : `at` = position (−1 gauche de l'image … +1 droite), `amount` = −1 pincée … +1 bombée, `width` = étendue (part de la demi-largeur). Neutre : amount 0. */
export const ApertureLocal = z.object({ at: Signed.default(0), amount: Signed.default(0), width: Unit.default(0.3) }).strict();

/**
 * Lèvres, ajouts : `tension` (−1 relâchées … +1 contractées : vermillon plus fin, bord net, sillons profonds et courts, commissures pincées, reliefs du menton contractés),
 * régions de la lèvre INFÉRIEURE (centre, deux latérales) et asymétrie locale, région de TRANSITION vers les commissures (0 = absente).
 */
export const lipsPlusShape = {
  tension: Signed.default(0),
  lower: z.object({ center: Unit.default(0.5), lateralLeft: Unit.default(0.5), lateralRight: Unit.default(0.5), asym: Signed.default(0) }).strict().default({}),
  transition: Unit.default(0),
};
/** Sillons, ajouts : largeur du trait et orientation (−1 convergent vers le centre … 0 verticaux … +1 divergent en éventail). */
export const furrowsPlusShape = { width: Unit.default(0.4), orientation: Signed.default(0) };

/** Langue, ajouts : sortie hors des lèvres (0 dedans → 1 tirée), position de repos CALCULÉE (plancher, contre les dents, contre le palais). */
export const tonguePlusShape = { out: Unit.default(0), position: z.enum(['floor', 'teeth', 'palate']).default('floor') };

export { Hex };
export type MouthCavityLight = z.infer<typeof MouthCavityLight>;
export type MouthSurface = z.infer<typeof MouthSurface>;
