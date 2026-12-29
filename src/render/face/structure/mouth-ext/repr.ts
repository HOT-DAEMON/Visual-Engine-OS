import { deepSkin, inkTone } from '../../../../face/mouth/ext/ink';
import { mulberry32 } from '../../../../core/prng';
import type { Vec } from '../../../../geometry/eye/primitives';
import { polyD } from '../../../../contact/types';
import { el } from '../../../../core/svg';
import type { MouthExt } from '../../../../face/mouth/ext';
import type { MouthGeo } from '../../../../face/mouth';
import { lineD } from '../../soft';
import type { StructureCtx } from '../kit';

export interface ReprPlan {
  /** Peindre le modelé volumétrique (dégradés, reflets) ; sinon aplats seulement. */
  readonly volume: boolean;
  /** Peindre des aplats plats à la place du modelé (modes `full`, `illustrative`). */
  readonly flat: boolean;
  readonly strokes: string[];
  /** Ligne de fermeture déjà dessinée par le mode : le rendu historique ne la redessine pas. */
  readonly drawsClosure: boolean;
}

const sub = (line: readonly Vec[], a: number, b: number): Vec[] => line.slice(Math.max(0, Math.floor(a * (line.length - 1))), Math.min(line.length, Math.ceil(b * (line.length - 1)) + 1));

/**
 * REPRÉSENTATION GRAPHIQUE : calque SÉPARÉ de la morphologie. Elle lit la géométrie (fermeture, contours) et décide quoi DESSINER ; elle ne la modifie
 * jamais (garde : `geometryDigest` identique pour les huit modes). Un volume important peut n'être dessiné que par un trait.
 */
/** Plafond d'un trait de la représentation graphique, en unités u : le vérificateur historique refuse > 5 u (un accent à ×2,4 atteignait 8 u). */
const MAX_W = 4.8;
export function reprPlan(c: StructureCtx, m: MouthGeo, x: MouthExt, lipColor: string, skin: string): ReprPlan {
  const R = c.p.mouth.repr, u = c.u;
  // Sur peau foncée le trait s'assombrit (au-dessus de 120 de luminance, rien ne change) et la lèvre inférieure reçoit un ton.
  const deep = deepSkin(skin), ink = inkTone(R.lineColor, lipColor, skin);
  const w = (0.8 + 2.6 * R.lineWeight) * u;
  const stroke = (pts: readonly Vec[], k = 1, cap: 'round' | 'butt' = 'round'): string => el('path', { d: lineD(pts), fill: 'none', stroke: ink, 'stroke-width': Math.min(MAX_W * u, w * k), 'stroke-linecap': cap, 'stroke-linejoin': 'round' });
  const upB = x.lips?.vermilion.upperBorder ?? m.upperLip.slice(0, m.closure.length);
  const loB = x.lips?.vermilion.lowerBorder ?? m.lowerLip.slice(m.closure.length).reverse();
  const rnd = mulberry32(R.seed);
  const pieces = (line: readonly Vec[], cover: number, k = 0.9): string[] => {
    const out: string[] = [];
    let t = 0;
    while (t < 1) { const len = 0.12 + 0.3 * rnd(); if (rnd() < cover) out.push(stroke(sub(line, t, Math.min(1, t + len)), k)); t += len + 0.06 * rnd(); }
    return out;
  };
  // Ton discret sur la lèvre inférieure : sur peau foncée, c'est lui qui donne la bouche au-delà du trait.
  const hint = (): string[] => (deep > 0 ? [el('path', { d: polyD(m.lowerLip), fill: lipColor, 'fill-opacity': 0.42 * deep })] : []);
  switch (R.mode) {
    case 'volumetric': return { volume: true, flat: false, strokes: [], drawsClosure: false };
    case 'minimal': return { volume: false, flat: false, strokes: [...hint(), stroke(m.closure, 1.1)], drawsClosure: true };
    case 'minimalAsym': {
      // Trait long = ligne de fermeture ; trait court = segment décentré sous elle, à 55 % de l'épaisseur de la lèvre inférieure (jamais sur le bord bas).
      const n = m.closure.length, a = Math.round(n * (0.36 + 0.14 * rnd())), b = a + Math.round(n * 0.26);
      const short = m.closure.slice(a, b).map((q, i) => ({ x: q.x, y: q.y + 0.55 * ((loB[a + i] as Vec).y - q.y) }));
      return { volume: false, flat: false, strokes: [...hint(), stroke(m.closure, 1.1), stroke(short, 0.8)], drawsClosure: true };
    }
    case 'closureLine': return { volume: false, flat: false, strokes: [...hint(), stroke(m.closure, 0.9), ...[m.corners.left, m.corners.right].map((k) => stroke([{ x: k.x, y: k.y - 1.6 * u }, { x: k.x + Math.sign(k.x) * 0.4 * u, y: k.y + 1.6 * u }], 0.8))], drawsClosure: true };
    case 'partial': return { volume: false, flat: false, strokes: [...pieces(upB, R.coverage), ...pieces(loB, R.coverage), ...pieces(m.closure, Math.min(1, R.coverage + 0.2))], drawsClosure: true };
    case 'full': return { volume: false, flat: true, strokes: [el('path', { d: polyD(m.upperLip), fill: 'none', stroke: ink, 'stroke-width': w, 'stroke-linejoin': 'round' }), el('path', { d: polyD(m.lowerLip), fill: 'none', stroke: ink, 'stroke-width': w, 'stroke-linejoin': 'round' })], drawsClosure: true };
    case 'illustrative': {
      const acc = (k: Vec): string => stroke([{ x: k.x - Math.sign(k.x) * 3 * u, y: k.y }, { x: k.x + Math.sign(k.x) * 1.4 * u, y: k.y + 0.4 * u }], 1.6 + 1.2 * R.accent);
      return { volume: false, flat: true, strokes: [el('path', { d: polyD(m.upperLip), fill: 'none', stroke: ink, 'stroke-width': Math.min(MAX_W * u, w * 1.25), 'stroke-linejoin': 'round' }), stroke(m.closure, 1.3), acc(m.corners.left), acc(m.corners.right)], drawsClosure: true };
    }
    case 'hybrid': return { volume: true, flat: false, strokes: [...pieces(upB, R.coverage * 0.8, 0.45), ...pieces(loB, R.coverage * 0.6, 0.45)], drawsClosure: false };
  }
}
