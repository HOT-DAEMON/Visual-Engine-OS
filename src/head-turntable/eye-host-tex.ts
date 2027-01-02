import { clamp, smooth } from './math';
import { hex, mix, type RGB } from './color';
import { LID_SHADOW, WHITE } from './eye-colors';
import { distPolyline, inPoly } from './engines/face-parts';
import { REGION, type HostEye, type HostEyes, type V3 } from './types';
import type { Pal, Tex } from './face-tex';
import { engineHighlights, irisAtoms, pupilDepthColor, samplePaint, toEyeLocal, upperInk } from './eye-host-look';

/** Données dérivées d'un œil d'hôte, calculées UNE fois (le peintre les lit à chaque pixel du visage) : contour fermé, boîte, demi-largeur, canthus externe. */
type Boxed = { readonly pts: { x: number; y: number }[]; readonly box: readonly [number, number, number, number] };
const boxed = (pts: readonly { x: number; y: number }[]): Boxed => { const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y); return { pts: pts as { x: number; y: number }[], box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; };
interface Prep { readonly ink: readonly Boxed[]; readonly outline: { x: number; y: number }[]; readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number; readonly cx: number; readonly hw: number; readonly outer: { x: number; y: number } }
const PREP = new WeakMap<HostEye, Prep>();
function prep(e: HostEye): Prep {
  let r = PREP.get(e);
  if (!r) {
    const outline = [...e.upper, ...[...e.lower].reverse()], xs = outline.map((q) => q.x), ys = outline.map((q) => q.y);
    // Œil fermé : la boîte englobe aussi l'encre transportée (les cils descendent sous la ligne).
    for (const q of [...(e.shutInk ?? []).flat(2), ...(e.openInk ?? []).flat()]) { xs.push(q.x); ys.push(q.y); }
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    PREP.set(e, (r = { ink: (e.openInk ?? []).map(boxed), outline, x0, x1, y0: Math.min(...ys), y1: Math.max(...ys), cx: (x0 + x1) / 2, hw: (x1 - x0) / 2, outer: e.upper[e.upper.length - 1]! }));
  }
  return r;
}

const upperY = (e: HostEye, x: number): number => { let b = e.upper[0]!, d = Infinity; for (const q of e.upper) { const dd = Math.abs(q.x - x); if (dd < d) { d = dd; b = q; } } return b.y; };
const dseg = (px: number, py: number, ax: number, ay: number, bx: number, by: number): number => {
  const vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1);
  return Math.hypot(px - ax - t * vx, py - ay - t * vy);
};

/**
 * Œil de l'HÔTE peint sur la surface du visage (coordonnées tête, orthographique le long de z : à 0° le tracé se superpose à l'œil du dessin de face).
 * Forme = ouverture réelle (paupières supérieure et inférieure du moteur d'œil), taille = celle de l'hôte, regard = décalage réel de l'iris dans l'ouverture (l'iris est recoupé par la paupière).
 * Mêmes conventions de style que l'œil de la planche : trait de paupière épais en haut, filet en bas, cil de bout, deux reflets, bague sombre de l'iris.
 */
export function eyeTexHost(E: HostEyes, p: V3, k: number, pal: Pal): Tex | null {
  const e = p.x >= 0 ? E.right : E.left, g = prep(e), x = Math.abs(p.x), y = p.y;
  if (x < g.x0 - 0.05 || x > g.x1 + 0.08 || y < g.y0 - 0.08 || y > g.y1 + 0.05) return null;
  const ink: Tex = { c: pal.ink, region: REGION.eye, ink: true }, s = g.hw / 0.085;
  // Cil de bout : part du canthus externe, vers l'extérieur et le haut (mêmes proportions que la planche, ramenées à la taille de l'œil).
  if (e.shutInk?.some((group) => group.reduce((n, c) => (inPoly(c as { x: number; y: number }[], x, y) ? n + 1 : n), 0) % 2 === 1)) return ink;
  // Passe 54 : cils et liner réels de l'œil (au lieu du trait de bout unique, gardé pour les formes tracées).
  if (g.ink.some((q) => x >= q.box[0] && x <= q.box[2] && y >= q.box[1] && y <= q.box[3] && inPoly(q.pts, x, y))) return ink;
  if (!e.shutInk && !e.openInk && dseg(x, y, g.outer.x - 0.1 * g.hw, g.outer.y - 0.01 * s, g.outer.x + 0.3 * g.hw, g.outer.y - 0.034 * s) < 0.0045 * k) return ink;
  const inside = inPoly(g.outline, x, y), au = clamp((x - g.cx) / g.hw, -1, 1);
  const ui = upperInk(e, x, g.x0, g.x1);   // passe 48 : profil du bord supérieur (pointe au canthus interne, tarse renflé) ; sans `look.edge` : k = 1, rien de coupé
  const dUp = distPolyline(e.upper, x, y), th = 0.0115 * k * (e.shutInk ? 0.6 : 1) * (0.7 + 0.5 * Math.pow(Math.max(0, 1 - au * au), 0.5)) * ui.k;   // œil fermé : trait plus fin, les cils transportés portent le dessin
  if (!ui.cut && (dUp < th * 0.6 || (dUp < th && !inside && y < upperY(e, x)))) return ink;
  if (Math.abs(au) < 0.95 && distPolyline(e.lower, x, y) < 0.0035 * k) return ink;
  if (!inside) return null;
  // Passe 55 : la ligne humide court juste au-dessus du trait inférieur ; le microdétail passe sous l'iris (sclère) puis sur tout le globe (film, contact), comme sur la face.
  const local = e.paint ? toEyeLocal(e.paint.frame, x, y) : null;
  const film = (c: RGB): Tex => {
    let out = local ? samplePaint(e.paint!.over, local.x, local.y, c) : c;
    if (e.wet) { const d = distPolyline(e.lower, x, y) - 0.0035 * k; if (d >= 0 && d < e.wet.width) out = mix(out, hex(e.wet.color), e.wet.opacity); }
    return { c: out, region: REGION.eye };
  };
  const { iris: ir, pupil: pu } = e, dx = x - ir.cx, dy = y - ir.cy, rr = Math.hypot(dx / ir.rx, dy / ir.ry), R = ir.rx;
  if (rr < 1) {
    const lk = e.look;
    if (!lk?.highlights) {   // reflets historiques de l'hôte (passe 48 : remplacés par ceux du moteur quand `look.highlights` existe)
      if (Math.hypot(dx + 0.29 * R, dy + 0.42 * R) < 0.26 * R) return { c: WHITE, region: REGION.eye };
      const light = mix(pal.iris, WHITE, 0.42);   // reflet d'iris : l'iris de l'hôte éclairci (la planche, bleue, avait un bleu clair fixe)
      if (Math.hypot(dx - 0.34 * R, dy - 0.35 * R) < 0.11 * R) return { c: mix(light, WHITE, 0.7), region: REGION.eye };
    }
    const light = mix(pal.iris, WHITE, 0.42);
    const hit = pu.contours.find((c) => inPoly(c as { x: number; y: number }[], dx, dy));
    if (hit) {
      if (!lk) return film(hex(pu.color));
      const pr = Math.max(1e-6, ...hit.map((q) => Math.hypot(q.x, q.y)));
      return film(engineHighlights(lk, pupilDepthColor(lk, hex(pu.color), Math.hypot(dx, dy) / pr), dx, dy, R));
    }
    const base = rr > 0.8 ? pal.deep : mix(pal.iris, light, smooth((dy / ir.ry) * 1.2) * 0.8);
    if (!lk) return film(base);
    return film(engineHighlights(lk, irisAtoms(lk, base, dx / ir.rx, dy / ir.ry, rr, pal.deep, pal.iris), dx, dy, R));
  }
  if (e.caruncle && inPoly(e.caruncle.pts as { x: number; y: number }[], x, y)) return { c: hex(e.caruncle.color), region: REGION.eye };
  const white = y < upperY(e, x) + 0.022 ? LID_SHADOW : WHITE;
  return film(local ? samplePaint(e.paint!.under, local.x, local.y, white) : white);
}

/** Passe 55 — peau autour de l'œil (enveloppe périoculaire, raccord joue, microrelief) : teinte `c` de la peau éclairée au point `p`. Identité sans ces composants. */
export function eyeSkinTint(E: HostEyes, p: V3, c: RGB): RGB {
  const e = p.x >= 0 ? E.right : E.left;
  if (!e.paint?.skin.length) return c;
  const q = toEyeLocal(e.paint.frame, Math.abs(p.x), p.y);
  return samplePaint(e.paint.skin, q.x, q.y, c);
}
