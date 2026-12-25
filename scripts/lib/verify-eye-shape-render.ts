import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src';
import { cubicAt, inkMixOf, openingGeometry, openingPolygon, type Vec } from '../../src/geometry/eye';
import { resolveEye } from '../../src/render/eye/eye';
import { EyeSpec } from '../../src/schema';
import type { EyeImageCheck } from './verify-eye-render';

/**
 * Passe 51 — vérification sur les PIXELS rendus (complète `verify/eye-shape51.ts`, qui lit la géométrie) : l'iris reste DANS l'ouverture (géométrie),
 * il reste visible (anatomie), le bord supérieur est un trait d'encre lisible sur la peau (style).
 */
const W = 640, H = 560, SKIN = 0xf4ede6;
export interface Raster { readonly px: Buffer; readonly w: number; readonly h: number }
export function rasterEye(input: Record<string, unknown>): Raster {
  const r = compileScene({ width: W, height: H, background: `#${SKIN.toString(16)}`, objects: [{ ...input, transform: { x: W / 2, y: H / 2 } }] } as never) as { ok: boolean; svg: string };
  if (!r.ok) throw new Error('scène invalide');
  const img = new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render();
  return { px: img.pixels, w: img.width, h: img.height };
}
const inside = (p: Vec, poly: readonly Vec[]): boolean => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i] as Vec; const b = poly[j] as Vec; if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; };
const lum = (px: Buffer, i: number): number => (0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!) / 255;

export function verifyShapeRender(input: Record<string, unknown>): EyeImageCheck[] {
  const eye = resolveEye(EyeSpec.parse(input)); const g = openingGeometry(eye.shape, eye.canthi);
  const paint = (c: string): Raster => rasterEye({ ...input, iris: { ...(input.iris as object), layers: [{ color: c, mask: 'ring', inner: 0, outer: 1, feather: 0, opacity: 1 }], detail: undefined, glow: null } });
  const a = paint('#ff00ff'), b = paint('#00ff00');
  const th = eye.lids.thickness * eye.shape.height; const poly = openingPolygon(g, 64);
  const grown = poly.map((p) => { const cx = g.bbox.x + g.bbox.w / 2, cy = g.bbox.y + g.bbox.h / 2; const d = Math.hypot(p.x - cx, p.y - cy) || 1; return { x: p.x + ((p.x - cx) / d) * th, y: p.y + ((p.y - cy) / d) * th }; });
  let inArea = 0, seen = 0, leak = 0;
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = (y * a.w + x) * 4; const p = { x: x - W / 2, y: y - H / 2 };
    const changed = Math.abs(a.px[i]! - b.px[i]!) + Math.abs(a.px[i + 1]! - b.px[i + 1]!) > 120;
    if (inside(p, poly)) inArea++;
    if (changed) { seen++; if (!inside(p, grown)) leak++; }
  }
  const base = rasterEye(input); let dark = 0, n = 0;
  for (let i = 2; i <= 22; i++) {   // contraste du trait supérieur : le pixel le plus sombre en travers du bord, contre la peau
    const q = cubicAt(g.pi, g.u1, g.u2, g.po, i / 24); let min = 1;
    for (let k = -Math.ceil(th); k <= Math.ceil(th); k++) { const x = Math.round(q.x + W / 2), y = Math.round(q.y + H / 2 + k); if (x >= 0 && y >= 0 && x < base.w && y < base.h) min = Math.min(min, lum(base.px, (y * base.w + x) * 4)); }
    dark += min; n++;
  }
  const contrast = lum(Buffer.from([SKIN >> 16, (SKIN >> 8) & 255, SKIN & 255, 255]), 0) - dark / n;
  // RACCORDS : sur une enveloppe encrée, chaque point des deux bords (hors pointes des canthi) porte de l'encre — aucun jour entre la sclère et la paupière.
  let closed = 0, probes = 0;
  if (inkMixOf(eye.shape)) for (const [c1, c2] of [[g.u1, g.u2], [g.l2, g.l1]] as const) for (let i = 2; i <= 38; i++) {
    const q = cubicAt(g.pi, c1, c2, g.po, i / 40); let hit = false;
    for (let dx = -3; dx <= 3 && !hit; dx++) for (let dy = -3; dy <= 3 && !hit; dy++) { const x = Math.round(q.x + W / 2) + dx, y = Math.round(q.y + H / 2) + dy; if (x >= 0 && y >= 0 && x < base.w && y < base.h && lum(base.px, (y * base.w + x) * 4) < 0.45) hit = true; }
    probes++; if (hit) closed++;
  }
  const out = (layer: EyeImageCheck['layer'], id: string, value: number, limit: number, ok: boolean, message: string): EyeImageCheck => ({ layer, id, value: +value.toFixed(4), limit, ok, message });
  return [
    out('geometry', 'render-iris-within-opening', leak / Math.max(1, seen), 0.01, leak / Math.max(1, seen) <= 0.01, 'l’iris déborde des paupières'),
    out('anatomy', 'render-iris-visible', seen / Math.max(1, inArea), 0.2, seen / Math.max(1, inArea) >= 0.2, 'l’iris est à peine visible dans l’ouverture'),
    out('style', 'render-upper-lid-contrast', contrast, 0.45, contrast >= 0.45, 'le trait supérieur ne se détache pas de la peau'),
    ...(probes ? [out('style', 'render-lids-continuous', closed / probes, 0.95, closed / probes >= 0.95, 'le contour de l’œil est interrompu')] : []),
  ];
}
