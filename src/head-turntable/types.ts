import type { IrisChromaSpec } from '../schema/eye-iris-paint';
/**
 * TÊTE EN ROTATION (`src/head-turntable`) — contrat des types.
 *
 * Repère « tête à plat » : unité U = hauteur de tête mesurée sur la planche de rotation (150 px). x vers la DROITE de l'image quand le
 * lacet vaut 0 ; y vers le BAS depuis le sommet des cheveux ; z vers l'AVANT (le nez). Pivot de rotation = axe du cou (x = 0, z = 0).
 * La caméra est orthographique : lacet (rotation autour de la verticale de la tête) PUIS tangage de caméra (contre-plongée : la caméra est SOUS la tête,
 * elle voit le dessous du menton et le plan de coupe du cou, comme sur la planche).
 * Convention de la planche : lacet > 0 ⇒ le visage se tourne vers la GAUCHE de l'image (à 90° le nez pointe à gauche).
 */
export interface V3 { readonly x: number; readonly y: number; readonly z: number }

/** Vue : lacet de la tête et tangage de caméra, en degrés. */
/**
 * Vue : lacet, tangage de caméra et ROULIS de la tête (° ; > 0 = la tête s'incline vers la DROITE de l'image, sens horaire vu de face). Le roulis est une inclinaison latérale autour de l'axe
 * du nez (z de la tête), appliquée AVANT le lacet : de profil, la tête s'incline donc vers ou loin de la caméra. `rig` (pivots, calculé par `rollRig`) accompagne tout roulis non nul.
 */
export interface View {
  readonly yaw: number; readonly pitch: number; readonly roll?: number; readonly rig?: RollRig;
  /**
   * CAMÉRA EN PERSPECTIVE : distance de la caméra au centre de la tête, en U (hauteurs de tête). Absent = caméra orthographique (comportement d'origine, strictement inchangé).
   * Les références `rotation-3d/01`, `02` et `06` montrent un raccourci net : en contre-plongée le menton, plus proche de la caméra, grossit par rapport au front (et inversement en plongée).
   * Repères : 3 U ≈ objectif très rapproché (anime, effet marqué), 5 U ≈ portrait à 1,2 m, ≥ 12 U ≈ quasi orthographique.
   */
  readonly persp?: number;
}
/** Chaîne cou-tête du roulis : `T` = haut du cou (pivot de l'articulation occipitale), `B` = base du cou (pivot du pli du cou), `bend` = part du roulis prise par la flexion du cou (rad), `roll` total (rad). */
export interface RollRig { readonly T: V3; readonly B: V3; readonly bend: number; readonly roll: number }

/** Une section horizontale du crâne/mâchoire à la hauteur y : demi-largeur a, face avant zf, face arrière zb (ellipse de centre (zf+zb)/2). */
/**
 * Rangée de la table de sections : demi-largeur `a`, avant `zf`, arrière `zb`. Champs OPTIONNELS de forme (absents = ellipse, comportement d'origine) :
 * `zw` profondeur du point le plus large (mâchoire : au coin gonial, loin derrière le centre) ; `pf` exposant de PROFONDEUR de la moitié avant, `qf` exposant de
 * LARGEUR. Moitié avant : x = a·sin(φ)^(2/qf), z = zw + (zf − zw)·cos(φ)^(2/pf). (pf, qf) = (2, 2) ellipse ; (1, 2) parabole en U ; (1, 1) V ; (3, 3) carré arrondi.
 * `pb` / `qb` : mêmes exposants pour la moitié ARRIÈRE (z = zw − (zw − zb)·|cos φ|^(2/pb), x = a·|sin φ|^(2/qb)) ; > 2 = occiput aplati (brachycéphale), < 2 = occiput pointu. Absents = demi-ellipse.
 */
export interface Row { readonly y: number; readonly a: number; readonly zf: number; readonly zb: number; readonly zw?: number; readonly pf?: number; readonly qf?: number; readonly pb?: number; readonly qb?: number }

export interface EyeSpec { readonly x: number; readonly y: number; readonly z: number; readonly w: number; readonly hUp: number; readonly hLo: number; readonly irisR: number }
export interface BrowSpec { readonly xIn: number; readonly xOut: number; readonly yIn: number; readonly yMid: number; readonly yOut: number; readonly thick: number }
/** Profil de face d'une bosse (nez, lèvres) : nœuds (y, z avant du profil à x = 0, demi-largeur). */
export type BumpKnots = readonly (readonly [number, number, number])[];
/** `regions` : nez 3D par régions (fini `sculpted`, `nose-regions3d.ts`) ; absent = bosse + ailes historiques. `knots` reste la silhouette 2D entière (mesures `frontWidthRatio`). */
export interface NoseSpec { readonly rootY: number; readonly rootZ: number; readonly tipY: number; readonly tipZ: number; readonly baseY: number; readonly alaX: number; readonly rBridge: number; readonly rTip: number; readonly knots: BumpKnots; readonly regions?: NoseRegions3d }
export interface MouthSpec { readonly y: number; readonly z: number; readonly halfW: number; readonly open: number; readonly lipR: number; readonly knots: BumpKnots }
export interface EarSpec { readonly x: number; readonly y0: number; readonly y1: number; readonly z: number; readonly depth: number; readonly thick: number; readonly openDeg: number; readonly tiltDeg: number }
export interface NeckSpec { readonly a: number; readonly b: number; readonly zc: number; readonly y0: number; readonly y1: number }
/** Ligne d'implantation des cheveux : hauteur y de la lisière en fonction de l'azimut (0° = face, 90° = côté, 180° = nuque), symétrique. */
export interface HairlineSpec {
  readonly knots: readonly (readonly [number, number])[];
  /** Région exacte des cheveux (polygone dans le plan déroulé azimut° × y) : si elle est donnée, elle PRIME sur `knots` pour la peinture (`hair-region.ts`). */
  readonly region?: readonly (readonly [number, number])[];
}
export interface PaletteSpec { readonly skin: string; readonly skinShade: string; readonly hair: string; readonly hairShade: string; readonly ink: string; readonly iris: string; readonly irisDeep: string; readonly lip: string; readonly mouthIn: string; readonly blush: string }

import type { EngineHead } from './engines/face-model';
import type { NoseRegions3d } from './nose-regions3d';
import type { HairVolume } from './hair-volume-types';

export interface HeadTurnSpec {
  readonly rows: readonly Row[];
  readonly eye: EyeSpec; readonly brow: BrowSpec; readonly nose: NoseSpec; readonly mouth: MouthSpec;
  readonly ear: EarSpec; readonly neck: NeckSpec; readonly hairline: HairlineSpec; readonly palette: PaletteSpec;
  /** Tête issue des moteurs existants (crâne, mâchoire, nez, bouche, oreille) : absente pour une spec purement mesurée. */
  readonly engine?: EngineHead;
  /** Yeux RÉELS de l'hôte (forme de l'ouverture, taille, iris, pupille, regard), en U dans le repère de la tête : quand ils sont fournis, ils remplacent les yeux de la planche. */
  readonly eyeHost?: HostEyes;
  /** Volume 3D de la coiffure (coque, rideau, chignon, queue, tresses) dérivé de la silhouette du moteur de cheveux : absent = calotte plate de la planche (comportement d'origine). Voir `HAIR-VOLUME-3D.md`. */
  readonly hairVolume?: HairVolume;
}

/** Un œil de l'hôte en U, repère de la tête à plat, `x` = |x| (le côté gauche est miroité : x croît vers l'extérieur du visage). */
export interface HostEye {
  /** Paupière supérieure puis inférieure, du canthus interne au canthus externe (polylignes). */
  readonly upper: readonly { x: number; y: number }[]; readonly lower: readonly { x: number; y: number }[];
  /** Centre de l'iris (regard compris) et demi-axes. */
  readonly iris: { cx: number; cy: number; rx: number; ry: number };
  /** Pupille : un contour par pupille (forme réelle : ronde, fente, étoile…), RELATIF au centre de l'iris, et sa teinte. Aucun contour = pupille masquée. */
  readonly pupil: { readonly contours: readonly (readonly { x: number; y: number }[])[]; readonly color: string };
  /** Sourcil de l'hôte au-dessus de cet œil (absent = l'hôte n'a pas de sourcil de ce côté) : voir `HostBrow`. */
  readonly brow?: HostBrow;
  /**
   * Passe 53 — ŒIL FERMÉ : encre de la paupière close (cils, liner, aile, encre tracée de CET œil, `geometry/eye/closed.ts`). Chaque groupe est rempli en
   * pair/impair, les groupes s'additionnent. Présent : `upper` = `lower` = ligne de fermeture, et le cil de bout historique n'est pas peint.
   */
  readonly shutInk?: readonly (readonly (readonly { x: number; y: number }[])[])[];
  /** Passe 54 : encre d'un œil OUVERT (cils hauts / bas, liner), un polygone par pièce ; présent (même vide), le cil de bout historique n'est pas peint. Absent : forme tracée. */
  readonly openInk?: readonly (readonly { x: number; y: number }[])[];
  /** Passe 54 : caroncule (contour fermé), peinte dans l'ouverture au canthus interne. */
  readonly caruncle?: { readonly pts: readonly { x: number; y: number }[]; readonly color: string };
  /**
   * Passe 55 — PEAU et GLOBE : périoculaire, microrelief, microdétail et ligne humide du rendu de face, relus en formes peignables (`render/svg-paint.ts`).
   * `frame` ramène un point de la tête (U, x = |x|) dans le repère local de l'œil, où vivent les formes. Absents : l'œil n'allume rien de tout cela.
   */
  readonly paint?: { readonly frame: readonly [number, number, number, number, number, number]; readonly skin: readonly PaintShape[]; readonly under: readonly PaintShape[]; readonly over: readonly PaintShape[] };
  readonly wet?: { readonly color: string; readonly opacity: number; readonly width: number };
  /** Passe 48 : ce que le moteur d'œil dessine en plus de l'ouverture, de l'iris et de la pupille (iris-fleur, trame, profondeur de pupille, reflets, bord supérieur). Absent = rendu historique de l'hôte, octet pour octet. */
  readonly look?: HostEyeLook;
}
/** Passe 55 — forme peinte par pixel : surface (`half` absent, dégradé en boîte englobante possible) ou trait de demi-largeur `half`. `box` sert au rejet rapide. */
export interface PaintShape {
  readonly pts: readonly { readonly x: number; readonly y: number }[]; readonly box: readonly [number, number, number, number];
  readonly color: string; readonly opacity: number; readonly half?: number;
  readonly grad?: { readonly kind: 'radial' | 'linear'; readonly user?: boolean; readonly v: readonly [number, number, number, number]; readonly stops: readonly { readonly at: number; readonly color: string; readonly opacity: number }[] };
}
/** Passe 48 — `look` d'un œil d'hôte : mêmes valeurs que `EyeSpec` (couleurs en hexadécimal, positions en rayons d'iris, repère unitaire de l'iris, y vers le bas). */
export interface HostEyeLook {
  /** Passe 53 : ornements d'iris, polygones en rayons d'iris (repère unitaire), peints sous la pupille. */
  readonly ornaments?: readonly { pts: readonly { x: number; y: number }[]; color: string; opacity: number }[];
  /** Passe 55 : calques de couleur (`iris.layers`) et constellation, relus du rendu de face sur un disque de rayon 1000 (x, y = rayons d'iris × 1000). */
  readonly layers?: readonly PaintShape[];
  readonly constellation?: readonly PaintShape[];
  /** Passe 53 : fond peint (`iris.chroma`), évalué par `chromaAt` comme sur la face. */
  readonly chroma?: IrisChromaSpec;
  /** Passe 53 : grain de peinture, disques en rayons d'iris (repère unitaire). */
  readonly grain?: readonly { x: number; y: number; r: number; color: string; opacity: number }[];
  /** Passe 54 : mèches (`filaments`) et emblème, polygones en rayons d'iris avec leur boîte `[x0, y0, x1, y1]` (rejet rapide au pixel) ; peints juste après le fond. */
  readonly strokes?: readonly { readonly pts: readonly { readonly x: number; readonly y: number }[]; readonly color: string; readonly opacity: number; readonly box: readonly [number, number, number, number] }[];
  readonly flower?: { readonly petals: readonly (readonly { x: number; y: number }[])[]; readonly tint: string; readonly gap: number; readonly reach: number; readonly opacity: number; readonly core: string | null; readonly coreSize: number; /** Passe 50 : seconde couronne (`flower.whorl`). */ readonly whorl?: { readonly petals: readonly (readonly { x: number; y: number }[])[]; readonly tint: string; readonly opacity: number } };
  /** Passe 50 : `iris.detail.motifs` ramenés au repère unitaire : `polys` = contours fermés (une rosace, ou une perle chacune), `fill` / `stroke` en hexadécimal (null = absent), `strokeWidth` en rayons d'iris. */
  readonly motifs?: readonly { readonly polys: readonly (readonly { x: number; y: number }[])[]; readonly fill: string | null; readonly stroke: string | null; readonly strokeWidth: number; readonly opacity: number }[];
  readonly halftone?: { readonly pitch: number; readonly angle: number; readonly size: number; readonly falloff: number; readonly axisDeg: number; readonly shape: 'dot' | 'diamond'; readonly color: string; readonly opacity: number };
  readonly depth?: { readonly core: string | null; readonly rim: string | null; readonly rimWidth: number };
  /** Reflets ronds de l'iris : centre (x, y) et rayon en rayons d'iris, opacité. Absents = les deux reflets historiques de l'hôte. */
  readonly highlights?: readonly { x: number; y: number; r: number; opacity: number }[];
  /** Bord supérieur : `lids.edge.innerClear` / `tarsalPeak` (profil d'épaisseur de l'encre). */
  readonly edge?: { readonly innerClear: number; readonly tarsalPeak: number };
}
/**
 * Sourcil de l'hôte en U, même repère que `HostEye` (x = |x|, y vers le bas) : contour FERMÉ de `geometry/eye/browGeometry` (bord supérieur tête → queue, puis bord inférieur queue → tête),
 * `line` = ligne médiane (tête → queue) et `widths` = épaisseur locale (U) en chaque point de `line`, `color` = teinte dominante du matériau du sourcil.
 */
export interface HostBrow { readonly outline: readonly { x: number; y: number }[]; readonly line: readonly { x: number; y: number }[]; readonly widths: readonly number[]; readonly color: string }
/** `right` : côté x > 0 de la vue de face (œil droit du dessin) ; `left` : côté x < 0. */
export interface HostEyes { readonly right: HostEye; readonly left: HostEye }

/** Résultat d'un rendu : pixels RGBA, SVG autonome (PNG incrusté) et tampon d'identifiants pour la vérification. */
export interface TurnRender {
  readonly w: number; readonly h: number; readonly rgba: Uint8ClampedArray;
  readonly svg: string;
  /** Identifiant de partie par pixel (0 = fond) et région peinte (0 fond, 1 peau, 2 cheveux, 3 œil, 4 bouche, 5 oreille, 6 cou, 7 sourcil). */
  readonly ids: Uint8Array; readonly regions: Uint8Array;
  /** px par unité U, et position image du pivot (x = 0, y = 0 du repère tête). */
  readonly ppu: number; readonly originX: number; readonly originY: number;
}
export const REGION = { bg: 0, skin: 1, hair: 2, eye: 3, mouth: 4, ear: 5, neck: 6, brow: 7 } as const;
