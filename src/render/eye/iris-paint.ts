import { darken, lighten, mix } from '../../core/color';
import { mulberry32 } from '../../core/prng';
import { el, num, urlRef } from '../../core/svg';
import { gradientStop as stop } from '../../materials';
import type { IrisChromaSpec, IrisFilamentsSpec, IrisGrainSpec } from '../../schema/eye-iris-paint';
import { subPixel, type IrisFrame, type IrisPalette } from './iris-strands';

/** Peinture de l'iris (passe 53) : fond chromatique, mèches et grain. Voir `schema/eye-iris-paint.ts`. */
export const FILAMENT_SALT = 0x53f11a00;
export const GRAIN_SALT = 0x5367a100;
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
/** Bandes du fondu haut → bas. */
export const SPLIT_BANDS = 10;

const along = (cols: readonly string[], t: number): string => {
  const x = Math.min(1, Math.max(0, t)) * (cols.length - 1);
  const i = Math.min(cols.length - 2, Math.floor(x));
  return mix(cols[i] as string, cols[i + 1] as string, x - i);
};

/** Couleur du fond au point polaire (rho, a) : SOURCE UNIQUE du rendu, des mèches, du grain et de la palette du détail. `a` en radians écran (π/2 = bas). */
export function chromaAt(ch: IrisChromaSpec, rho: number, a: number): string {
  const t = (rho - ch.from) / Math.max(0.05, ch.to - ch.from);
  const up = along(ch.upper, t);
  if (!ch.lower) return up;
  const v = Math.sin(a) * rho;
  const w = ch.split <= 0 ? (v > 0 ? 1 : 0) : Math.min(1, Math.max(0, 0.5 + v / (2 * ch.split)));
  return mix(up, along(ch.lower, t), w);
}

/** Palette du détail d'iris quand un fond peint existe : mêmes rôles que `irisPalette`, lus sur le fond. */
export function chromaPalette(ch: IrisChromaSpec): IrisPalette {
  const center = chromaAt(ch, 0.25, Math.PI / 2), mid = chromaAt(ch, 0.6, Math.PI / 2), edge = chromaAt(ch, 0.9, -Math.PI / 2);
  return { center, mid, edge, light: lighten(mid, 0.45), dark: darken(edge, 0.3) };
}

/** Fond peint : disque au dégradé du haut, puis la moitié basse en `SPLIT_BANDS` calottes emboîtées (l'opacité 1/(N−k+1) donne un fondu linéaire exact). */
export function renderChroma(ch: IrisChromaSpec, c: { x: number; y: number }, rx: number, ry: number, id: string, defs: string[]): string {
  const R = rx;
  const grad = (gid: string, cols: readonly string[]): void => {
    defs.push(el('radialGradient', { id: gid, gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: num(R) }, cols.map((col, i) => stop(+(ch.from + ((ch.to - ch.from) * i) / (cols.length - 1)).toFixed(4), col, 1))));
  };
  grad(`${id}-ch`, ch.upper);
  const out = [el('circle', { cx: 0, cy: 0, r: num(R), fill: urlRef(`${id}-ch`) })];
  if (ch.lower) {
    grad(`${id}-chl`, ch.lower);
    const bands = ch.split <= 0 ? 1 : SPLIT_BANDS;
    for (let k = 0; k < bands; k++) {
      const v = bands === 1 ? 0 : -ch.split + (2 * ch.split * (k + 0.5)) / bands;
      const y = Math.max(-0.999, Math.min(0.999, v)) * R;
      const x = Math.sqrt(R * R - y * y);
      out.push(el('path', { d: `M${num(-x)} ${num(y)}H${num(x)}A${num(R)} ${num(R)} 0 ${y < 0 ? 1 : 0} 1 ${num(-x)} ${num(y)}Z`, fill: urlRef(`${id}-chl`), 'fill-opacity': +(1 / (bands - k)).toFixed(4) }));
    }
  }
  return el('g', { transform: `translate(${num(c.x)} ${num(c.y)}) scale(1 ${num(ry / rx)})`, ...(ch.opacity < 1 ? { opacity: ch.opacity } : {}) }, out);
}

const shade = (col: string, light: boolean, k: number): string => (light ? lighten(col, k) : darken(col, k));
/** Regroupe les tracés de même couleur (arrondie à 4 bits par canal) et même opacité : des centaines d'atomes, quelques dizaines de nœuds. */
function bucket(): { add: (col: string, op: number, d: string) => void; emit: () => string } {
  const map = new Map<string, string[]>();
  return {
    add: (col, op, d) => {
      const q = `#${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(col.slice(i, i + 2), 16) / 16) * 16).toString(16).padStart(2, '0')).join('')}|${Math.round(op * 10) / 10}`;
      const l = map.get(q);
      if (l) l.push(d); else map.set(q, [d]);
    },
    emit: () => el('g', {}, [...map].map(([k, ds]) => { const [fill, op] = k.split('|') as [string, string]; return el('path', { d: ds.join(''), fill, 'fill-opacity': +op }); })),
  };
}

/** Volute effilée : arc spiralé (rayon décroissant) partant du bout d'une mèche, tracé en contour (largeur → 0), en coordonnées normalisées de l'iris. */
function volute(f: IrisFrame, rho: number, a: number, size: number, w: number, side: 1 | -1, limit: number): string {
  const n = 16;
  const tx = Math.cos(a), ty = Math.sin(a), nx = -ty * side, ny = tx * side;
  const cx = tx * rho + nx * size * 0.55, cy = ty * rho + ny * size * 0.55;
  const spine = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1), th = t * Math.PI * 2.35, r = size * 0.55 * (1 - 0.72 * t);
    return { x: cx + (-nx * Math.cos(th) + tx * Math.sin(th)) * r, y: cy + (-ny * Math.cos(th) + ty * Math.sin(th)) * r, w: w * (1 - 0.92 * t) };
  });
  const side2 = (s: 1 | -1): string[] => spine.map((p, i) => {
    const q = spine[Math.min(n - 1, i + 1)]!, o = spine[Math.max(0, i - 1)]!;
    const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1;
    const x = p.x - (dy / l) * p.w * s, y = p.y + (dx / l) * p.w * s;
    const at = f.at(Math.min(limit, Math.hypot(x, y)), Math.atan2(y, x));
    return `${num(at.x)},${num(at.y)}`;
  });
  return `M${side2(1).join('L')}L${side2(-1).reverse().join('L')}Z`;
}

export function filaments(f: IrisFrame, pal: IrisPalette, ch: IrisChromaSpec | null, o: IrisFilamentsSpec, rhoP: number, seed: number): string {
  const rnd = mulberry32((seed ^ FILAMENT_SALT) >>> 0);
  const out = bucket();
  const centres = Array.from({ length: Math.max(3, Math.round(o.count / 9)) }, () => rnd() * TAU);
  const from = Math.max(o.from, rhoP * 1.03);
  const span = Math.max(0.05, o.to - from);
  const at = (rho: number, a: number): string => { const p = f.at(Math.min(0.995, rho), a); return `${num(p.x)},${num(p.y)}`; };
  const lens = (r0: number, a0: number, r1: number, a1: number, w: number): string => {
    const rm = (r0 + r1) / 2, am = (a0 + a1) / 2 - o.curl * 0.14, da = w / Math.max(0.15, rm);
    return `M${at(r0, a0)}Q${at(rm, am - 2 * da)} ${at(r1, a1)}Q${at(rm, am + 2 * da)} ${at(r0, a0)}Z`;
  };
  for (let i = 0; i < o.count; i++) {
    // 10 tirages fixes par mèche : un réglage ne décale pas les suivantes.
    const u = [rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd()] as const;
    const a = u[0] < o.clump ? (centres[Math.floor(u[1] * centres.length)] as number) + (u[2] - 0.5) * 0.24 : u[1] * TAU;
    const r0 = from + span * 0.4 * u[3] ** 1.5;
    const r1 = Math.min(o.to, from + span * (0.5 + 0.5 * u[4]));
    if (r1 <= r0 + 0.03) continue;
    const a1 = a + o.curl * 0.3 + (u[5] - 0.5) * 0.05;
    const w = o.width * (0.5 + u[6]);
    if (subPixel(f, w * f.rx * 1.6, 0.45)) continue;
    const isLight = u[7] < o.light;
    const local = o.color ?? (ch ? chromaAt(ch, (r0 + r1) / 2, a) : pal.mid);
    const col = o.color && isLight ? o.color : shade(local, isLight, o.delta * (0.6 + 0.4 * u[8]));
    out.add(col, o.opacity * (0.65 + 0.35 * u[2]), lens(r0, a, r1, a1, w));
    if (u[9] < o.volute) out.add(col, o.opacity, volute(f, r1, a1, (r1 - r0) * 0.3, w * 1.25, u[2] < 0.5 ? -1 : 1, o.to));
    if (o.branch > 0 && u[8] < o.branch) {
      // Deux barbes alternées : une mèche ramifiée se lit comme une fougère de givre (réf. 09).
      const first = u[2] < 0.5 ? -1 : 1;
      for (const [t, side, len, k] of [[0.36, first, 0.34, 0.75], [0.62, -first, 0.27, 0.6]] as const) {
        const rb = r0 + (r1 - r0) * t, ab = a + (a1 - a) * t - o.curl * 0.14 * 2 * t * (1 - t);
        out.add(col, o.opacity * 0.85, lens(rb, ab, Math.min(o.to, rb + (r1 - r0) * len), ab + (side * 0.16) / Math.max(0.3, rb), w * k));
      }
    }
  }
  return out.emit();
}

const ZONES: Record<IrisGrainSpec['zone'], { a: [number, number]; r: [number, number] }> = {
  all: { a: [0, 360], r: [0, 0.95] },
  upper: { a: [195, 345], r: [0.2, 0.95] },
  lower: { a: [15, 165], r: [0.2, 0.95] },
  rim: { a: [0, 360], r: [0.72, 0.96] },
  core: { a: [0, 360], r: [0, 0.48] },
};

/** Centres des grains (repère polaire) : SOURCE UNIQUE du rendu et de la vérification. */
export function grainPoints(o: IrisGrainSpec, rhoP: number, seed: number): { rho: number; a: number; size: number; u: number; v: number }[] {
  const rnd = mulberry32((seed ^ GRAIN_SALT ^ Math.imul(o.count, 2654435761)) >>> 0);
  const z = ZONES[o.zone];
  const lo = Math.max(z.r[0], rhoP + 0.04);
  const hi = Math.max(lo + 0.02, z.r[1]);
  const uniform = (): { rho: number; a: number } => ({ rho: Math.sqrt(lo * lo + rnd() * (hi * hi - lo * lo)), a: (z.a[0] + rnd() * (z.a[1] - z.a[0])) * DEG });
  const hubs = Array.from({ length: Math.max(2, Math.round(o.count / 22)) }, uniform);
  return Array.from({ length: o.count }, () => {
    const pick = rnd(), h = rnd(), jr = rnd() - 0.5, ja = rnd() - 0.5, s = rnd();
    const free = uniform();
    const hub = hubs[Math.floor(h * hubs.length)] as { rho: number; a: number };
    const p = pick < o.cluster ? { rho: Math.min(hi, Math.max(lo, hub.rho + jr * 0.18)), a: hub.a + (ja * 0.3) / Math.max(0.3, hub.rho) } : free;
    const size = o.size * (1 - o.spread + o.spread * (0.25 + 2.75 * s ** 3));
    // Le grain reste dans le disque : un gros grain est ramené vers l'intérieur au lieu d'être rogné au limbe.
    return { ...p, rho: Math.min(p.rho, Math.max(lo, 1.02 - size)), size, u: rnd(), v: rnd() };
  });
}

/** Teinte d'un grain : couleur imposée, sinon celle du fond local éclaircie / assombrie. SOURCE UNIQUE (face et têtes en rotation). */
export function grainColor(o: IrisGrainSpec, g: { rho: number; a: number; u: number; v: number }, ch: IrisChromaSpec | null, pal: IrisPalette): string {
  const light = o.tone === 'light' || (o.tone === 'mix' && g.u < 0.5);
  return o.color ?? shade(ch ? chromaAt(ch, g.rho, g.a) : pal.mid, light, o.delta * (0.6 + 0.4 * g.v));
}

export function grain(f: IrisFrame, pal: IrisPalette, ch: IrisChromaSpec | null, o: IrisGrainSpec, rhoP: number, seed: number): string {
  const out = bucket();
  const halo = bucket();
  for (const g of grainPoints(o, rhoP, seed)) {
    const r = g.size * f.rx;
    if (subPixel(f, r * 2, 0.45)) continue;
    const p = f.at(g.rho, g.a);
    const col = grainColor(o, g, ch, pal);
    const blob = (k: number): string => {
      if (o.ragged <= 0) return `M${num(p.x - r * k)},${num(p.y)}a${num(r * k)},${num(r * k)} 0 1 0 ${num(2 * r * k)},0a${num(r * k)},${num(r * k)} 0 1 0 ${num(-2 * r * k)},0Z`;
      const n = 11;
      const pts = Array.from({ length: n }, (_, i) => {
        const h = Math.sin((i + 1) * 12.9898 + g.u * 78.233 + g.v * 37.719) * 43758.5453;
        const m = k * r * (1 + o.ragged * (h - Math.floor(h) - 0.5) * 1.1);
        return { x: p.x + Math.cos((i / n) * TAU) * m, y: p.y + Math.sin((i / n) * TAU) * m * (f.ry / f.rx) };
      });
      const mid = (i: number): { x: number; y: number } => ({ x: (pts[i % n]!.x + pts[(i + 1) % n]!.x) / 2, y: (pts[i % n]!.y + pts[(i + 1) % n]!.y) / 2 });
      return `M${num(mid(n - 1).x)},${num(mid(n - 1).y)}${pts.map((q, i) => `Q${num(q.x)},${num(q.y)} ${num(mid(i).x)},${num(mid(i).y)}`).join('')}Z`;
    };
    if (o.soft > 0) {
      halo.add(col, o.opacity * 0.35 * o.soft, blob(1 + 0.9 * o.soft));
      out.add(col, o.opacity * (1 - 0.35 * o.soft), blob(1 - 0.2 * o.soft));
    } else out.add(col, o.opacity * (0.7 + 0.3 * g.v), blob(1));
  }
  return (o.soft > 0 ? halo.emit() : '') + out.emit();
}
