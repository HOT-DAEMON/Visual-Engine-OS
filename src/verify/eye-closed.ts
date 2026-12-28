import { closedCurve, closedParts, closedPolyline } from '../geometry/eye/closed';
import { eyeLashSet } from '../geometry/eye/lashes';
import type { OpeningGeometry } from '../geometry/eye/opening';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 53 — VÉRIFICATION d'un œil fermé (`lids.closed`) : géométrie, anatomie, style, sur la même courbe que le rendu (`geometry/eye/closed.ts`).
 * Les contrôles d'iris, de pupille et de reflets n'ont pas d'objet (rien n'est dessiné sous la paupière).
 */
export function checkClosedEye(eye: EyeSpec, g: OpeningGeometry, svg: string): Check[] {
  const mood = eye.lids.closed!.mood;
  const c = closedCurve(g, mood);
  const pts = closedPolyline(c);
  const chordY = (x: number): number => g.pi.y + (g.po.y - g.pi.y) * ((x - g.pi.x) / (g.po.x - g.pi.x || 1));
  const sag = pts.reduce((s, p) => s + (p.y - chordY(p.x)), 0) / pts.length / g.hEff;
  const th = eye.lids.thickness * eye.shape.height;
  // La forme des cils : le même jeu que l'œil ouvert, retombé.
  const parts = closedParts(eye, g, mood);
  const open = eyeLashSet(eye, g, th).upper;
  const hanging = parts.upper.filter((l) => l.tip.y > l.base.y).length / Math.max(1, parts.upper.length);
  return [
    check('geometry', 'closed-lashes-kept', '==', parts.upper.length, open.length, 'des cils de l’œil ouvert manquent sur l’œil fermé'),
    ...(parts.upper.length ? [check('anatomy', 'closed-lashes-hang', '>=', hanging, 0.6, 'les cils d’une paupière close doivent retomber', 'warn')] : []),
    check('geometry', 'closed-svg-finite', '==', Number(!/NaN|Infinity|undefined/.test(svg)), 1, 'le SVG contient NaN, Infinity ou undefined'),
    check('geometry', 'closed-line-on-canthi', '<=', Math.hypot(pts[0]!.x - g.pi.x, pts[0]!.y - g.pi.y) + Math.hypot(pts.at(-1)!.x - g.po.x, pts.at(-1)!.y - g.po.y), 1e-6, 'la ligne fermée ne rejoint pas les canthi'),
    check('anatomy', 'closed-arc-direction', '>=', mood === 'smile' ? -sag : sag, -0.02, mood === 'smile' ? 'le sourire fermé doit s’arquer vers le haut' : 'la paupière fermée doit descendre vers le bord bas'),
    check('anatomy', 'closed-globe-hidden', '==', Number(!svg.includes(`${eye.id}-opening`)), 1, 'un globe reste dessiné sous la paupière fermée'),
    check('style', 'closed-line-reads', '>=', th * Math.abs(eye.transform.scale) * 0.62, 0.8, 'la ligne fermée fait moins d’un pixel', 'warn'),
  ];
}
