import { catmullRom, mirrorPoly } from '../curve';
import type { Vec } from '../../geometry/eye/primitives';
import type { FaceParams } from '../../schema';
import type { NoseFrame } from './frame';
import { baseHalfAt } from './constraints';
import type { NoseAlaGeo } from './types';
import { flareK, SIDE_GAIN, sideOf } from './sides';

/**
 * Ailes du nez. Une aile est un VOLUME fermé : elle part de la pointe (jonction aile-lobule), contourne la crête alaire (le point le plus
 * saillant, `alarX`), descend jusqu'à l'attache sur la joue (sillon alaire) et revient le long du seuil de la narine vers la columelle.
 * L'épaisseur du bord et le volume sont des propriétés de rendu lues ici (`thicknessPx`) ; la forme, elle, ne dépend que du cadre.
 * Les points sont construits pour le côté DROIT et reflétés pour le gauche.
 */
export function alaGeometry(p: FaceParams, F: NoseFrame, tipX: number, baseWidth = 0): { left: NoseAlaGeo; right: NoseAlaGeo } {
  const a = p.nose.alae;
  const m = p.nose.morph;
  const span = F.baseY - F.alarY;
  const H = F.H;
  // Attache sur la joue : l'aile descend un peu sous la base du nez (0,004 H), plus quand `attachment` est faible (sillon plus profond).
  const foot = F.baseY + (0.004 + 0.004 * (1 - a.attachment)) * H;
  // Hauteur de l'aile (`morph.alae.size`) et courbure de son bord inférieur (`morph.alae.arch` : + = rétractée, le bord remonte).
  const up = 0.55 * m.alae.size * span;
  const arch = (m.alae.arch > 0 ? 0.42 : 0.28) * m.alae.arch * span;
  const build = (side: -1 | 1): NoseAlaGeo => {
    // Aile : un coin qui remonte le long de la paroi du nez (jonction haute près de la pointe), s'élargit en crête, redescend vers l'attache sur la joue
    // puis revient le long du seuil de la narine. Six points de contrôle, courbe de Catmull-Rom fermée, construits côté droit.
    const base: Vec[] = [
      { x: tipX + side * 0.75 * m.tip.deviation * F.tipHalf + F.tipHalf * 1.05, y: F.alarY - 0.9 * F.tipRy - up },
      { x: F.alarX * 0.78, y: F.alarY - 0.15 * F.tipRy - up },
      { x: F.alarX, y: F.alarY + 0.4 * span },
      // Pied de l'aile : sa position latérale est la LARGEUR DE BASE (axe `nose.base.width`, indépendant de l'écartement de la crête `alae.flare`). Neutre : 0,8 × la crête.
      { x: baseHalfAt(F, baseWidth), y: foot - 0.4 * arch },
      { x: F.colHalf + F.nw * 0.02, y: foot + 0.002 * H - arch },
      { x: F.colHalf + F.nw * 0.02, y: F.alarY + 0.35 * span - arch },
    ];
    // Asymétrie : l'aile d'un côté grandit et l'autre rétrécit (±22 %), autour du pied de la columelle.
    const k = 1 + 0.22 * m.alae.asymmetry * side;
    const sym = k === 1 ? base : base.map((q) => ({ x: F.colHalf + (q.x - F.colHalf) * k, y: foot + (q.y - foot) * k }));
    // Écarts propres à ce côté (`sides.ts`) : évasement, hauteur et hauteur d'insertion, indépendants les uns des autres.
    const s = sideOf(p.nose, side), kx = flareK(s.flare), ky = 1 + SIDE_GAIN.height * s.height, dy = -SIDE_GAIN.lift * s.lift * H;
    const ctrl = kx === 1 && ky === 1 && dy === 0 ? sym : sym.map((q) => ({ x: F.colHalf + (q.x - F.colHalf) * kx, y: foot + (q.y - foot) * ky + dy }));
    const raw = catmullRom(ctrl, true, 6);
    // Le polygone commence à la jonction avec la pointe (ctrl[0]) : les 3 premiers segments (3 × 6 sous-points + 1) forment le bord extérieur.
    const edge = raw.slice(0, 3 * 6 + 1);
    const crest = ctrl[2] as Vec;
    const heel = ctrl[3] as Vec;
    return {
      side,
      poly: side === 1 ? raw : mirrorPoly(raw),
      outerEdge: edge.map((q) => ({ x: side * q.x, y: q.y })),
      crest: { x: side * crest.x, y: crest.y },
      outerX: crest.x,
      base: { x: side * heel.x, y: heel.y },
      thicknessPx: F.nw * (0.03 + 0.05 * a.thickness),
    };
  };
  return { right: build(1), left: build(-1) };
}
