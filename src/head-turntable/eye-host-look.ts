import { clamp } from './math';
import { hex, mix, type RGB } from './color';
import { WHITE } from './eye-colors';
import { distPolyline, inPoly } from './engines/face-parts';
import { upperProfile48, INNER_CLEAR_TRIM } from '../render/eye/lid-edge-render';
import { halftoneCovers } from '../render/eye/iris-halftone';
import { chromaAt } from '../render/eye/iris-paint';
import type { HostEye, HostEyeLook, PaintShape } from './types';

/**
 * Passe 48 — l'iris-fleur, la trame de points, la profondeur de pupille, les reflets du moteur et le profil du bord supérieur, peints PAR PIXEL sur la tête (consomme `HostEye.look`, voir `render/head-3d-eye-look.ts`).
 * Repère : (nx, ny) = position dans l'iris en rayons d'iris (ellipse ramenée au disque unité), `rho` = distance au centre. Mêmes fonctions de géométrie que le rendu de face (`halftoneCovers`, `upperProfile48`).
 */

/** Atomes d'iris sous la pupille : fleur (fond sombre entre les pétales, pétales dégradés de la base au bout) puis trame de points, par-dessus la couleur `c` de l'iris. */
export function irisAtoms(l: HostEyeLook, c: RGB, nx: number, ny: number, rho: number, deep: RGB, mid: RGB): RGB {
  let out = l.chroma ? mix(c, hex(chromaAt(l.chroma, rho, Math.atan2(ny, nx))), l.chroma.opacity) : c;
  if (l.layers) out = samplePaint(l.layers, nx * 1000, ny * 1000, out);   // passe 55 : sous les atomes de détail, comme sur la face
  for (const s of l.strokes ?? []) if (nx >= s.box[0] && nx <= s.box[2] && ny >= s.box[1] && ny <= s.box[3] && inPoly(s.pts as { x: number; y: number }[], nx, ny)) out = mix(out, hex(s.color), s.opacity);   // passe 54 : mèches, emblème
  const f = l.flower;
  if (f && rho < f.reach * 0.94) {
    out = mix(out, mix(deep, [0, 0, 0], 0.35), 0.85 * f.gap);
    if (f.petals.some((p) => inPoly(p as { x: number; y: number }[], nx, ny))) { const t = clamp(rho / f.reach, 0, 1); const tint = hex(f.tint); out = mix(out, t < 0.55 ? mix(tint, mid, 0.55 * (1 - t / 0.55)) : mix(tint, WHITE, 0.3 * ((t - 0.55) / 0.45)), f.opacity); }
  }
  if (f?.whorl && rho < f.reach * 0.94 && f.whorl.petals.some((p) => inPoly(p as { x: number; y: number }[], nx, ny))) out = mix(out, hex(f.whorl.tint), f.whorl.opacity);   // passe 50 : seconde couronne
  for (const m of l.motifs ?? []) {   // passe 50 : motifs (rosaces / perles) dans l'ordre, sous la pupille
    const fillHit = m.fill !== null && m.polys.some((p) => inPoly(p as { x: number; y: number }[], nx, ny));
    if (fillHit) out = mix(out, hex(m.fill as string), m.opacity);
    if (m.stroke !== null && m.polys.some((p) => nearPolyEdge(p, nx, ny, m.strokeWidth / 2))) out = mix(out, hex(m.stroke), m.opacity);
  }
  for (const o of l.ornaments ?? []) if (inPoly(o.pts as { x: number; y: number }[], nx, ny)) out = mix(out, hex(o.color), o.opacity);
  for (const g of l.grain ?? []) if ((nx - g.x) ** 2 + (ny - g.y) ** 2 < g.r * g.r) out = mix(out, hex(g.color), g.opacity);
  if (l.constellation) out = samplePaint(l.constellation, nx * 1000, ny * 1000, out);
  const h = l.halftone;
  if (h && halftoneCovers({ pitch: h.pitch, angle: h.angle, size: h.size, falloff: h.falloff, axisDeg: h.axisDeg, shape: h.shape, color: null, opacity: h.opacity }, nx, ny)) out = mix(out, hex(h.color), h.opacity);
  return out;
}

/** Profondeur de la pupille : cœur teinté au centre, liseré clair au bord (distance normalisée `d` au bord de la pupille). */
export function pupilDepthColor(l: HostEyeLook, base: RGB, d: number): RGB {
  const p = l.depth; if (!p) return base;
  if (p.core && d < 0.6) return mix(base, hex(p.core), 0.9 * (1 - d / 0.6));
  if (p.rim && d > 1 - p.rimWidth * 2) return mix(base, hex(p.rim), 0.55);
  return base;
}

/** Reflets du moteur (ronds ou elliptiques ancrés à l'iris) posés sur la couleur `c` ; `null` : l'œil n'en a pas (l'hôte garde ses deux reflets historiques). */
export function engineHighlights(l: HostEyeLook, c: RGB, dx: number, dy: number, R: number): RGB {
  let out = c;
  for (const h of l.highlights ?? []) if (Math.hypot(dx - h.x * R, dy - h.y * R) < h.r * R) out = mix(out, WHITE, h.opacity);
  return out;
}

/** Facteur d'épaisseur de l'encre du bord supérieur au pixel d'abscisse `x` (profil de la passe 48) et part du bord coupée au bout interne ; `{ k: 1, cut: false }` sans `look.edge`. */
export function upperInk(e: HostEye, x: number, x0: number, x1: number): { k: number; cut: boolean } {
  const ed = e.look?.edge; if (!ed) return { k: 1, cut: false };
  const u = clamp((x - x0) / Math.max(1e-9, x1 - x0), 0, 1);
  return { k: upperProfile48(u, ed.innerClear, ed.tarsalPeak), cut: u < INNER_CLEAR_TRIM * ed.innerClear - 1e-9 };
}

/** Le point (nx, ny) est-il à moins de `d` du contour fermé `p` (distance au segment le plus proche) ? Trait des rosaces tracées (`motifs[].stroke`). */
function nearPolyEdge(p: readonly { x: number; y: number }[], nx: number, ny: number, d: number): boolean {
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!; const b = p[(i + 1) % p.length]!; const vx = b.x - a.x; const vy = b.y - a.y; const L = vx * vx + vy * vy;
    const t = L > 0 ? clamp(((nx - a.x) * vx + (ny - a.y) * vy) / L, 0, 1) : 0;
    if (Math.hypot(nx - (a.x + vx * t), ny - (a.y + vy * t)) <= d) return true;
  }
  return false;
}

/** Passe 55 — compose sur `base` les formes du rendu de face au point (x, y) du repère local de l'œil (surface : pair / impair ; trait : distance à la ligne ; dégradés interpolés). */
export function samplePaint(shapes: readonly PaintShape[], x: number, y: number, base: RGB): RGB {
  let out = base;
  for (const s of shapes) {
    if (x < s.box[0] || x > s.box[2] || y < s.box[1] || y > s.box[3]) continue;
    const pts = s.pts as { x: number; y: number }[];
    if (s.half !== undefined) { if (distPolyline(pts, x, y, s.half + 1) <= s.half) out = mix(out, hex(s.color), s.opacity); continue; }
    if (!inPoly(pts, x, y)) continue;
    const g = s.grad;
    if (!g) { out = mix(out, hex(s.color), s.opacity); continue; }
    const u = g.user ? x : (x - s.box[0]) / Math.max(1e-9, s.box[2] - s.box[0]), v = g.user ? y : (y - s.box[1]) / Math.max(1e-9, s.box[3] - s.box[1]);
    const dx = g.v[2] - g.v[0], dy = g.v[3] - g.v[1];
    const t = g.kind === 'radial' ? Math.hypot(u - g.v[0], v - g.v[1]) / Math.max(1e-9, g.v[2]) : ((u - g.v[0]) * dx + (v - g.v[1]) * dy) / Math.max(1e-9, dx * dx + dy * dy);
    const k = g.stops.findIndex((q) => q.at >= t), b = g.stops[k < 0 ? g.stops.length - 1 : k]!, a = g.stops[k <= 0 ? (k < 0 ? g.stops.length - 1 : 0) : k - 1]!;
    const f = b.at > a.at ? clamp((t - a.at) / (b.at - a.at), 0, 1) : 0, alpha = (a.opacity + (b.opacity - a.opacity) * f) * s.opacity;
    if (alpha > 0) out = mix(out, mix(hex(a.color), hex(b.color), f), alpha);
  }
  return out;
}

/** Point de la tête (x = |x|) → repère local de l'œil. */
export const toEyeLocal = (f: NonNullable<HostEye['paint']>['frame'], x: number, y: number): { x: number; y: number } => ({ x: f[0] * x + f[1] * y + f[2], y: f[3] * x + f[4] * y + f[5] });
