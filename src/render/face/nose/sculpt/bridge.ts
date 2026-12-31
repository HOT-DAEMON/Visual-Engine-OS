import { el, urlRef } from '../../../../core/svg';
import { CARTILAGE_AT, CARTILAGE_GAIN, cartilageWeight, humpCentre, humpWeight, humpWidth } from '../../../../face/nose/morph';
import { gradientStop as stop } from '../../../../materials';
import type { Vec } from '../../../../geometry/eye/primitives';
import { closedD, inkStroke, ribbonD, spot, type SculptCtx } from './kit';
import { SIDE_GAIN, sideOf } from '../../../../face/nose/sides';

/**
 * ARÊTE ET PAROIS : deux plans latéraux (de l'arête au raccord de la joue), un plan frontal éclairé, et la lecture de face des reliefs :
 * bosse (reflet + ombre sous la bosse + angle de la silhouette), ensellure (bande d'ombre transversale), arête irrégulière (reflet brisé).
 */
export function sculptBridge(c: SculptCtx): string[] {
  const { g, p, dir, I, u } = c;
  const { axis, half, wallHalf } = g.dorsum;
  const n = axis.length;
  const m = p.nose.morph.bridge;
  const side = p.nose.sidewall;
  const out: string[] = [];
  const relief = 0.3 + 0.7 * p.nose.bridge;
  const at = (i: number, x: number): Vec => ({ x: axis[i]!.x + x, y: axis[i]!.y });
  for (const s of [-1, 1] as const) {
    // Côté opposé à la lumière : ombre franche ; côté lumière : plan à peine teinté. Parois abruptes = plus sombres et plus nettes.
    const away = clip(0.55 - 0.45 * s * dir.x);
    const wall = sideOf(p.nose, s).wall, slope = wall === 0 ? side.slope : clip(side.slope + SIDE_GAIN.wall * wall);   // `clip` arrondit : jamais sur un côté non réglé
    const inner = axis.map((_, i) => at(i, s * half[i]! * 0.72));
    const outer = axis.map((_, i) => at(i, s * Math.max(wallHalf[i]!, half[i]! * 0.95) * (1.12 + 0.2 * (1 - slope))));
    const heel: Vec = { x: s * g.alae[s < 0 ? 'left' : 'right'].outerX * 0.86, y: g.alae[s < 0 ? 'left' : 'right'].crest.y };
    const d = closedD([...inner, heel, ...[...outer].reverse()]);
    const gid = `${c.id}-nose-sp${s}`;
    const alpha = (0.2 + 0.55 * away) * relief * (0.65 + 0.7 * slope);
    // Le dégradé n'est déclaré que s'il sert : en cel la paroi est un aplat net.
    if (!c.cel) c.defs.push(el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: 0, y1: g.root.y, x2: 0, y2: heel.y }, [stop(0, c.shade, 0), stop(0.28, c.shade, clip(alpha * 0.8)), stop(0.8, c.shade, clip(alpha)), stop(1, c.shade, clip(alpha * 0.45))]));
    out.push(c.cel ? el('path', { d, fill: c.shade, 'fill-opacity': clip(away > 0.5 ? alpha * 0.85 : alpha * 0.3) }) : el('g', { filter: c.kit.blur((2.6 - 1.4 * slope) * u) }, [el('path', { d, fill: urlRef(gid) })]));
    // Gouttière de la paroi (`sidewall.concavity`) : pli d'ombre entre l'arête et le sillon.
    const gutter = axis.slice(Math.floor(n * 0.4), Math.floor(n * 0.92)).map((q, j) => { const i = Math.floor(n * 0.4) + j; return { x: q.x + s * (half[i]! * 0.7 + wallHalf[i]! * 0.55), y: q.y }; });
    out.push(inkStroke(c, gutter, 1.2 + 3.2 * side.concavity, 0.5 * side.concavity, 0.65, c.shade));
    // Flanc du relief dorsal : ombre FONDUE sur le côté opposé à la lumière (un trait se lirait comme un glyphe posé sur le nez).
    if (m.hump > 0 || m.irregular > 0) {
      const k = Math.max(m.hump, m.irregular);
      const flank = axis.map((_, i) => at(i, s * half[i]! * 0.92)).filter((_, i) => { const t = i / (n - 1); return m.irregular > 0.3 ? t > 0.1 && t < 0.85 : Math.abs(t - humpCentre(m.humpAt)) < 1.3 * humpWidth(m.humpSpan); });
      if (flank.length > 2) out.push(c.plane(ribbonD(flank, (2.5 + 3 * k) * u), c.shade, (0.12 + 0.42 * k) * away, 1.6));
    }
  }
  // Plan frontal : reflet effilé le long de l'axe, décalé vers la lumière ; sa largeur suit celle de l'arête (fine et saillante ↔ large et plate).
  const start = Math.floor(n * 0.12);
  const ridge = axis.slice(start).map((q, j) => ({ x: q.x + dir.x * half[start + j]! * 0.3, y: q.y }));
  const mid = half[Math.floor(n / 2)]!;
  const strength = (0.18 + 0.5 * p.nose.bridge) * I * (p.nose.dorsum.shape === 'concave' ? 0.7 : 1) * (1 - 0.45 * Math.max(0, m.width));
  // Une arête irrégulière se lit par l'ondulation de l'axe et des flancs : le reflet reste CONTINU (découpé, il se lisait en « collier de perles »).
  out.push(c.plane(ribbonD(ridge, Math.max(2 * u, mid * 1.15)), c.glow, strength, 1.4));
  // Racine (`root.depth`, `root.width`) : creux d'ombre entre les yeux, au niveau du nasion, dont la force suit la profondeur.
  const r0 = axis[Math.min(3, n - 1)]!;
  out.push(spot(c, 'root', r0, Math.max(g.dorsum.half[0]!, 1) * (2.6 + 3.2 * p.nose.root.width), (g.baseY - g.root.y) * 0.12, c.shade, 0.15 + 0.7 * p.nose.root.depth));
  // Bosse : point lumineux au sommet, ombre en croissant juste en dessous. Ensellure : bande d'ombre transversale.
  if (m.hump !== 0) {
    const i = Math.round(humpCentre(m.humpAt) * (n - 1));
    const q = axis[i]!, w = half[i]!;
    const k = Math.abs(m.hump) * humpWeight(humpCentre(m.humpAt), m.humpAt, m.humpSpan);
    const h = (g.baseY - g.root.y) * 0.1 * (humpWidth(m.humpSpan) / 0.17);
    if (m.hump > 0) {
      out.push(spot(c, 'hump-l', { x: q.x + dir.x * w * 0.35, y: q.y - h * 0.4 }, w * 0.8, h * 1.3, c.glow, 0.7 * k * I));
      out.push(spot(c, 'hump-u', { x: q.x - dir.x * w * 0.2, y: q.y + h * 1.15 }, w * 1.15, h * 0.75, c.shade, 0.75 * k));
    } else {
      out.push(spot(c, 'hump-s', q, w * 2.1, h * 1.2, c.shade, 0.85 * k));
      out.push(spot(c, 'hump-b', { x: q.x, y: q.y + h * 1.9 }, w * 0.9, h * 0.9, c.glow, 0.5 * k * I));
    }
  }
  // Tiers cartilagineux, indépendant de la bosse : creux = bande d'ombre basse ; bombé = reflet allongé et ombre dessous.
  if (m.cartilage !== 0) {
    const i = Math.round(CARTILAGE_AT * (n - 1)), q = axis[i]!, w = half[i]!, h = (g.baseY - g.root.y) * 0.08;
    const k = Math.abs(m.cartilage) * CARTILAGE_GAIN * cartilageWeight(CARTILAGE_AT);
    if (m.cartilage < 0) out.push(spot(c, 'cart-s', q, w * 1.6, h, c.shade, 0.8 * k));
    else {
      out.push(spot(c, 'cart-l', { x: q.x + dir.x * w * 0.3, y: q.y }, w * 0.7, h * 1.4, c.glow, 0.75 * k * I));
      out.push(spot(c, 'cart-u', { x: q.x - dir.x * w * 0.2, y: q.y + h * 1.4 }, w, h * 0.6, c.shade, 0.7 * k));
    }
  }
  return out;
}

const clip = (v: number): number => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
