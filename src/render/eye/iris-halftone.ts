import { lighten } from '../../core/color';
import { el } from '../../core/svg';
import type { z } from 'zod';
import type { IrisDetail as IrisDetailSchema } from '../../schema/eye-iris-pupil';
import { subPixel, type IrisFrame, type IrisPalette } from './iris-strands';
import { irisLod } from '../../geometry/eye';

type Hlf = NonNullable<z.infer<typeof IrisDetailSchema>['halftone']>;
const f2 = (n: number): string => (Math.round(n * 100) / 100).toString();

/** Rayon d'un point de trame (fraction de `pitch`) en `(u, v)` ∈ [−1, 1]² (repère de l'iris) : `size` du côté où `axisDeg` pointe, réduit de `falloff` du côté opposé. Source UNIQUE du rendu et de la vérification. */
export function halftoneRadius(o: Hlf, u: number, v: number): number {
  const a = (o.axisDeg * Math.PI) / 180; const w = 0.5 + 0.5 * Math.max(-1, Math.min(1, u * Math.cos(a) + v * Math.sin(a)));
  return o.size * Math.max(0, 1 - o.falloff * (1 - w));
}

/** Points de la trame : réseau carré (pas `pitch` × rayon, tourné de `angle`) retenu dans le disque de l'iris, avec leur rayon (unités locales) ; aucun point n'a un rayon nul. */
export function halftoneDots(f: IrisFrame, o: Hlf): { x: number; y: number; r: number }[] {
  const out: { x: number; y: number; r: number }[] = []; const step = o.pitch; const n = Math.ceil(1 / step) + 1; const t = (o.angle * Math.PI) / 180; const c = Math.cos(t), s = Math.sin(t);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const gx = i * step, gy = j * step; const u = gx * c - gy * s, v = gx * s + gy * c; if (u * u + v * v > 1.02) continue;
    const r = halftoneRadius(o, u, v) * step * f.rx; if (r < f.rx * 0.003) continue;
    out.push({ x: f.c.x + u * f.rx, y: f.c.y + v * f.ry, r });
  }
  return out;
}

/** Le point `(u, v)` (repère unitaire de l'iris, y vers le bas) tombe-t-il dans un point de la trame ? Même réseau et même rayon que `halftoneDots` : sert au peintre par pixel des têtes en rotation. */
export function halftoneCovers(o: Hlf, u: number, v: number): boolean {
  if (u * u + v * v > 1.02) return false;
  const t = (o.angle * Math.PI) / 180; const c = Math.cos(t), s = Math.sin(t); const gx = u * c + v * s, gy = -u * s + v * c;   // coordonnées dans le réseau (rotation inverse)
  const i = Math.round(gx / o.pitch), j = Math.round(gy / o.pitch); const px = i * o.pitch, py = j * o.pitch; const cu = px * c - py * s, cv = px * s + py * c;
  const r = halftoneRadius(o, cu, cv) * o.pitch; if (r < 0.003 || cu * cu + cv * cv > 1.02) return false;
  const dx = u - cu, dy = v - cv; return o.shape === 'diamond' ? Math.abs(dx) + Math.abs(dy) <= r * 1.3 : dx * dx + dy * dy <= r * r;
}

/** TRAME DE POINTS (passe 48, réf. 44 : écran de trame de manga sur l'iris) : un seul tracé de disques ou de losanges, dont la taille décroît le long de `axisDeg`. */
export function halftone(f: IrisFrame, pal: IrisPalette, o: Hlf): string {
  const minPx = irisLod(f.pxPerUnit === null ? null : 1).minAtomPx; const col = o.color ?? lighten(pal.light, 0.7); const k = f.ry / f.rx; let d = '';
  for (const p of halftoneDots(f, o)) {
    if (subPixel(f, p.r, minPx)) continue;
    d += o.shape === 'diamond' ? `M${f2(p.x)},${f2(p.y - p.r * k * 1.3)}L${f2(p.x + p.r * 1.3)},${f2(p.y)}L${f2(p.x)},${f2(p.y + p.r * k * 1.3)}L${f2(p.x - p.r * 1.3)},${f2(p.y)}Z` : `M${f2(p.x - p.r)},${f2(p.y)}a${f2(p.r)},${f2(p.r * k)} 0 1 0 ${f2(2 * p.r)},0a${f2(p.r)},${f2(p.r * k)} 0 1 0 ${f2(-2 * p.r)},0Z`;
  }
  return d ? el('path', { d, fill: col, 'fill-opacity': o.opacity }) : '';
}
