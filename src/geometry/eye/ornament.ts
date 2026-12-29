import { darken, lighten, parseHex } from '../../core/color';
import { mulberry32 } from '../../core/prng';
import type { OrnamentSpec } from '../../schema/eye-ornament';
import type { Vec } from './primitives';

/** Géométrie des ORNEMENTS (passe 53) en repère unitaire (rayon 1, y vers le bas). Voir `schema/eye-ornament.ts`. */
export const ORNAMENT_SALT = 0x530a11ce;
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
/** Direction écran d'un cap : 0° = haut, 90° = droite. */
const dir = (deg: number): Vec => ({ x: Math.sin(deg * DEG), y: -Math.cos(deg * DEG) });

export interface OrnamentShape { readonly pts: Vec[]; readonly color: string; readonly alt: boolean }

const quad = (a: Vec, c: Vec, b: Vec, n: number): Vec[] => Array.from({ length: n }, (_, i) => { const t = i / n, u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; });

/** Contour local d'une forme : axe long vers le HAUT, demi-longueur `L`, demi-largeur `W`. */
function outline(o: OrnamentSpec, L: number, W: number): Vec[] {
  const at = (deg: number, r: number): Vec => { const d = dir(deg); return { x: d.x * r, y: d.y * r }; };
  switch (o.shape) {
    case 'star': {
      const n = o.points, arm = (k: number): number => L * (o.arms[k % o.arms.length] as number);
      // Côtés concaves : quadratiques dont le contrôle rentre vers le centre.
      return Array.from({ length: n }, (_, k) => {
        const a = (k * 360) / n, v = a + 180 / n, next = ((k + 1) * 360) / n, r = Math.min(W, arm(k) * 0.9);
        return [...quad(at(a, arm(k)), at(a + 90 / n, r * 0.7), at(v, r), 6), ...quad(at(v, r), at(next - 90 / n, r * 0.7), at(next, arm((k + 1) % n)), 6)];
      }).flat();
    }
    case 'bar': return [...quad({ x: 0, y: -L }, { x: W * 1.6, y: 0 }, { x: 0, y: L }, 10), ...quad({ x: 0, y: L }, { x: -W * 1.6, y: 0 }, { x: 0, y: -L }, 10)];
    case 'diamond': return [{ x: 0, y: -L }, { x: W, y: 0 }, { x: 0, y: L }, { x: -W, y: 0 }];
    case 'drop': return [...quad({ x: 0, y: -L }, { x: W * 0.25, y: -L * 0.2 }, { x: W, y: L * 0.45 }, 8), ...quad({ x: W, y: L * 0.45 }, { x: W * 0.8, y: L }, { x: 0, y: L }, 6), ...quad({ x: 0, y: L }, { x: -W * 0.8, y: L }, { x: -W, y: L * 0.45 }, 6), ...quad({ x: -W, y: L * 0.45 }, { x: -W * 0.25, y: -L * 0.2 }, { x: 0, y: -L }, 8)];
    case 'crescent': return [...quad({ x: -L, y: 0 }, { x: 0, y: -W * 2.6 }, { x: L, y: 0 }, 14), ...quad({ x: L, y: 0 }, { x: 0, y: -W * 0.6 }, { x: -L, y: 0 }, 14)];
    case 'ring': {
      // Anneau (ou arc si `span` < 360) de rayon L et de demi-épaisseur W.
      const span = Math.min(360, o.span), n = 48, arc = (r: number): Vec[] => Array.from({ length: n + 1 }, (_, i) => at(-span / 2 + (span * i) / n, r));
      return [...arc(L + W), ...arc(Math.max(0.005, L - W)).reverse()];
    }
    case 'moon': {
      // Vraie lune : disque de rayon L privé d'un disque de rayon Ri décalé de d vers la droite ; épaisseur à gauche = W (bornée pour garder deux cornes).
      const t = Math.min(W, L * 0.95), Ri = L * 0.84, d = Math.max(L - Ri + 1e-3, t - L + Ri);
      const x = (L * L - Ri * Ri + d * d) / (2 * d), y = Math.sqrt(Math.max(1e-9, L * L - x * x));
      const a0 = Math.atan2(y, x), b0 = Math.atan2(y, x - d), n = 30;
      const outer = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((TAU - 2 * a0) * i) / n; return { x: L * Math.cos(a), y: L * Math.sin(a) }; });
      const inner = Array.from({ length: n - 1 }, (_, i) => { const a = TAU - b0 - ((TAU - 2 * b0) * (i + 1)) / n; return { x: d + Ri * Math.cos(a), y: Ri * Math.sin(a) }; });
      return [...outer, ...inner];
    }
    case 'heart': return Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * TAU; return { x: (W * 16 * Math.sin(t) ** 3) / 16, y: (-L * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 16 }; });
    default: return Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * TAU; return { x: Math.cos(t) * W, y: Math.sin(t) * L }; });
  }
}

/** Teinte finale : luminosité puis saturation. */
export function ornamentColor(hex: string, brightness: number, saturation: number): string {
  let c = brightness > 0 ? lighten(hex, brightness) : brightness < 0 ? darken(hex, -brightness) : hex;
  if (saturation !== 0) {
    const [r, g, b] = parseHex(c), m = 0.2126 * r + 0.7152 * g + 0.0722 * b, k = 1 + saturation;
    const channel = (v: number): string => Math.round(Math.min(255, Math.max(0, m + (v - m) * k))).toString(16).padStart(2, '0');
    c = `#${channel(r)}${channel(g)}${channel(b)}`;
  }
  return c;
}

/** Tous les motifs d'un ornement, en repère unitaire. 5 tirages fixes par motif. */
export function ornamentShapes(o: OrnamentSpec, seed: number): OrnamentShape[] {
  const rnd = mulberry32((seed ^ ORNAMENT_SALT) >>> 0);
  const n = o.path === 'center' ? 1 : o.count;
  const c1 = ornamentColor(o.color, o.brightness, o.saturation), c2 = o.color2 ? ornamentColor(o.color2, o.brightness, o.saturation) : c1;
  return Array.from({ length: n }, (_, i) => {
    const u = [rnd(), rnd(), rnd(), rnd(), rnd()] as const;
    const t = n === 1 ? 0.5 : i / (n - 1);
    let a = o.heading, r = o.radius, px = 0, py = 0;
    if (o.path === 'ring') a = o.heading + (i * 360) / n;
    else if (o.path === 'arc') a = o.heading + (t - 0.5) * Math.min(360, o.span);
    else if (o.path === 'spiral') { a = o.heading + t * o.span; r = o.radius * (0.15 + 0.85 * t); }
    else if (o.path === 'cross') { a = o.heading + (i % 4) * 90; const per = Math.ceil(n / 4); r = o.radius * ((Math.floor(i / 4) + 1) / per); }
    else if (o.path === 'scatter') { a = o.heading + (u[0] - 0.5) * Math.min(360, o.span); r = o.radius * Math.sqrt(u[1]); }
    if (o.path === 'line') { const d = dir(o.heading); r = (t - 0.5) * 2 * o.radius; px = d.x * r; py = d.y * r; a = o.heading; }
    else {
      if (o.path !== 'center') { a += (u[2] - 0.5) * o.irregularity * (360 / Math.max(3, n)) * 1.4; r *= 1 + (u[3] - 0.5) * o.irregularity * 0.5; }
      const d = dir(a); px = d.x * r; py = d.y * r;
    }
    const k = Math.max(0.1, (1 + o.grade * (t - 0.5) * 1.6) * (1 + (u[4] - 0.5) * o.irregularity * 1.2));
    const base = o.orient === 'fixed' ? 0 : o.orient === 'tangent' ? a + 90 : o.orient === 'inward' ? a + 180 : a;
    const rot = (base + o.tilt + (u[2] - 0.5) * o.irregularity * 50) * DEG, cs = Math.cos(rot), sn = Math.sin(rot);
    const pts = outline(o, o.length * k, o.width * k).map((p) => ({ x: px + p.x * cs - p.y * sn, y: py + p.x * sn + p.y * cs }));
    return { pts, color: i % 2 ? c2 : c1, alt: i % 2 === 1 };
  });
}
