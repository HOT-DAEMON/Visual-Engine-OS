import { widenBounds } from '../descriptors/family';
import { faceHalfAt } from '../puff/puff';
import { BUNS_MEASURE } from './measure-data';

/**
 * DONNÉES DE LA FAMILLE « CHIGNONS JUMEAUX » (passe 27, références 04, 15, 47 ; docs/HAIR-BUNS-FAMILY.md). Source unique : `measure-data.ts` (généré de `measure-buns.py`) — rien n'est recopié à la main.
 *
 * UNITÉ = W, la largeur du visage aux pommettes de CHAQUE image (px), puis ramenée au visage du moteur : `FACE_W_H` = 2 × demi-largeur de l'enveloppe basse des visages à t = 0,42.
 * Pourquoi W et pas Hc (menton − sommet, unité des passes 12-26) : (1) le menton de 15 est caché par les mains ; (2) le front des références est ≈ 2 × plus haut que celui du moteur (œil → sommet 0,94 H contre 0,50 H) :
 * un rayon exprimé en Hc donne des chignons ≈ 30 % trop petits sur un visage du moteur (la passe 12 avait fixé 0,18-0,20 H ; en W on trouve 0,24-0,35 H) ; (3) un écart horizontal ne se raccourcit pas quand la tête pique.
 * Vertical : l'origine est le SOMMET DE LA CALOTTE (haut de la masse de cheveux entre les chignons, lu sur grille), pas la ligne d'implantation : c'est le seul repère vertical qui se transporte d'un front à l'autre.
 *
 * Seuls les ajustements `verdict: 'observed'` entrent dans les plages. Refusés (et pourquoi) : un chignon COUPÉ par le cadre (04 droit ; 47 : le seul disque détecté est refusé, les deux chignons sont coupés) donne un rayon sous-estimé par RANSAC (déjà refusé en passe 12).
 */
export const FACE_W_H: number = 2 * faceHalfAt(0.42);

type Bun = { readonly side: string; readonly verdict: string; readonly cx_W: number; readonly r_W: number; readonly cy_below_top_W: number; readonly top_above_skull_W: number; readonly outer_W: number };
const all = (Object.entries(BUNS_MEASURE) as [string, { buns: readonly Bun[] }][]).flatMap(([id, d]) => d.buns.map((b) => ({ ref: `${id}/${b.side}`, ...b })));
export const OBSERVED = all.filter((b) => b.verdict === 'observed');
export const REFUSED = all.filter((b) => b.verdict === 'refused');
/** Échantillons observés, en H du moteur. */
export const SAMPLES = {
  r: OBSERVED.map((b) => b.r_W * FACE_W_H), c: OBSERVED.map((b) => Math.abs(b.cx_W) * FACE_W_H), cy: OBSERVED.map((b) => b.cy_below_top_W * FACE_W_H), top: OBSERVED.map((b) => b.top_above_skull_W * FACE_W_H),
} as const;

/** Plage d'une série : la règle unique de `descriptors/family.ts` (`widenBounds`, non biaisée) ; `floor` = plancher de mesure (≈ l'erreur de lecture de l'ancre à 365 px : ±5 px ≈ 0,014 W). */
export function span(xs: readonly number[], floor: number): readonly [number, number] { const r = widenBounds(Math.min(...xs), Math.max(...xs), xs.length, floor, true); return [r.lo, r.hi]; }

export type State = 'observed' | 'deduced' | 'unknown';
/**
 * Lecture À L'ŒIL des traits non mesurés (état `deduced`, jamais `observed`) : frange, locks, raie, attache. Une lecture n'est pas une mesure : elle ne définit pas de plage, elle dit ce qui est OBSERVÉ SUR LES TROIS IMAGES (présence).
 * 04 : frange pleine à bord franc, deux longues mèches latérales ondulées, raie centrale légèrement décalée, anneau de perles vertes à la base de chaque chignon, mèches folles fines.
 * 15 : AUCUNE frange (tout est tiré), raie centrale nette, pas de mèche latérale, chouchou rose à la base, mèches folles fines et longues, tête piquée (menton caché).
 * 47 : frange pleine à bord franc, une longue mèche à gauche (courte à droite), raie centrale, pince dorée à la base, sommets des chignons coupés par le cadre.
 */
export const READ = {
  fringe: { state: 'deduced' as State, blunt: ['04', '47'], none: ['15'] },
  tie: { state: 'deduced' as State, present: ['04', '15', '47'] },
  locks: { state: 'deduced' as State, perSide: { '04': [2, 2], '15': [0, 0], '47': [1, 0] } },
  part: { state: 'deduced' as State, offsetW: { '04': 0.04, '15': -0.02, '47': -0.01 } },
} as const;

/** Ce qui n'est PAS connu, et pourquoi (jamais inventé). */
export const UNKNOWN: Readonly<Record<string, string>> = {
  bunRadiusCut: '04 (chignon droit), 47 (chignons gauche et droit, un seul disque détecté et refusé) : coupés par le cadre — rayon non mesurable, refusé',
  bunThickness: 'profondeur et épaisseur des chignons : une seule vue, de face (15 piquée) — aucune estimation de volume',
  bunHeightRange: 'seulement trois chignons observés (04 gauche, 15 gauche et droit) : plages ÉLARGIES par `unbiased`, pas validées en leave-one-out',
  texture: 'le sens du bobinage (spirale, corde, nattes) n\'est pas mesuré : lu à l\'œil (04 : mèches courbes qui entourent ; 15 : corde torsadée ; 47 : mèches enroulées)',
  threeQuarter: 'aucune référence de trois-quarts exploitable (52 : tête renversée, cheveux coupés) — la famille n\'est vérifiée que de face',
  hue: 'luminance seule : la couleur vient de l\'hôte (docs/HAIR-COLOR-RENDER.md) ; 15 est un lavis gris, 04 noir, 47 blond',
};
