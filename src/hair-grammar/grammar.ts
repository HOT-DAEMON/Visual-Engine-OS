import type { HeadSpec } from './head';
import type { LockSpec } from './lock';
import { add, mul, norm, prng, v3, type V3 } from './vec';
import type { WidthOp } from './width-program';

/**
 * GRAMMAIRE DE COIFFURE : une coiffure = un CHAMP D'ÉCOULEMENT + des FAMILLES de mèches. Aucune coiffure n'a sa fonction :
 * les 12 coiffures de référence sont des jeux de paramètres (`profiles/*.ts`) interprétés par ce même générateur.
 *
 * Champ d'écoulement (au point de racine, repère de tête) : direction = somme pondérée de
 *   - `sweep`  : balayage global (vecteur de tête, ex. vers l'arrière ou vers le côté) ;
 *   - `swirl`  : rotation autour de l'axe de l'épi (`whorl`) — mèches qui tournent depuis le sommet ;
 *   - `radial` : écartement depuis l'épi (mèches qui retombent tout autour) ;
 *   - `fall`   : chute vers le bas (+y).
 * Une famille tire ses mèches dans une boîte (élévation × azimut) de la coque, avec des intervalles pour chaque grandeur :
 * longueur, courbure, ondulation, retroussé, décollement, largeur, ton. Le tirage est déterministe (graine).
 */
export interface Range { readonly lo: number; readonly hi: number }
const r = (lo: number, hi: number = lo): Range => ({ lo, hi });
export { r as range };

export interface FlowField {
  readonly whorl: V3;
  readonly sweep: V3;
  readonly swirl: number;
  readonly radial: number;
  readonly fall: number;
}

export interface FamilySpec {
  readonly id: string;
  readonly count: number;
  /** Boîte de racines sur la coque (degrés). */
  readonly el: Range; readonly az: Range;
  /** Poids de la direction locale du champ (1 = suit le champ) et direction imposée optionnelle ajoutée au champ. */
  readonly follow: number;
  readonly aim?: V3;
  /** Écart angulaire aléatoire du cap (rad, ±). */
  readonly fan: number;
  readonly length: Range; readonly bend: Range;
  readonly waveAmp: Range; readonly waveFreq: Range;
  readonly flickAmt: Range; readonly flickLen: Range;
  readonly lift0: Range; readonly lift1: Range; readonly liftPow: Range;
  readonly gravity: Range;
  readonly width: Range; readonly peak: Range; readonly taper: Range;
  readonly tone: Range; readonly strands: Range;
  readonly layer: LockSpec['layer'];
  /** Signe de la torsion (±1) : côté vers lequel se courbent les mèches (alterne par défaut). */
  readonly bendSign?: 1 | -1 | 0;
  /** Profil de largeur local (`width-program.ts`) recopié sur chaque mèche : ex. `flat` jusqu'au bout = bord franc (frange coupée droit), `bulge` = masse qui gonfle. */
  readonly widthProg?: readonly WidthOp[];
  /** Champ d'écoulement PROPRE à la famille (fusionné sur celui du profil) : un tourbillon local, ex. le nœud d'un chignon. Absent = champ du profil. */
  readonly field?: Partial<FlowField>;
  /** Étiquette de MASSE (`LockSpec.family`) si elle diffère de `id` : plusieurs familles qui ne sont qu'UNE masse pour le dessin (ex. les trois étages d'une frange à bord franc, dont les longueurs diffèrent pour aligner les pointes) la partagent, et la vérification de hiérarchie (`compose.ts`) les compte ensemble. `id` reste unique (identifiant des mèches). */
  readonly group?: string;
}

export interface HairProfile {
  readonly name: string; readonly head: HeadSpec; readonly field: FlowField; readonly families: readonly FamilySpec[];
  /** Étape finale optionnelle du générateur (déterministe) : transforme la liste de mèches tirées, ex. remplacer une mèche marquée par un groupe de brins entrelacés (`weaveStrands`). */
  readonly post?: (specs: LockSpec[], seed: number) => LockSpec[];
  /** FRONT DÉGAGÉ : implantation des cheveux à `hairlineH` H au-dessus de la ligne des yeux (ex. pixie de la réf. 32 : ≈ 0,36). Le contrôle `anat.dome` n'exige alors la calotte qu'au-dessus de cette ligne (`dome.ts`) ; absent = front couvert, comportement inchangé. */
  readonly hairlineH?: number;
}

const pick = (g: () => number, a: Range): number => a.lo + (a.hi - a.lo) * g();

/** Étiquettes de masse des nappes de COUVERTURE (`frame.ts` : `nape` = arrière, `side` = côtés) : substrat anatomique qui évite le crâne nu, pas une masse de composition. La hiérarchie (`compose.ts`) ne les compte pas ; la couverture (`anat.dome`, `anat.lateral`) les compte. */
export const COVER_LABELS: readonly string[] = ['nape', 'side'];

/** Famille d'un profil par son identifiant OU par son groupe (`LockSpec.family` porte `group ?? id`) : la première qui correspond. */
export const familyOf = (P: HairProfile, label: string): FamilySpec | undefined => P.families.find((f) => f.id === label) ?? P.families.find((f) => f.group === label);

/** Direction du champ en un point de racine du repère de tête. */
export function fieldDir(F: FlowField, p: V3): V3 {
  const d = add(p, mul(F.whorl, -1));
  const radial = norm(d);
  const swirl = norm(v3(radial.z, 0, -radial.x)); // rotation autour de l'axe vertical de l'épi
  return norm(add(add(add(mul(F.sweep, 1), mul(swirl, F.swirl)), mul(radial, F.radial)), v3(0, F.fall, 0)));
}

/** Tire UNE mèche de la famille `F` (indice `i` : alternance du sens de courbure). Brique commune du générateur et de l'ajustement. */
export function sampleLock(P: HairProfile, F: FamilySpec, i: number, g: () => number): LockSpec {
  const H = P.head;
  const el = pick(g, F.el); const az = pick(g, F.az);
  const root = v3(H.rx * Math.cos((el * Math.PI) / 180) * Math.sin((az * Math.PI) / 180), -H.ry * Math.sin((el * Math.PI) / 180), H.cz + H.rz * Math.cos((el * Math.PI) / 180) * Math.cos((az * Math.PI) / 180));
  const fd = fieldDir(F.field ? { ...P.field, ...F.field } : P.field, root);
  const base = F.aim ? add(mul(fd, F.follow), mul(norm(F.aim), 1 - F.follow + 0.0001)) : fd;
  // Écart de cap : rotation du vecteur autour de la verticale de la racine (rapide, suffisant pour l'éventail).
  const e = (g() * 2 - 1) * F.fan;
  const dir = v3(base.x * Math.cos(e) + base.z * Math.sin(e), base.y, -base.x * Math.sin(e) + base.z * Math.cos(e));
  const sign = F.bendSign === 0 ? 0 : (F.bendSign ?? (i % 2 === 0 ? 1 : -1));
  return {
    id: `${F.id}-${i}`, family: F.group ?? F.id, root: { el, az }, aim: norm(dir), length: pick(g, F.length),
    bend: sign * pick(g, F.bend), wave: { amp: pick(g, F.waveAmp) * (g() < 0.5 ? 1 : -1), freq: pick(g, F.waveFreq), phase: g() },
    flick: { amt: pick(g, F.flickAmt) * (g() < 0.5 ? 1 : -1), len: pick(g, F.flickLen) },
    lift0: pick(g, F.lift0), lift1: pick(g, F.lift1), liftPow: pick(g, F.liftPow), gravity: pick(g, F.gravity),
    width: pick(g, F.width), peak: pick(g, F.peak), taper: pick(g, F.taper), tone: pick(g, F.tone), strands: Math.round(pick(g, F.strands)), layer: F.layer,
    ...(F.widthProg ? { widthProg: F.widthProg } : {}),
  };
}

export function generate(P: HairProfile, seed = 1): LockSpec[] {
  const g = prng(seed);
  const out: LockSpec[] = [];
  for (const F of P.families) for (let i = 0; i < F.count; i++) out.push(sampleLock(P, F, i, g));
  return P.post ? P.post(out, seed) : out;
}
