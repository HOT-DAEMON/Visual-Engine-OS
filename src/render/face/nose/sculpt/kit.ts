import { mix, parseHex } from '../../../../core/color';
import { el, num, urlRef } from '../../../../core/svg';
import { faceIsCel } from '../../../../face/head-style';
import { gradientStop as stop } from '../../../../materials';
import type { Vec } from '../../../../geometry/eye/primitives';
import type { NoseCtx } from '../context';

/**
 * OUTILS DU FINI SCULPTÉ. Deux principes d'atelier : (1) une ligne de dessin a des PLEINS ET DÉLIÉS (ruban effilé, jamais un trait d'épaisseur
 * constante) ; (2) le style est une donnée : en `cel`, les plans d'ombre ont des bords nets (aucun flou), en lisse ils sont fondus.
 */
export interface SculptCtx extends NoseCtx {
  readonly cel: boolean;
  /** Couleur du trait (ombre propre la plus dense). */
  readonly ink: string;
  readonly shade: string;
  readonly glow: string;
  /** Part du reflet qu'une peau de cette luminance peut porter (0,45 pour une peau très sombre → 1 pour une peau claire). */
  readonly shine: number;
  /** Surface d'ombre ou de lumière : floue de `sigma` en lisse, nette en cel (opacité alors abaissée, un aplat paraît plus dense). */
  readonly plane: (d: string, color: string, opacity: number, sigma: number) => string;
}

export function sculptCtx(c: NoseCtx): SculptCtx {
  const cel = faceIsCel(c.p);
  const shade = mix(c.skin, c.ra.shadow, 0.85);
  const plane = (d: string, color: string, opacity: number, sigma: number): string => {
    const o = clip01(opacity);
    if (o < 0.01) return '';
    return cel ? el('path', { d, fill: color, 'fill-opacity': round(o * 0.72) }) : c.kit.fill(d, color, round(o), sigma * c.u);
  };
  // Un reflet éclairci au blanc se lit comme une tache froide sur une peau sombre : l'éclaircissement suit la luminance de la peau (0 → teinte de la lumière seule).
  const [r, g, b] = parseHex(c.skin);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return { ...c, cel, ink: mix(c.ra.shadow, '#000000', 0.38), shade, glow: mix(c.ra.light, '#ffffff', 0.25 * Math.min(1, lum * 2.2)), shine: 0.45 + 0.55 * Math.min(1, lum * 2.2), plane };
}

/** Couleur de la cavité d'une narine : SOURCE UNIQUE, lue par le rendu et par la vérification de style. */
export const nostrilInk = (shadow: string): string => mix(shadow, '#000000', 0.76);

export const clip01 = (v: number): number => Math.min(1, Math.max(0, v));
const round = (v: number): number => Math.round(v * 1000) / 1000;

export const closedD = (pts: readonly Vec[]): string => `M${pts.map((q) => `${num(q.x)} ${num(q.y)}`).join('L')}Z`;

/**
 * Ruban effilé le long d'une polyligne : épaisseur `width` au milieu, pointes nulles aux deux bouts.
 * `bias` déplace le plein vers le début (< 0,5) ou la fin (> 0,5) du trait.
 */
export function ribbonD(pts: readonly Vec[], width: number, bias = 0.5): string {
  const n = pts.length;
  if (n < 2 || width <= 0) return '';
  const left: Vec[] = [], right: Vec[] = [];
  const gamma = Math.log(0.5) / Math.log(Math.min(0.9, Math.max(0.1, bias)));
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(n - 1, i + 1)]!;
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l;
    const h = 0.5 * width * Math.sin(Math.PI * (i / (n - 1)) ** gamma);
    left.push({ x: pts[i]!.x + nx * h, y: pts[i]!.y + ny * h });
    right.push({ x: pts[i]!.x - nx * h, y: pts[i]!.y - ny * h });
  }
  return closedD([...left, ...right.reverse()]);
}

/** Trait d'encre effilé (net dans les deux styles ; un voile très léger l'adoucit en lisse). */
export function inkStroke(c: SculptCtx, pts: readonly Vec[], width: number, opacity: number, bias = 0.5, color = c.ink): string {
  const d = ribbonD(pts, width * c.u, bias);
  const o = round(clip01(opacity));
  if (!d || o < 0.01) return '';
  return c.cel ? el('path', { d, fill: color, 'fill-opacity': o }) : c.kit.fill(d, color, o, 0.45 * c.u);
}

/** Tache radiale (ombre ou lumière) : dégradé en lisse, ellipse pleine en cel. */
export function spot(c: SculptCtx, key: string, at: Vec, rx: number, ry: number, color: string, opacity: number): string {
  const o = round(clip01(opacity));
  if (o < 0.01 || rx <= 0 || ry <= 0) return '';
  if (c.cel) return el('ellipse', { cx: at.x, cy: at.y, rx: rx * 0.66, ry: ry * 0.66, fill: color, 'fill-opacity': round(o * 0.7) });
  const id = `${c.id}-nose-s-${key}`;
  c.defs.push(el('radialGradient', { id, cx: 0.5, cy: 0.5, r: 0.5 }, [stop(0, color, o), stop(0.55, color, round(o * 0.6)), stop(1, color, 0)]));
  return el('ellipse', { cx: at.x, cy: at.y, rx, ry, fill: urlRef(id) });
}

export { mix };
