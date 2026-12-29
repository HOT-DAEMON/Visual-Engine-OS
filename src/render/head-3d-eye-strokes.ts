import { emblem } from './eye/iris-emblem';
import { filaments, chromaPalette } from './eye/iris-paint';
import { irisFrame, irisPalette } from './eye/iris-strands';
import { irisPupilRho } from '../geometry/eye/pupil-follow';
import type { EyeSpec } from '../schema';
import type { HostEyeLook } from '../head-turntable';

/**
 * Passe 54 — MÈCHES (`detail.filaments`) et EMBLÈME (`detail.emblem`) des têtes en rotation. Les deux atomes restaient propres à la face : on appelle ICI les mêmes fonctions de rendu sur un
 * repère d'iris de rayon 1000, puis on échantillonne leurs chemins SVG en polygones du repère unitaire pour le peintre par pixel. Aucune géométrie recopiée.
 */
const R = 1000, STEPS = 6;
type Poly = NonNullable<HostEyeLook['strokes']>[number];
type P = { x: number; y: number };

/** Sous-chemins fermés d'un `d` SVG (commandes M, L, Q, C, Z absolues, celles qu'écrivent les deux atomes). */
export function pathPolys(d: string): P[][] {
  const out: P[][] = [];
  let cur: P[] = [], at: P = { x: 0, y: 0 };
  for (const [, cmd, body] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (body!.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number);
    if (cmd === 'Z') { if (cur.length > 2) out.push(cur); cur = []; continue; }
    const size = cmd === 'Q' ? 4 : cmd === 'C' ? 6 : 2;
    for (let i = 0; i + size <= n.length; i += size) {
      const end = { x: n[i + size - 2]!, y: n[i + size - 1]! };
      if (cmd === 'M' && i === 0) cur = [end];
      else if (cmd === 'M' || cmd === 'L') cur.push(end);
      else for (let s = 1; s <= STEPS; s++) {
        const t = s / STEPS, u = 1 - t;
        const mix = (a: number, c1: number, c2: number, b: number): number => (cmd === 'Q' ? u * u * a + 2 * u * t * c1 + t * t * b : u * u * u * a + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * b);
        cur.push({ x: mix(at.x, n[i]!, n[i + 2]!, end.x), y: mix(at.y, n[i + 1]!, n[i + 3]!, end.y) });
      }
      at = end;
    }
  }
  if (cur.length > 2) out.push(cur);
  return out;
}

const attr = (tag: string, name: string): string | null => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? null;

/** `<path>` et `<ellipse>` pleins d'un fragment SVG → polygones en rayons d'iris. */
function polysOf(svg: string): Poly[] {
  const out: Poly[] = [];
  for (const [tag, kind] of svg.matchAll(/<(path|ellipse)\s[^>]*>/g)) {
    const fill = attr(tag, 'fill'); if (!fill || fill === 'none') continue;
    const opacity = Number(attr(tag, 'fill-opacity') ?? 1);
    const shapes = kind === 'path' ? pathPolys(attr(tag, 'd') ?? '') : [Array.from({ length: 24 }, (_, i) => ({ x: Number(attr(tag, 'cx')) + Math.cos((i * Math.PI) / 12) * Number(attr(tag, 'rx')), y: Number(attr(tag, 'cy')) + Math.sin((i * Math.PI) / 12) * Number(attr(tag, 'ry')) }))];
    for (const s of shapes) {
      const pts = s.map((p) => ({ x: p.x / R, y: p.y / R }));
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      out.push({ pts, color: fill, opacity, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
    }
  }
  return out;
}

export function hostStrokes(eye: EyeSpec): Poly[] {
  const d = eye.iris.detail; if (!d?.filaments?.length && !d?.emblem) return [];
  const chroma = eye.iris.chroma, pal = chroma ? chromaPalette(chroma) : irisPalette(eye.iris.material.base);
  const f = irisFrame({ x: 0, y: 0 }, R, R, null), rhoP = irisPupilRho(eye.pupil.shape, eye.pupil.size);
  const svg = [...(d.filaments ?? []).map((o, k) => filaments(f, pal, chroma, o, rhoP, eye.seed + k * 7919)), d.emblem ? emblem(f, pal, d.emblem, rhoP, eye.seed) : ''].join('');
  return polysOf(svg);
}
