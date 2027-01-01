import type { HairLock } from '../../face/hair/types';
import type { RibbonProfile, PieceGradient } from '../ribbon';

/**
 * CONTRAT DE REPRÉSENTATION COMMUN aux deux méthodes capillaires (docs/HAIR-REPR.md). Ni l'une ni l'autre n'est supprimée, aucune n'est forcée dans le format de l'autre :
 *  - `faithful`   : la reconstruction par RUBANS extraite d'une référence (bandes iso-ton, masses pleines, niveaux de gris, rôles, contours à trous, repères anatomiques), conservée TELLE QUELLE ;
 *  - `procedural` : des mèches du moteur principal (`HairLock`, ou `LockSpec` 3D de la grammaire) qu'on peut régénérer, modifier, adapter à une autre tête ;
 *  - `hybrid`     : les données extraites servent de CONTRAINTES et sont converties progressivement en mèches. Un ruban 2D n'a pas de racine 3D, de profondeur, d'orientation sur la coque ni de trajectoire
 *                   spatiale : le lien (`RibbonLink`) le dit (`rootKnown: false`, `depthKnown: false`) au lieu de l'inventer.
 * La représentation porte ses données ORIGINALES (même objet, jamais copié ni modifié), sa PROVENANCE et les RELATIONS entre ses niveaux.
 */
export type ReprTier = 'faithful' | 'procedural' | 'hybrid';
export type LinkRelation = 'constrains' | 'derivedFrom' | 'replaces';

export interface Provenance {
  readonly kind: 'reference-extraction' | 'grammar-profile' | 'derived';
  /** Source : image de référence (`references/hair/06.jpg`), profil (`bob`) ou identifiant de la représentation dont celle-ci dérive. */
  readonly source: string;
  readonly extractor?: string;
  readonly note?: string;
}

/**
 * Ancrage dans le repère de tête de la référence (origine = centre de l'œil PROCHE, unité = hauteur de tête) : de quel côté de l'IMAGE du moteur principal tombe l'œil proche, et sous quelle vue la référence
 * a été extraite. Aucun lacet n'est stocké : il se MESURE des deux côtés (`restitute.ts` : `contourGap` compare la distance œil proche → contour lointain du profil, `faceContourU`, à celle de la tête posée, et
 * `fitYaw` en déduit le lacet) ; `contourTolU` est l'écart toléré (fraction de la hauteur de tête) au-delà duquel le moteur principal ne restitue pas et garde ses mèches procédurales.
 */
export interface ReprAnchor { readonly eye: 'imageRight' | 'imageLeft'; readonly pose: 'three-quarter' | 'frontal' | 'profile'; readonly contourTolU: number }

/** Lien ruban → mèche. `rootKnown` / `depthKnown` : toujours faux tant que la racine 3D et la profondeur ne sont pas reconstruites (ne jamais les déduire d'un trait 2D). */
export interface RibbonLink { readonly ribbon: number; readonly lock: number; readonly relation: LinkRelation; readonly rootKnown: false; readonly depthKnown: false }

/** Lien masse pleine (`SolidMass`, rang d'index `solid` dans `faithful.solids`) → mèche : mêmes règles que `RibbonLink` (racine et profondeur jamais supposées). */
export interface SolidLink { readonly solid: number; readonly lock: number; readonly relation: LinkRelation; readonly rootKnown: false; readonly depthKnown: false }

/** Pièce du fond sous le visage : mêmes remplissages que les pièces du profil (aplat, dégradé, encre, opacité). */
export interface BackingBand { readonly ring: readonly (readonly [number, number])[]; /** La pièce est découpée à cet anneau (passe 52 : aucun détail ne sort de la nappe arrière). */ readonly clip?: readonly (readonly [number, number])[]; readonly gray: number; readonly grad?: PieceGradient; readonly ink?: boolean; readonly opacity?: number; readonly group?: string }
export interface HairRepresentation {
  readonly id: string;
  /** Coiffure qui retombe DERRIÈRE la mâchoire (afro, longs) : anneau (u,v ; repère du profil fidèle) du visage de la référence, rempli de la couleur d'encre SOUS le visage du moteur pour combler l'écart entre un menton du moteur plus pointu et la masse extraite. Jamais pour un chignon ou une queue (la nuque doit rester visible). */
  readonly jawBacking?: readonly (readonly [number, number])[];
  /** Gris (échelle des tons de la coiffure) du fond sous le visage, quand la référence n'a pas de bandes iso-ton : sans lui le fond prend l'encre de la palette (bordeaux), d'une autre teinte que les cheveux (constaté sur le carré, passe 31). Absent : comportement inchangé de toutes les autres familles. */
  readonly jawBackingGray?: number;
  /** Modelé du fond sous le visage (passe 32) : polygones (u,v) peints PAR-DESSUS le fond uni, dans le même masque (le visage du moteur les découpe), du plus haut au plus bas, chacun avec son gris. Sert à donner un dégradé à la nuque d'un carré (ombre portée de la tête près de la mâchoire, lumière vers l'ourlet) au lieu d'un aplat. Absent : fond uni, comportement inchangé. */
  readonly jawBackingBands?: readonly BackingBand[];
  /** Palette appliquée quand l'hôte ne précise pas `hair.reference.colors` (passe 48). Absent : palette historique, comportement inchangé. */
  readonly defaultColors?: 'rich' | 'lacquer';
  /** Plus long bord rectiligne toléré / hauteur de tête (défaut : `RENDER_LIMITS.straightEdge`). Relevé seulement quand la référence MONTRE des mèches pendantes presque verticales (locks, tresses) : un bord de mèche vertical à < 1 px près n'est pas une tache rectangulaire (docs/HAIR-SEGMENT-REMAINING.md). */
  readonly straightEdgeMax?: number;
  /** Référence de FACE dont le dessin SUIT le lacet (degrés ; `pose-profile.ts`, passe 52), saturé à cette valeur au-delà. Absent : restituée tête de face seulement, comportement historique. */
  readonly followYawDeg?: number;
  readonly tiers: readonly ReprTier[];
  readonly provenance: Provenance;
  readonly anchor: ReprAnchor;
  readonly faithful?: RibbonProfile;
  readonly locks?: readonly HairLock[];
  readonly links: readonly RibbonLink[];
  /** Liens des masses pleines → mèches (optionnel : absent = aucune masse convertie). */
  readonly solidLinks?: readonly SolidLink[];
}

/** Similitude cellule de référence (px) → repère du moteur principal : `x' = k·x + tx`, `y' = k·y + ty` (pas de rotation : la tête de référence est déjà verticale). */
export interface RefMap { readonly k: number; readonly tx: number; readonly ty: number }
