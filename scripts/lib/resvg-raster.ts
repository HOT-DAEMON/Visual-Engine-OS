import { Resvg } from '@resvg/resvg-js';
import type { Rasterize } from '../../src/verify/eye-pixels';

/** Rasteriseur resvg injecté dans `verifyEyePixels` (scripts et tests). */
export const resvgRaster: Rasterize = (svg, width) => { const r = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render(); return { width: r.width, height: r.height, pixels: r.pixels }; };
