import type { HeadFrame } from '../ribbon';
import type { V3 } from '../vec';
import type { Certainty, Prop } from './state';
import type { Texture } from './measure';
import type { Xform } from './quat';

/**
 * MODÈLE DE DONNÉES de la compréhension capillaire (docs/HAIR-EXTRACTION-DATA-MODEL.md) : les 5 niveaux du protocole + la mèche à 4 familles de données (A identité, B géométrie, C apparence, D relations) + les
 * trois états de certitude sur CHAQUE propriété (`Prop`, voir `state.ts`). Les données ORIGINALES (le `RibbonProfile` extrait) ne sont jamais copiées ni modifiées : une mèche pointe vers son trait source.
 * Niveau 1 `HairStyle` › 2 `Region` › 3 `Group` › 4 `Strand` › 5 `Surface` (brins et fibres, par mèche).
 */
export type Pt = readonly [number, number];
export type RegionKind = 'fringe' | 'crown' | 'temple' | 'ear-nape' | 'halo' | 'fall';
export type StrandKind = 'main' | 'secondary' | 'fringe' | 'contour' | 'transition';
export type EdgeKind = 'neighbor' | 'continuity' | 'overlap' | 'sequence' | 'medial-lateral' | 'superior-inferior' | 'bilateral' | 'parent-direct' | 'occlusion-order';

/** Pose de la RÉFÉRENCE, déduite d'elle-même (jamais fournie par le moteur principal). Tangage et roulis : inconnus, ASSUMÉS nuls pour les déductions 3D (déclaré dans leurs `assumptions`). */
export interface RefPose { readonly yawDeg: Prop<number>; readonly pitchDeg: Prop<number>; readonly rollDeg: Prop<number>; /** Abscisse u de l'axe médian du visage dans le repère de tête de la référence. */ readonly axisU: Prop<number>; readonly head: 'default-head' }

/** Niveau 5 — brins et fibres d'une mèche. Ce qu'une projection ne donne pas reste `unknown` avec sa raison. */
export interface Surface {
  readonly grayAlong: Prop<readonly number[]>;
  readonly grayRootMidTip: Prop<{ readonly root: number; readonly mid: number; readonly tip: number }>;
  readonly texture: Prop<Texture>;
  readonly roughness: Prop<number>;
  readonly fiberCount: Prop<number>;
  readonly fiberDirection: Prop<number>;
  /** Couleur INTRINSÈQUE (albédo) : non séparable de l'éclairage cuit dans l'image — le gris mesuré est de la luminance ÉCLAIRÉE (`grayAlong`). */
  readonly intrinsicColor: Prop<string>;
  readonly specular: Prop<readonly number[]>;
  readonly anisotropy: Prop<number>;
  readonly castShadow: Prop<number>;
}

export interface VolumeSamples {
  /** Points sur la coque du crâne gonflée de `liftMid` (repère de tête 3D, unité H) ; `null` = le rayon manque la coque (retombée libre : profondeur non déterminable). */
  readonly points: readonly (V3 | null)[];
  /** Rayon d'incertitude de chaque point (demi-distance entre les points aux décollements extrêmes `lift`) ; `null` quand le point manque la coque. */
  readonly spread: readonly (number | null)[];
  readonly lift: readonly [number, number];
  readonly liftMid: number;
  readonly hit: number;
}

export interface Strand {
  // A — identité et anatomie
  readonly id: string;
  readonly source: { readonly ribbon: number; readonly hairIndex: number };
  readonly kind: Prop<StrandKind>;
  readonly region: string; readonly group: string;
  /** Parents hiérarchiques, du plus proche au plus lointain : [groupe, région, coiffure]. */
  readonly parents: readonly [string, string, string];
  /** Parent DIRECT (mèche dont celle-ci émerge) ; `null` quand rien ne le suggère. */
  readonly parent: Prop<string | null>;
  readonly children: readonly string[];
  /** Extrémité racine : 0 = premier point du trait, 1 = dernier. */
  readonly rootEnd: Prop<0 | 1>;
  readonly root: Prop<Pt>; readonly tip: Prop<Pt>;
  readonly emergence: Prop<V3>;
  readonly length: { readonly projected: Prop<number>; readonly real: Prop<{ readonly min: number; readonly est?: number }> };
  // B — géométrie et forme
  readonly centre: Prop<readonly Pt[]>;
  readonly contourL: Prop<readonly Pt[]>; readonly contourR: Prop<readonly Pt[]>;
  /** Profil de largeur LOCALE (un par point) : jamais une valeur unique. */
  readonly width: Prop<readonly number[]>;
  readonly taper: Prop<{ readonly ratio: number; readonly peakAt: number; readonly shape: 'tapered' | 'flared' | 'pinched' | 'uniform' }>;
  readonly curvature: Prop<readonly number[]>;
  readonly inflections: Prop<number>;
  readonly thickness: Prop<readonly number[]>; readonly torsion: Prop<readonly number[]>; readonly section: Prop<number>;
  readonly volume: Prop<VolumeSamples>;
  readonly tangents3: Prop<{ readonly start: V3; readonly end: V3 }>;
  // C — apparence et matière (niveau 5)
  readonly surface: Surface;
  /** Transformation locale (translation XYZ + rotation par quaternion), identité par défaut : commande de génération, jamais écrite par l'extraction. */
  readonly xform: Xform;
}

export interface Group { readonly id: string; readonly region: string; readonly strands: readonly string[]; readonly role: Prop<'dominant' | 'secondary' | 'contour' | 'transition'>; readonly flowDeg: Prop<number>; readonly inkShare: Prop<number>; readonly xform: Xform }
export interface Region { readonly id: string; readonly kind: RegionKind; readonly side: 'left' | 'right' | 'center'; readonly groups: readonly string[]; readonly strands: readonly string[]; readonly inkShare: Prop<number>; readonly bounds: Prop<readonly [number, number, number, number]>; readonly xform: Xform }

/** Arête TYPÉE du graphe de relations. Sens : `a → b` pour les relations orientées (voir `directed`), `a < b` (ordre alphabétique) pour les symétriques. */
export interface Edge {
  readonly kind: EdgeKind; readonly a: string; readonly b: string; readonly directed: boolean;
  readonly state: Certainty; readonly confidence: number; readonly basis: string;
  readonly attrs?: Readonly<Record<string, number | string>>;
}

export interface HairStyle {
  readonly id: string;
  readonly frame: HeadFrame & { readonly cell: number };
  readonly pose: RefPose;
  readonly bounds: Prop<readonly [number, number, number, number]>;
  readonly dominantOrientationDeg: Prop<number>;
  /** Équilibre gauche / droite de l'encre autour de l'axe du visage : −1 tout à gauche, +1 tout à droite. */
  readonly balance: Prop<number>;
  readonly implantation: Prop<readonly Pt[]>;
  readonly regions: readonly string[];
  readonly xform: Xform;
}

export interface HairStructure {
  readonly id: string;
  readonly style: HairStyle;
  readonly regions: readonly Region[]; readonly groups: readonly Group[]; readonly strands: readonly Strand[];
  readonly edges: readonly Edge[];
  /** Traits qui n'ont pas produit de mèche, avec la raison (jamais perdus en silence). */
  readonly dropped: readonly { readonly ribbon: number; readonly reason: string }[];
  readonly provenance: { readonly profile: string; readonly extractor: string; readonly builder: string };
}
