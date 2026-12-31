import type { NoseGeometry } from '../../face/nose';
import type { EngineHead } from '../engines/face-model';
import { fx } from '../engines/units';
import { SLIT } from '../../face/nose/base-mass';
import type { NoseVolume } from '../../schema/face-nose-volume';
import { noseLinks, type NoseLinks } from './relations';
import { SIDE_GAIN, sideOf } from '../../face/nose/sides';
import { clamp01 } from '../../core/math';

/**
 * DONNÉES ANATOMIQUES du nez volumétrique, lues sur la MÊME géométrie 2D que la vue de face (`NoseGeometry`) et sur les paramètres du nez :
 * aucune morphologie parallèle. Tout est en U (repère de la tête). Ce qui dépend de la surface du visage est résolu dans `sdf.ts`.
 * Les constantes sont des CHOIX de canon artistique, non mesurés sur des sujets réels (sauf l'allongement des fentes, `SLIT`).
 */
export interface NostrilSpec { readonly side: -1 | 1; readonly x: number; readonly long: number; readonly short: number; readonly tiltDeg: number }
export interface AlaSpec { readonly side: -1 | 1; readonly crest: number; readonly ex: number; readonly ey: number; readonly depthK: number; readonly lift: number }
export interface NoseVolumeData {
  readonly v: NoseVolume;
  /** Largeur 2D totale des ailes (U). */
  readonly width: number;
  readonly alae: readonly [AlaSpec, AlaSpec];
  readonly nostrils: readonly [NostrilSpec, NostrilSpec];
  readonly columella: { readonly r: number; readonly drop: number };
  /** Visibilité des narines (0 … 1) : incline le plan de la base. */
  readonly visibility: number;
  /** `root.depth` : une racine peu creusée donne une arête continue avec le front (`dorsum-read.ts`). */
  readonly rootDepth: number;
  readonly arch: number; readonly rim: number; readonly prominence: number; readonly separation: number;
  /** `domes.height` (−1 … 1) et `domes.pinch` (0 … 1). */
  readonly domeHeight: number; readonly pinch: number;
  /** `alae.thickness` : épaisseur du bord de l'aile (rebord narinaire et lobule alaire). `alae.attachment` : douceur du raccord aile-joue (0 = sillon net, 1 = fondu). `asym` : asymétrie des ailes (−1 … 1). */
  readonly alarThickness: number; readonly attachment: number; readonly asym: number;
  /** Force du sillon de chaque côté (gauche, droit) : `groove` commun + écart `sides`. Pente de paroi de chaque côté. */
  readonly grooves: readonly [number, number]; readonly slopes: readonly [number, number];
  readonly groove: number; readonly grooveLength: number; readonly fillet: number; readonly slope: number; readonly concavity: number; readonly ridge: number; readonly alarVolume: number;
  /** Loi des petites pointes : ≥ 1, amplifie le contour quand le lobule est petit (`tip.point`, `tip.cleft` restent lisibles). */
  readonly smallTip: number;
  /** Réglages de raccord (`relations.ts`), en écarts à leur valeur neutre. */
  readonly links: NoseLinks;
}

/** Demi-largeur de lobule (U) au-dessus de laquelle aucun renfort de contour n'est appliqué. */
export const SMALL_TIP_RX = 0.03, SMALL_TIP_MAX = 1.7, NOSTRIL_MIN_RATIO = 0.78;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
/** Demi-axe horizontal et vertical de l'aile de la planche (U), mêmes valeurs que les ellipsoïdes du nez par régions. */
const ALA_EX = 0.026, ALA_EY = 0.024;

export function noseVolumeData(e: EngineHead, v: NoseVolume, scale: { left: { kx: number; ky: number; alaX: number }; right: { kx: number; ky: number; alaX: number } }, rx: number): NoseVolumeData {
  const p = e.p.nose, g: NoseGeometry = e.nose, m = p.morph, width = fx(g.widthPx), o = p.nostrils;
  const asym = clamp(m.alae.asymmetry + 0.5 * o.asymmetry, -1, 1);
  const ala = (side: -1 | 1): AlaSpec => {
    const s = side === 1 ? scale.right : scale.left;
    // Asymétrie expressive : l'aile dominante est aussi plus HAUTE (lift) et plus PROJETÉE (depthK), pas seulement plus large.
    return { side, crest: s.alaX, ex: ALA_EX * s.kx, ey: ALA_EY * s.ky, depthK: 1 + 0.28 * asym * side, lift: 0.011 * asym * side + SIDE_GAIN.lift * sideOf(p, side).lift };
  };
  const nostril = (side: -1 | 1): NostrilSpec => {
    const n = side === 1 ? g.nostrils.right : g.nostrils.left;
    // Longueur : loi mesurée des fentes (réf. 03/04, `SLIT`) ; la taille choisie agit en racine carrée.
    const long = 0.5 * SLIT.lengthOverWidth * width * (fx(n.a) / (0.079 * width)) ** SLIT.sizeExponent * 1.15;
    const open = o.opening ?? 0.7;
    // forme et taille PROPRES au côté : `n.shape` porte la forme ; la loi en racine carrée amortit trop un écart voulu, il est ajouté en clair
    const own = 1 + SIDE_GAIN.nostrilSize * 0.6 * sideOf(p, side).nostrilSize;
    const short = Math.max(long / (1 + 1.6 * n.shape), 0.045 * width) * (0.55 + 0.65 * open);
    return { side, x: fx(n.c.x), long: long * own * (1 + 0.12 * v.septum * side), short: short * own * (1 + 0.3 * v.septum * side), tiltDeg: clamp(n.tiltDeg + 14 * m.alae.asymmetry * side, -20, 60) };
  };
  /** L'asymétrie reste lisible mais bornée : la petite narine garde au moins `NOSTRIL_MIN_RATIO` de la grande (sinon elle disparaît vue de dessous). */
  const balanced = (l: NostrilSpec, r: NostrilSpec): readonly [NostrilSpec, NostrilSpec] => {
    // une différence de taille demandée côté par côté abaisse le plancher (jusqu'à 0,55)
    const floor = NOSTRIL_MIN_RATIO - 0.115 * Math.abs(sideOf(p, 1).nostrilSize - sideOf(p, -1).nostrilSize);
    const up = (a: NostrilSpec, b: NostrilSpec): NostrilSpec => ({ ...a, long: Math.max(a.long, floor * b.long), short: Math.max(a.short, floor * b.short) });
    return [up(l, r), up(r, l)];
  };
  return {
    v, width,
    alae: [ala(-1), ala(1)],
    nostrils: balanced(nostril(-1), nostril(1)),
    columella: { r: fx(g.columella.half), drop: clamp(m.columella.drop + p.columella.hang, -1.5, 1.5) },
    visibility: o.visibility ?? clamp(0.5 + 0.5 * p.tip.rotation, 0, 1),
    alarThickness: p.alae.thickness, attachment: p.alae.attachment, asym,
    rootDepth: p.root.depth,
    arch: m.alae.arch, rim: o.rim, prominence: p.domes.prominence, separation: p.domes.separation, domeHeight: p.domes.height, pinch: p.domes.pinch,
    grooves: [clamp01(p.groove.depth + SIDE_GAIN.groove * sideOf(p, -1).groove), clamp01(p.groove.depth + SIDE_GAIN.groove * sideOf(p, 1).groove)],
    slopes: [clamp01(p.sidewall.slope + SIDE_GAIN.wall * sideOf(p, -1).wall), clamp01(p.sidewall.slope + SIDE_GAIN.wall * sideOf(p, 1).wall)],
    groove: p.groove.depth, grooveLength: p.groove.length, fillet: p.junction.cheek, slope: p.sidewall.slope, concavity: p.sidewall.concavity, ridge: p.dorsum.width, alarVolume: p.alae.volume,
    links: noseLinks(p),
    smallTip: clamp(SMALL_TIP_RX / Math.max(1e-6, rx), 1, SMALL_TIP_MAX),
  };
}
