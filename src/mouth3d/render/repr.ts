import { mulberry32 } from '../../core/prng';
import { clamp, lerp, mix3, type V3 } from '../math';
import type { Mouth3D } from '../schema';
import { vis } from '../vis';
import { hex, mix, type RGB } from './color';
import type { Pal } from './materials';
import type { Camera, GB } from './raster';

/** Arêtes anatomiques de la bouche (repère bouche) : bords de contact et jonctions peau–vermillon, de gauche à droite. */
export interface LipLines { readonly contact: { upper: V3[]; lower: V3[] }; readonly border: { upper: V3[]; lower: V3[] } }
export interface Ink { readonly alpha: Float32Array; readonly color: RGB }
interface Stroke { readonly pts: readonly V3[]; readonly k: number }

const part = (line: readonly V3[], a: number, b: number): V3[] => line.slice(Math.floor(a * (line.length - 1)), Math.ceil(b * (line.length - 1)) + 1);

/** Traits de chaque mode graphique (mêmes intentions que le moteur 2D). Fente ouverte : la « fermeture » devient les deux bords de contact. */
export function strokesFor(q: Mouth3D, L: LipLines): Stroke[] {
  const R = q.repr, rnd = mulberry32(R.seed);
  const open = L.contact.upper.some((p, i) => Math.abs(L.contact.lower[i]!.y - p.y) > 0.8);
  const closure = open ? [L.contact.upper, L.contact.lower] : [L.contact.upper.map((p, i) => mix3(p, L.contact.lower[i]!, 0.5))];
  const close = (k: number): Stroke[] => closure.map((pts) => ({ pts, k }));
  const pieces = (lines: readonly V3[][], cover: number, k: number): Stroke[] => lines.flatMap((line) => {
    const out: Stroke[] = [];
    for (let t = 0; t < 1;) { const len = 0.12 + 0.3 * rnd(); if (rnd() < cover) out.push({ pts: part(line, t, Math.min(1, t + len)), k }); t += len + 0.06 * rnd(); }
    return out;
  });
  const corners = (k: number, reach: number): Stroke[] => [0, L.contact.upper.length - 1].map((i) => {
    const c = L.contact.upper[i]!, sg = i === 0 ? -1 : 1;
    return { pts: [{ x: c.x - sg * reach, y: c.y - 0.2, z: c.z + 1.5 }, { x: c.x, y: c.y, z: c.z + 1 }, { x: c.x + sg * 1.6, y: c.y + 0.7, z: c.z }], k };
  });
  switch (R.mode) {
    case 'volumetric': return [];
    case 'minimal': return close(1.1);
    case 'minimalAsym': {
      // Trait long = fermeture ; trait court décentré sous elle, à 55 % de la lèvre inférieure.
      const n = L.contact.lower.length, a = Math.round(n * (0.36 + 0.14 * rnd())), b = a + Math.round(n * 0.26);
      return [...close(1.1), { pts: L.contact.lower.slice(a, b).map((p, i) => mix3(p, L.border.lower[a + i]!, 0.55)).map((p) => ({ ...p, z: p.z + 4 })), k: 0.85 }];
    }
    case 'closureLine': return [...close(0.9), ...corners(0.8, 1.2)];
    case 'partial': return [...pieces([L.border.upper, L.border.lower], R.coverage, 0.9), ...pieces(closure, Math.min(1, R.coverage + 0.2), 0.9)];
    case 'full': return [{ pts: L.border.upper, k: 1 }, { pts: L.border.lower, k: 1 }, ...close(0.9)];
    case 'illustrative': return [{ pts: L.border.upper, k: 1.25 }, { pts: part(L.border.lower, 0.22, 0.78), k: 0.8 }, ...close(1.35), ...corners(1.6 + 1.2 * R.accent, 3)];
    case 'hybrid': return [...pieces([L.border.upper], R.coverage * 0.8, 0.45), ...pieces([L.border.lower], R.coverage * 0.6, 0.45)];
  }
}

/** Encrage à l'écran : traits EFFILÉS (la pression du pinceau retombe aux extrémités), cachés quand la surface qui les porte passe derrière. */
export function inkStrokes(q: Mouth3D, pal: Pal, L: LipLines, cam: Camera, gb: GB, pxPerMm: number, ss: number): Ink {
  const alpha = new Float32Array(gb.w * gb.h), R = q.repr, V = vis(q, 'closure');
  const color = R.lineColor ? hex(R.lineColor) : mix([26, 7, 9], pal.lip.lower, 0.3);
  const base = Math.max(1.25 * ss, (0.4 + 1.05 * R.lineWeight) * pxPerMm);
  for (const s of strokesFor(q, L)) {
    const P = s.pts.map(cam.project), n = P.length;
    for (let i = 1; i < n; i++) {
      const a = P[i - 1]!, b = P[i]!, dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1e-9, r = base * s.k;
      for (let y = Math.max(0, Math.floor(Math.min(a.y, b.y) - r)); y <= Math.min(gb.h - 1, Math.ceil(Math.max(a.y, b.y) + r)); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(a.x, b.x) - r)); x <= Math.min(gb.w - 1, Math.ceil(Math.max(a.x, b.x) + r)); x++) {
          const t = clamp(((x + 0.5 - a.x) * dx + (y + 0.5 - a.y) * dy) / l2, 0, 1), d = Math.hypot(x + 0.5 - a.x - t * dx, y + 0.5 - a.y - t * dy);
          const along = (i - 1 + t) / (n - 1), w = (r / 2) * (0.28 + 0.72 * Math.sin(Math.PI * clamp(along, 0.04, 0.96)) ** 0.55);
          const cover = clamp(w - d + 0.5, 0, 1) * V.ink;
          const k = y * gb.w + x;
          if (cover <= alpha[k]! || lerp(a.z, b.z, t) < gb.depth[k]! - 2.6) continue;
          alpha[k] = cover;
        }
      }
    }
  }
  return { alpha, color };
}
