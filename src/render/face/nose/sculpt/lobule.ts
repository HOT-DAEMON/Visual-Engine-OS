import { el, urlRef } from '../../../../core/svg';
import { gradientStop as stop } from '../../../../materials';
import type { Vec } from '../../../../geometry/eye/primitives';
import { clip01, closedD, inkStroke, spot, type SculptCtx } from './kit';

/**
 * LOBULE (pointe) : ombre portée sur la lèvre, sphère modelée (lumière / ombre propre), contour inférieur à pleins et déliés — c'est lui qui donne
 * la FORME (ronde, carrée, pointue) —, plis de raccord avec les ailes (`tip.alarBlend`), cassure supra-pointe, sillon bifide et dômes.
 */
export function sculptTipShadow(c: SculptCtx): string[] {
  const { g, p, dir } = c;
  const t = g.tip;
  const proj = p.nose.tip.projection;
  const droop = Math.max(0, p.nose.morph.tip.droop);
  const cast = t.poly.map((q) => ({ x: t.c.x - dir.x * t.rx * 0.35 + (q.x - t.c.x) * 0.98, y: t.c.y + t.ry * (0.62 + 0.45 * proj + 0.25 * droop) + (q.y - t.c.y) * 0.55 }));
  return [c.plane(closedD(cast), c.shade, 0.22 + 0.55 * proj + 0.15 * droop, 2.2 - 0.5 * proj)];
}

export function sculptLobule(c: SculptCtx): string[] {
  const { g, p, dir, I } = c;
  const t = g.tip;
  const tp = p.nose.tip;
  const m = p.nose.morph.tip;
  const dom = p.nose.domes;
  const out: string[] = [];
  // Lobule DESSINÉ un peu plus large que le polygone anatomique (les dômes débordent sur les ailes) : sans cela la pointe se lit comme une bille posée.
  const poly = t.poly.map((q) => ({ x: t.c.x + (q.x - t.c.x) * 1.2, y: q.y }));
  const d = closedD(poly);
  // Volume : clair vers la lumière, ombre propre à l'opposé et en dessous.
  if (!c.cel) {
    const id = `${c.id}-nose-s-lobe`;
    c.defs.push(el('radialGradient', { id, cx: 0.5, cy: 0.42, r: 0.58, fx: clip01(0.5 + dir.x * 0.22), fy: clip01(0.42 + dir.y * 0.2) }, [stop(0, c.glow, clip01(0.35 * I)), stop(0.5, c.glow, 0.04), stop(0.82, c.shade, 0.08 + 0.14 * tp.projection + 0.2 * dom.prominence), stop(1, c.shade, 0)]));
    out.push(el('path', { d, fill: urlRef(id) }));
  } else {
    out.push(el('path', { d: closedD(lowerHalf(poly, t.c, t.ry * 0.18, -dir.x * t.rx * 0.16)), fill: c.shade, 'fill-opacity': 0.4 + 0.2 * tp.projection }));
  }
  // Contour inférieur : suit le polygone de la pointe (rond, carré ou losange), plein au centre.
  const under = poly.filter((q) => q.y > t.c.y + 0.32 * t.ry).sort((a, b) => a.x - b.x);
  out.push(inkStroke(c, under, 1.3 + 1.7 * tp.projection + 1.2 * Math.max(0, m.droop), 0.5 + 0.3 * (1 - tp.alarBlend)));
  // Plis latéraux lobule / ailes : nets si le raccord est franc, effacés s'il est fondu.
  for (const s of [-1, 1] as const) {
    // Le pli ne remonte pas au-dessus du milieu du lobule : joint à la cassure supra-pointe, il cernait la pointe d'un octogone.
    const pts: Vec[] = [{ x: t.c.x + s * t.rx * 1.16, y: t.c.y - t.ry * 0.2 }, { x: t.c.x + s * t.rx * 1.27, y: t.c.y + t.ry * 0.25 }, { x: t.c.x + s * t.rx * 1.18, y: t.c.y + t.ry * 0.62 }, { x: t.c.x + s * t.rx * 0.94, y: t.c.y + t.ry * 0.86 }];
    out.push(inkStroke(c, pts, 0.6 + 2.8 * (1 - tp.alarBlend), 0.85 * (1 - tp.alarBlend) ** 1.4, 0.55));
  }
  // Cassure supra-pointe : ombre FONDUE en creux au-dessus du lobule (un plan, pas un trait), reflet juste dessous.
  if (m.supratip > 0) {
    const y = t.c.y - t.ry * 1.04;
    out.push(spot(c, 'supra', { x: t.c.x, y }, t.rx * 1.25, t.ry * (0.28 + 0.14 * m.supratip), c.shade, 0.3 + 0.65 * m.supratip));
    out.push(spot(c, 'supra-l', { x: t.c.x, y: y + t.ry * 0.38 }, t.rx * 0.8, t.ry * 0.2, c.glow, 0.5 * m.supratip * I));
  }
  // Dômes : un reflet unique si les dômes sont fondus, deux reflets distincts quand ils se séparent ou que la pointe est bifide.
  const split = Math.max(m.cleft, clip01((dom.separation - 0.36) / 0.64));
  const hl = tp.highlight * I * (0.45 + 0.9 * dom.prominence) * 1.3 * c.shine;
  const light: Vec = { x: t.c.x + dir.x * t.rx * 0.24, y: t.c.y + dir.y * t.ry * 0.22 - t.ry * (0.12 + 0.3 * dom.height) };
  // Reflet : large et doux + point spéculaire net dont la taille et la force suivent `tip.highlight` (peau brillante ↔ mate).
  if (split < 0.12) {
    out.push(spot(c, 'hl', light, t.rx * (0.3 + 0.3 * tp.roundness + 0.3 * tp.highlight), t.ry * (0.24 + 0.26 * tp.roundness + 0.28 * tp.highlight), c.glow, hl));
    out.push(spot(c, 'hl-core', { x: light.x + dir.x * t.rx * 0.06, y: light.y - t.ry * 0.04 }, t.rx * (0.06 + 0.2 * tp.highlight), t.ry * (0.05 + 0.16 * tp.highlight), '#ffffff', tp.highlight ** 1.5 * 0.9 * I * c.shine));
  }
  else for (const s of [-1, 1] as const) {
    out.push(spot(c, `core${s < 0 ? 'l' : 'r'}`, { x: light.x + s * t.rx * (0.22 + 0.3 * split), y: light.y }, t.rx * (0.06 + 0.18 * tp.highlight), t.ry * (0.05 + 0.14 * tp.highlight), '#ffffff', tp.highlight ** 1.5 * 0.9 * I * c.shine));
    out.push(spot(c, `dome${s < 0 ? 'l' : 'r'}`, { x: light.x + s * t.rx * (0.22 + 0.3 * split), y: light.y }, t.rx * 0.36, t.ry * 0.38, c.glow, hl));
    out.push(spot(c, `domes${s < 0 ? 'l' : 'r'}`, { x: t.c.x + s * t.rx * (0.32 + 0.26 * split), y: t.c.y + t.ry * 0.45 }, t.rx * 0.46, t.ry * 0.4, c.shade, 0.35 * dom.prominence));
  }
  // Attache pincée : une encoche d'ombre de chaque côté, entre le dôme et l'aile.
  if (dom.pinch > 0) for (const s of [-1, 1] as const) out.push(spot(c, `pinch${s < 0 ? 'l' : 'r'}`, { x: t.c.x + s * t.rx * 0.92, y: t.c.y - t.ry * (0.2 + 0.3 * dom.height) }, t.rx * 0.22, t.ry * 0.5, c.shade, 0.75 * dom.pinch));
  // Sillon médian : pointe bifide (axe de forme) ou dômes très écartés.
  const groove = Math.max(m.cleft, clip01((dom.separation - 0.55) * 1.6));
  if (groove > 0) {
    out.push(inkStroke(c, [{ x: t.c.x, y: t.c.y - t.ry * 0.75 }, { x: t.c.x, y: t.c.y }, { x: t.c.x, y: t.c.y + t.ry * 0.5 }, { x: t.c.x, y: t.c.y + t.ry * (1 - 0.34 * m.cleft) }], 1.2 + 3 * groove, 0.25 + 0.65 * groove, 0.68));
  }
  return out;
}

/** Moitié basse du lobule décalée à l'opposé de la lumière : l'aplat d'ombre du style cel. */
function lowerHalf(poly: readonly Vec[], c: Vec, lift: number, shift: number): Vec[] {
  return poly.map((q) => (q.y >= c.y + lift ? q : { x: q.x * 0.92 + c.x * 0.08 + shift, y: c.y + lift + (q.y - c.y - lift) * 0.12 }));
}
