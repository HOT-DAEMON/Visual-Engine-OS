import { ball } from './loft';
import { vol } from './mk';
import type { Volume } from './types';
import { mul3, type P3 } from './vec3';

/** Contexte de la main transmis par `handVolumes` : repère palmaire (t le long de l'avant-bras, lat vers le pouce, up vers la paume), demi-largeur de paume, épaisseur, longueur de main. */
export interface HandCtx {
  readonly palmPt: (t: number, lat?: number, up?: number) => P3; readonly id: (k: string) => string; readonly sd: 'L' | 'R';
  readonly pw: number; readonly th: number; readonly palmN: P3; readonly L: number; readonly palmL: number;
  readonly lat: readonly number[]; readonly base: readonly number[]; readonly rt: number;
}

/**
 * DÉTAIL DE LA MAIN (itération 10), mesuré sur `references/anatomy/ref-05-mains.jpg` (relevé manuel de repères, ±6 px sur 286 : `references/anatomy/measures.json`, entrée `ref-05`).
 * Mesures reprises : losange de tendon dorsal = 0,096 × 0,16 de la longueur de main L, centré à 0,42 L du poignet (soit t = 0,76 de la paume), un par doigt long ;
 * coussinet palmaire distal = bande transversale de 0,20 L de haut sur toute la largeur de paume, au pied des doigts ; articulations MCP au pied de chaque doigt.
 * Décision de lecture : dans ref-05 les losanges sont décalés entre les doigts ; ici chacun est centré sur l'axe de son doigt (capuchon des extenseurs), écart assumé et documenté.
 */
export function handDetail(c: HandCtx): Volume[] {
  const out: Volume[] = [], { palmPt, id, sd, pw, th, palmN, L, palmL } = c, back = mul3(palmN, -1) as P3, wHalf = 0.048 * L, spanT = (0.08 * L) / palmL;
  for (let k = 1; k <= 4; k++) {
    // Le losange reste DANS la silhouette de la main (bord ≤ 0,93 de la demi-largeur de paume) : la première version, posée sur l'axe du doigt, dépassait de 2,4 unités du bord et changeait le cadrage du rendu.
    const lat0 = c.lat[k]!, lat = Math.sign(lat0) * Math.min(Math.abs(lat0) * 0.9, 0.93 - wHalf / pw), t0 = 0.76 - spanT, t1 = 0.76 + spanT;
    out.push(vol({ id: id(`diamond.${k}`), name: `losange du tendon extenseur — doigt ${k}`, group: 'hand', kind: 'muscle', side: sd, layer: 6, level: 3, tier: 2, tone: 0.16, mass: 'hand-diamond', origin: 'metacarpal', insertion: `finger-${k}-extensor-hood`, n: 7 },
      [[t0, 0.14, 0.06], [(t0 + 0.76) / 2, 0.62, 0.2], [0.76, 1, 0.3], [(t1 + 0.76) / 2, 0.62, 0.2], [t1, 0.14, 0.06]].map(([t, w, b]) => ({ c: palmPt(t!, lat, -1.0), a: wHalf * w!, b: th * b!, hint: back }))));
    out.push({ id: id(`mcp.${k}`), name: `doigt ${k} — articulation métacarpo-phalangienne (tête du métacarpien)`, group: 'joint', kind: 'joint', side: sd, parent: id(`finger.${k}.1`), level: 3, layer: 7, stations: ball(palmPt(c.base[k]! - 0.04, lat, -0.5), c.rt * 1.12), fibres: [], tone: 0.08, sphere: true });
  }
  // Métacarpien du pouce : le pouce naît près du poignet (bande radiale de ref-05, du poignet à l'articulation du pouce), pas au bord de la paume.
  const tb = c.base[0]!, tl = c.lat[0]!;
  out.push(vol({ id: id('thumb-metacarpal'), name: 'métacarpien du pouce', group: 'hand', kind: 'bone', side: sd, layer: 5, level: 2, tier: 0, tone: 0.04, n: 6 },
    [[0.03, 0.74, 0.1, 1.15], [0.12, 0.92, 0.2, 1.05], [tb, tl, 0.2, 0.95]].map(([t, lat, up, r]) => ({ c: palmPt(t!, lat!, up!), a: c.rt * 1.25 * r!, b: c.rt * 1.0 * r!, hint: palmN }))));
  // Coussinet palmaire distal : bande transversale (index → auriculaire) au pied des doigts ; 0,20 L de haut mesuré sur ref-05 (50 px / 240).
  out.push(vol({ id: id('palm-pad'), name: 'coussinet palmaire distal (têtes des métacarpiens)', group: 'hand', kind: 'fat', side: sd, layer: 6, level: 2, tier: 0, tone: 0.06, n: 7 },
    [-0.86, -0.4, 0.1, 0.55, 0.86].map((lat, i) => ({ c: palmPt(0.8 + 0.03 * Math.cos(i * 0.9), lat, 0.78), a: 0.085 * L * [0.7, 0.95, 1, 0.95, 0.75][i]!, b: th * [0.3, 0.38, 0.4, 0.38, 0.3][i]!, hint: palmN }))));
  return out;
}
