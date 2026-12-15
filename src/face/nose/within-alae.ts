import type { Vec } from '../../geometry/eye/primitives';
import type { NoseAlaGeo, NoseDorsumGeo, NoseTipGeo } from './types';

/**
 * LES AILES SONT LA PARTIE LA PLUS LARGE DU NEZ (fini `sculpted` seulement) : sur les combinaisons extrêmes (pointe déviée, fendue, aile étroite) l'arête ou la pointe débordaient les crêtes,
 * et la 3D ne pouvait plus suivre la silhouette 2D (`nose3d.tip-inside-alae`, `front-width-2d`). Corrigé ICI, dans la géométrie que lisent les deux.
 * La contrainte n'agit qu'AU-DELÀ de la tolérance des règles (3 %) : en deçà, les objets d'entrée sont rendus TELS QUELS (mesuré : jonction d'aile à +0,3 % en médiane, sans effet visible).
 */
export const TIP_ROOM = 0.94, WALL_ROOM = 0.98, TOLERANCE = 0.03;
/** La pointe se rétrécit jusqu'à cette part de sa largeur avant d'être ramenée vers l'axe. */
const TIP_SHRINK = 0.7;

export function tipWithinAlae(tip: NoseTipGeo, cleft: number, alae: { readonly left: NoseAlaGeo; readonly right: NoseAlaGeo }): NoseTipGeo {
  // demi-emprise d'un lobule fendu : deux dômes écartés de 0,5 rx·c, de rayon rx·(1 − 0,32 c) (voir `lobuleDomes`)
  const k = 1 + 0.18 * cleft, room = TIP_ROOM * Math.min(Math.abs(alae.left.crest.x), Math.abs(alae.right.crest.x));
  if (Math.abs(tip.c.x) + tip.rx * k <= room) return tip;
  const rx = Math.min(tip.rx, Math.max(TIP_SHRINK * tip.rx, (room - Math.abs(tip.c.x)) / k), room / k);
  const x = Math.sign(tip.c.x) * Math.min(Math.abs(tip.c.x), Math.max(0, room - rx * k)), s = rx / tip.rx;
  return { ...tip, c: { x, y: tip.c.y }, rx, poly: tip.poly.map((q) => ({ x: x + (q.x - tip.c.x) * s, y: q.y })) };
}

/** La crête est le point le plus saillant de l'aile : sa jonction haute la dépassait sur les combinaisons extrêmes (jusqu'à 20 %). */
export function alaWithinCrest(a: NoseAlaGeo): NoseAlaGeo {
  const max = Math.abs(a.crest.x), beyond = (q: Vec): boolean => q.x * a.side > max * (1 + TOLERANCE);
  if (!a.outerEdge.some(beyond) && !a.poly.some(beyond)) return a;
  const cut = (q: Vec): Vec => (q.x * a.side > max ? { x: a.side * max, y: q.y } : q);
  return { ...a, outerEdge: a.outerEdge.map(cut), poly: a.poly.map(cut), outerX: a.side * Math.min(Math.abs(a.outerX), max) };
}

/** Les deux ailes ; l'objet d'entrée TEL QUEL quand aucune ne dépasse. */
export function alaeWithinCrest<T extends { readonly left: NoseAlaGeo; readonly right: NoseAlaGeo }>(alae: T): T {
  const left = alaWithinCrest(alae.left), right = alaWithinCrest(alae.right);
  return left === alae.left && right === alae.right ? alae : { ...alae, left, right };
}

export function dorsumWithinAlae(d: NoseDorsumGeo, alae: { readonly left: NoseAlaGeo; readonly right: NoseAlaGeo }): NoseDorsumGeo {
  const cr = Math.abs(alae.right.crest.x), cl = Math.abs(alae.left.crest.x), right = WALL_ROOM * cr, left = WALL_ROOM * cl;
  const over = d.axis.some((q, i) => q.x + d.wallHalf[i]! > cr * (1 + TOLERANCE) || q.x - d.wallHalf[i]! < -cl * (1 + TOLERANCE));
  if (!over) return d;
  // l'axe dévié est d'abord contenu (arête comprise), puis la paroi est limitée par le côté le plus proche
  const axis: Vec[] = d.axis.map((q, i) => ({ x: Math.min(right - d.half[i]!, Math.max(-left + d.half[i]!, q.x)), y: q.y }));
  return { ...d, axis, wallHalf: d.wallHalf.map((w, i) => Math.min(w, right - axis[i]!.x, left + axis[i]!.x)) };
}
