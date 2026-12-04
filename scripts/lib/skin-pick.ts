/** Itération 19 : sélection des pixels de PEAU du corps d'une `BackFigure` (enveloppes `kind: 'skin'`) à partir du G-buffer des mêmes pixels que l'image. Rend `bodyPick` pour `skinTintMeasureMasked`. */
import { gbufferOf } from '../../src/body/volume/pixel';
import type { PixelPick } from '../../src/verify/skin-tint';
import { T, type BackFigure } from './figure-back';
/** `viewBox` : x0 y0 largeur hauteur (unités de scène) de l'image `px` pixels de large ; `skinAnchor` doit refléter le rendu (la clé du G-buffer l'ignore). `ids` : propriétaires acceptés (défaut : toute enveloppe de peau). */
export function skinPick(f: BackFigure, viewBox: string, widthPx: number, ids?: readonly string[]): PixelPick {
  const [vx0, vy0, vw] = viewBox.split(' ').map(Number) as [number, number, number, number], k = widthPx / vw;
  const g = gbufferOf(f.set, { skin: f.skin, heightPx: 1400, camera: f.camera, uid: 'fb' } as never), okId = new Set(g.ids.map((n, i) => (ids ? ids.includes(n) : f.set.byId.get(n)?.kind === 'skin') ? i : -1));
  return (x, y) => {
    const sx = vx0 + x / k, sy = vy0 + y / k, vx = (sx - T.x) / T.scale, vy = (sy - T.y) / T.scale, px = Math.floor((vx - g.x0) * g.ppu), py = Math.floor((vy - g.y0) * g.ppu);
    if (px < 0 || py < 0 || px >= g.W || py >= g.Hh) return false;
    const id = g.id[py * g.W + px]!; return id >= 0 && okId.has(id);
  };
}
