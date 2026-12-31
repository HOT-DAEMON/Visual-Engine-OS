import type { Vec } from '../../../geometry/eye/primitives';
import type { Poly } from '../../poly';
import type { ToothFamily } from '../../../schema/face-mouth-ext';
import type { ToothForm } from '../shared/anatomy';

/** Ellipse orientée (un volume mou) : même forme que `Blob` du moteur de structure, redéclarée ici pour garder la géométrie indépendante du rendu. */
export interface Bulb { readonly c: Vec; readonly rx: number; readonly ry: number; readonly rotDeg: number }

/** Visibilité RÉSOLUE d'un élément : canaux 0–1 déjà seuillés, et amplitude. `present` = faux ⇒ la géométrie n'est même pas construite. */
export interface Vis { readonly present: boolean; readonly geo: number; readonly ink: number; readonly light: number; readonly amp: number }

export interface CommissureRelief {
  readonly c: Vec;
  readonly side: -1 | 1;
  /** Ombre de fermeture (au-delà de la commissure), creux (fossette), plis courts, reflet de la lèvre au-dessus. */
  readonly shadow: Bulb;
  readonly dimple: Bulb | null;
  readonly creases: readonly Vec[][];
  readonly highlight: Bulb;
}

export interface LipAnatomy {
  /** Régions : lèvre supérieure coupée aux pics de l'arc ; lèvre inférieure coupée au tiers latéral. */
  readonly regions: { readonly upper: { readonly left: Poly; readonly center: Poly; readonly right: Poly }; readonly lower: { readonly left: Poly; readonly center: Poly; readonly right: Poly } };
  readonly tubercle: Bulb;
  /** Bords externes (jonction peau/vermillon) APRÈS roulement et affaissement, et ligne interne (muqueuse). */
  readonly vermilion: { readonly upperBorder: Vec[]; readonly lowerBorder: Vec[]; readonly inner: Vec[] };
  /** Bandes peintes : peau qui avale le vermillon (roulement +) ou vermillon / muqueuse en plus (roulement −, affaissement). */
  /** Contours FINAUX des deux lèvres (bord externe décalé par roulement, vermillon, régions, affaissement) : ce sont eux qui sont peints. */
  readonly shape: { readonly upper: Poly; readonly lower: Poly };
  /** Écarts par rapport au contour historique (peau qui avale le vermillon / vermillon en plus) : mesures, non peintes. */
  readonly skinOver: { readonly upper: Poly; readonly lower: Poly };
  readonly vermilionExtra: { readonly upper: Poly; readonly lower: Poly };
  readonly mucosa: Poly;
  /** Raccord au philtrum EXISTANT (`nose.regions.philtrum`) : extrémités basses des deux crêtes, liées aux pics de l'arc. */
  readonly philtral: { readonly leftFoot: Vec; readonly rightFoot: Vec; readonly peakLeft: Vec; readonly peakRight: Vec; readonly linkLeft: Vec[]; readonly linkRight: Vec[] };
  readonly cleft: { readonly fissure: Poly; readonly notch: Poly; readonly scar: Vec[]; readonly x: number } | null;
  readonly sublabial: { readonly sulcus: Vec[]; readonly center: Bulb; readonly bumpLeft: Bulb; readonly bumpRight: Bulb };
  readonly furrows: { readonly upper: Vec[][]; readonly lower: Vec[][] };
  readonly commissures: { readonly left: CommissureRelief; readonly right: CommissureRelief };
  /** Région de transition vers les commissures (peinte comme une zone d'amincissement du vermillon) ; `null` si `lips.transition` = 0. */
  readonly transition: { readonly left: Poly; readonly right: Poly } | null;
}

export type ToothKind = 'central' | 'lateral' | 'canine' | 'premolar' | 'molar';
export interface Tooth {
  /** Emplacement signé : ±1 incisive centrale (− = gauche de l'image) … ±8. */
  readonly slot: number;
  readonly kind: ToothKind;
  readonly poly: Poly;
  /** Bord de la gencive (collet) et bord libre (incisif). */
  readonly neck: Vec[];
  readonly edge: Vec[];
  readonly c: Vec;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly tiltDeg: number;
  readonly broken: number;
  /** Teinte propre (surcharge `teeth[]`), `null` = teinte de la dentition. */
  readonly yellow: number | null;
  /** Festons de gencive de cette dent (peints au-dessus du collet). */
  readonly gum: Poly;
  /** Anomalies (parité 3D) : forme, trait de fêlure, sillon de gémination, tartre 0–1. */
  readonly form: ToothForm;
  readonly crack: readonly Vec[] | null;
  readonly groove: readonly Vec[] | null;
  readonly stain: number;
  readonly relief: readonly (readonly Vec[])[];
  readonly color: string | null;
  readonly translucency: number | null;
  /** Collet découvert (racine visible entre la couronne et la gencive retirée). */
  readonly root: Poly | null;
}
export interface IsthmusGeo {
  readonly presence: number; readonly wall: Bulb; readonly velum: Poly; readonly front: Poly; readonly rim: readonly Vec[]; readonly back: Poly; readonly rimBack: readonly Vec[]; readonly uvula: Poly; readonly tonsils: readonly Bulb[];
}
export interface SalivaString { readonly a: Vec; readonly b: Vec; readonly mid: Vec; readonly broken: boolean; readonly width: number }
export interface SalivaGeo {
  readonly film: readonly Bulb[]; readonly drops: readonly { readonly c: Vec; readonly r: number }[]; readonly strings: readonly SalivaString[];
  readonly pool: Poly | null; readonly drip: { readonly from: Vec; readonly end: Vec; readonly width: number; readonly bead: number } | null; readonly opacity: number;
  /** Reflets sur les dents, la gencive, la langue et le fond (humidité par zone). */
  readonly glints: readonly Bulb[];
}
export interface Dentition {
  readonly family: ToothFamily;
  readonly upper: readonly Tooth[];
  readonly lower: readonly Tooth[];
  /** Emplacements demandés absents (laissent voir la cavité). */
  readonly missingSlots: readonly number[];
  readonly spanPx: number;
}

/** Contact calculé de la langue : où la pointe ou le dos touche l'arcade supérieure (`teeth`) ou le palais (`palate`). */
export interface TongueContact { readonly kind: 'teeth' | 'palate'; readonly c: Vec }
/** Langue sortie au-delà des lèvres : corps, sillon, bords, pointe, racine (dans la cavité), ombres portées sur la lèvre inférieure et le menton. */
export interface TongueOut { readonly body: Poly; readonly groove: Vec[]; readonly borderLeft: Vec[]; readonly borderRight: Vec[]; readonly tip: Vec; readonly root: Vec; readonly shadowOnLip: Bulb; readonly shadowOnChin: Bulb; readonly amount: number }

export interface OralGeo {
  readonly out: TongueOut | null;
  readonly tongue: { readonly contact: TongueContact | null; readonly body: Poly; readonly groove: Vec[]; readonly borderLeft: Vec[]; readonly borderRight: Vec[]; readonly tip: Vec; readonly papillae: Bulb[]; readonly shadow: Bulb; /** Dos relevé contre le voile (/k/). */ readonly dorsum: Poly | null } | null;
  readonly palate: { readonly poly: Poly; readonly rugae: Vec[][]; readonly uvula: Bulb | null } | null;
}

export interface MouthExt {
  readonly lips: LipAnatomy | null;
  readonly dentition: Dentition | null;
  readonly oral: OralGeo | null;
  readonly isthmus: IsthmusGeo | null;
  readonly saliva: SalivaGeo | null;
  /** Reliefs des joues : masséters, gonflement, creusement, buccinateur (parité 3D). */
  readonly cheeks: readonly { readonly c: Bulb; readonly tone: 'light' | 'shadow'; readonly opacity: number }[] | null;
}
