import type { BackFigureProbe } from './body-11-head';
import type { VCheck } from './volume';

/**
 * Itération 21 : FRAGMENTS ISOLÉS de peau à la jonction épaule / cou de dos. Un os (clavicule) qui dépasse de la coque du tronc se lit, de dos, comme un petit éclat clair entouré par le contour du corps (≈ 12 px à 3 px/unité, hôte 7, `child`). La mesure
 * étiquette (8-connexité) les pixels de premier plan NON sombres (luminance ≥ 170 : le contour et ses pixels de lissage sont plus sombres) dans la bande de 6 à 80 unités sous la coupe de la tête et renvoie les composantes de moins de `SPECK_AREA_MAX` pixels qui ne touchent pas le bord de la bande
 * (ni le corps principal, ni un morceau coupé par la bande). Seuil posé sur 13 archétypes × hôtes 3, 7, 11 (scripts/body-21/speck-count.ts).
 */
export const SPECK_AREA_MIN = 6, SPECK_AREA_MAX = 80, SPECK_LUMA_MIN = 170, SPECK_BAND_U = 80;
export interface SpeckMeasure { readonly count: number; readonly areas: readonly number[]; /** Centres (px de l'image). */ readonly at: ReadonlyArray<readonly [number, number]> }
export function shoulderSpecks(p: BackFigureProbe): SpeckMeasure {
  const { w, h, rgba: d } = p.img, ppu = p.pxPerUnit, rc = Math.round((p.clipY - p.originY) * ppu), y0 = rc + Math.round(6 * ppu), y1 = Math.min(h - 1, rc + Math.round(SPECK_BAND_U * ppu));
  const fg = (x: number, y: number): boolean => { const i = 4 * (y * w + x); return Math.abs(d[i]! - p.bg[0]) + Math.abs(d[i + 1]! - p.bg[1]) + Math.abs(d[i + 2]! - p.bg[2]) > 30; };
  const light = (x: number, y: number): boolean => { const i = 4 * (y * w + x); return fg(x, y) && (d[i]! + d[i + 1]! + d[i + 2]!) / 3 >= SPECK_LUMA_MIN; };
  const seen = new Uint8Array(w * h), areas: number[] = [], at: Array<[number, number]> = [];
  for (let y = y0; y <= y1; y++) for (let x = 0; x < w; x++) {
    if (seen[y * w + x] || !light(x, y)) continue;
    const st = [[x, y]] as Array<[number, number]>; seen[y * w + x] = 1; let n = 0, edge = false, sx = 0, sy = 0;
    while (st.length) {
      const [cx, cy] = st.pop()!; n++; sx += cx; sy += cy; if (cy === y0 || cy === y1 || cx === 0 || cx === w - 1) edge = true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < y0 || nx >= w || ny > y1 || seen[ny * w + nx] || !light(nx, ny)) continue; seen[ny * w + nx] = 1; st.push([nx, ny]); }
    }
    if (!edge && n >= SPECK_AREA_MIN && n <= SPECK_AREA_MAX) { areas.push(n); at.push([Math.round(sx / n), Math.round(sy / n)]); }
  }
  return { count: areas.length, areas, at };
}
export function speckChecks(p: BackFigureProbe): VCheck[] {
  const m = shoulderSpecks(p);
  return [{ id: 'body.sty.no-shoulder-speck', layer: 'style', ok: m.count === 0, detail: `${m.count} fragment(s) isolé(s) de peau claire (≤ ${SPECK_AREA_MAX} px) à la jonction épaule / cou de dos${m.count ? ` : aires ${m.areas.join(', ')} px` : ''}` }];
}
