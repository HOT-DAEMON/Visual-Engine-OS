import { lighten } from '../core/color';
import { edgeFrames, eyeEdges, openingGeometry } from '../geometry/eye';
import { toHostFrame, type PlacedEye } from '../anatomy/relations';
import { fx, fy } from '../head-turntable/engines/units';
import { dominantColor } from '../materials';
import { lightVector, toLocal, type LightVector } from '../lighting/light';
import { LightSpec } from '../schema';
import { DEFAULT_SKIN } from './eye/default-skin';
import { irisCenter, irisRadii } from './eye/helpers';
import { renderMicrodetail } from './eye/micro-render';
import { renderSkinRelief } from './eye/skin-relief-render';
import { renderPeriocular } from './eye/periocular-render';
import { withAutoLod } from './eye/eye';
import { paintShapes } from './svg-paint';
import type { HostEye } from '../head-turntable';

/**
 * Passe 55 — périoculaire, microrelief, microdétail et LIGNE HUMIDE des têtes en rotation. Les fonctions de rendu de face sont appelées telles quelles (mêmes
 * paramètres, même niveau de détail, même lumière locale) et leur SVG est relu par `svg-paint.ts` : un paramètre visible de face agit aussi en rotation.
 * `k` = unités de l'hôte → pixels du visage de référence (voir `head-3d-eyes.ts`).
 */
export function hostEyePaint(pe: PlacedEye, k: number, worldLight?: LightVector): Pick<HostEye, 'paint' | 'wet'> {
  const { eye } = withAutoLod(pe.eye);
  const out: { paint?: HostEye['paint']; wet?: HostEye['wet'] } = {};
  const g = openingGeometry(eye.shape, eye.canthi);
  if (eye.lids.waterline > 0.01) {
    const s = (pe.world.scale / pe.host.scale) * k / 1000;
    out.wet = { color: lighten(eye.canthi.inner.color, 0.3), opacity: 0.55 * eye.lids.waterline, width: Math.max(0.0032, g.h * 0.014 * s) };
  }
  if (!eye.periocular && !eye.microdetail) return out;
  const L = toLocal(worldLight ?? lightVector(LightSpec.parse({})), eye.transform.rotationDeg);
  const skin = dominantColor((eye.skin ?? DEFAULT_SKIN).base), c = irisCenter(eye, g), { rx, ry } = irisRadii(eye), edges = eyeEdges(eye, g);
  const peri = renderPeriocular(eye, g, L, skin, eye.id, edges ? edgeFrames(g, edges) : undefined);
  const micro = renderMicrodetail(eye, g, c, L, rx, ry, eye.id);
  // Repère : local de l'œil → tête (U, |x|) est affine ; on l'inverse à partir de trois points.
  const at = (x: number, y: number): { x: number; y: number } => { const q = toHostFrame({ x, y }, pe); return { x: fx(q.x * k), y: fy(q.y * k) }; };
  const o = at(0, 0), ax = at(100, 0), ay = at(0, 100), sx = o.x < 0 ? -1 : 1;
  const a = (sx * (ax.x - o.x)) / 100, b = (sx * (ay.x - o.x)) / 100, c2 = (ax.y - o.y) / 100, d = (ay.y - o.y) / 100, det = a * d - b * c2;
  if (Math.abs(det) < 1e-12) return out;
  const ox = sx * o.x, oy = o.y;
  out.paint = {
    frame: [d / det, -b / det, (b * oy - d * ox) / det, -c2 / det, a / det, (c2 * ox - a * oy) / det],
    skin: paintShapes([...peri.under, ...renderSkinRelief(eye, g, L, skin).outside], peri.defs),
    under: paintShapes(micro.under, micro.defs),
    over: paintShapes(micro.over, micro.defs),
  };
  return out;
}
