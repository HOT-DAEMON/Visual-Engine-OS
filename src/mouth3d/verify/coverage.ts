import type { Mesh } from '../mesh';
import type { Camera } from '../render/raster';

/** Nombre de traversées d'un maillage par le rayon de chaque pixel. Un rayon qui traverse la fenêtre buccale un nombre PAIR de fois entre et ressort par la fente. */
export function crossings(m: Mesh, cam: Camera, w: number, h: number): Uint8Array {
  const S = m.P.map(cam.project), count = new Uint8Array(w * h);
  for (const [i0, i1, i2] of m.T) {
    const a = S[i0]!, b = S[i1]!, c = S[i2]!, den = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (!(Math.abs(den) > 1e-9)) continue;
    const x1 = Math.min(w - 1, Math.ceil(Math.max(a.x, b.x, c.x))), y1 = Math.min(h - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
    for (let y = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y))); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x))); x <= x1; x++) {
      const l0 = ((b.y - c.y) * (x + 0.5 - c.x) + (c.x - b.x) * (y + 0.5 - c.y)) / den, l1 = ((c.y - a.y) * (x + 0.5 - c.x) + (a.x - c.x) * (y + 0.5 - c.y)) / den;
      if (l0 >= 0 && l1 >= 0 && 1 - l0 - l1 > 0) count[y * w + x]!++;
    }
  }
  return count;
}
