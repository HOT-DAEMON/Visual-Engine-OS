import { encodePngRgba } from '../../core/png';
import { parseHex } from '../../core/color';
import { el, urlRef } from '../../core/svg';
import { earGeometry, outlinePath, type FaceLandmarks, type NoseGeometry, type Outline } from '../../face';
import { lightVector, type LightVector } from '../../lighting/light';
import { headGrid, headRelief } from '../../relief/head';
import { REGION } from '../../relief/field';
import { lin } from '../../relief/oklab';
import type { FaceParams, SkinComplexion } from '../../schema';
import { faceChart, zoneWeight } from './chart';
import { createSampler, type SamplerOptions, type SkinSampler } from './compose';
import { norm, shade, surfaceLights, type Vec3 } from './shade';

/**
 * RENDU sur le visage SVG : le champ est évalué par pixel sur le relief de la tête, puis appliqué PAR-DESSUS l'ombrage existant sous forme de
 * calques de fusion (rapport d'albédo : `multiply` pour assombrir, `color-dodge` pour éclaircir ; `screen` pour les reflets ; `normal` pour la matière).
 * Un rapport d'albédo multiplié à une surface déjà éclairée préserve l'éclairage : la lumière ne réécrit pas la pigmentation.
 */
export interface SkinImages { readonly w: number; readonly h: number; readonly x0: number; readonly y0: number; readonly ppu: number; readonly mul: Uint8ClampedArray; readonly dodge: Uint8ClampedArray; readonly screen: Uint8ClampedArray; readonly coat: Uint8ClampedArray; readonly used: { mul: boolean; dodge: boolean; screen: boolean; coat: boolean }; readonly sampler: SkinSampler; readonly mask: Uint8Array }
export interface RasterInput { readonly p: FaceParams; readonly lm: FaceLandmarks; readonly nose: NoseGeometry; readonly complexion: SkinComplexion; readonly skin: string; readonly L: LightVector; readonly disable?: SamplerOptions['disable']; readonly transient?: boolean }

export function rasterizeComplexion(o: RasterInput): SkinImages {
  const { p, lm, complexion: cx, L } = o, ppu = cx.translation.resolution, mmPerPx = 150 / lm.W / ppu;
  const g = headGrid(lm, ppu), field = headRelief(p, lm, o.nose, { grid: g, zc: 0 }), chart = faceChart(lm, p.headPose.yawDeg);
  const base = parseHex(o.skin).map(lin) as [number, number, number];
  const sampler = createSampler(cx, base, { mmPerPx, renderMode: p.renderMode, ...(o.disable ? { disable: o.disable } : {}), ...(o.transient === undefined ? {} : { transient: o.transient }) });
  const N = g.w * g.h, mask = new Uint8Array(N), height = new Float32Array(N), ao = new Float32Array(N);
  const { w, h } = g;
  // Masque : les pixels du relief, dilatés de 2 px pour que le bord détouré soit entièrement couvert.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (field.region[k] !== REGION.none) { mask[k] = 1; continue; }
    for (const d of [-2, 2, -2 * w, 2 * w]) if (field.region[k + d]) { mask[k] = 1; break; }
  }
  const at = (k: number): { theta: number; v: number } => chart.toSkin(g.x0 + ((k % w) + 0.5) / ppu, g.y0 + (Math.floor(k / w) + 0.5) / ppu);
  if (!sampler.flat) for (let k = 0; k < N; k++) if (mask[k]) { const r = sampler.height(at(k)); height[k] = r.h; ao[k] = r.ao; }
  const mul = new Uint8ClampedArray(N * 4), dodge = new Uint8ClampedArray(N * 4), screen = new Uint8ClampedArray(N * 4), coat = new Uint8ClampedArray(N * 4);
  const used = { mul: false, dodge: false, screen: false, coat: false };
  const lights = surfaceLights(cx.surface.lights.map((l) => ({ kind: l.kind, v: lightVector(l) })), sampler.comp0, cx.vascular.translucency);
  for (let k = 0; k < N; k++) {
    if (!mask[k]) continue;
    const pt = at(k), s = sampler.sample(pt), n: Vec3 = [field.nx[k]!, field.ny[k]!, field.nz[k]!];
    const x = k % w, y = (k - x) / w;
    const gx = x > 0 && x < w - 1 && mask[k - 1] && mask[k + 1] ? (height[k + 1]! - height[k - 1]!) / (2 * mmPerPx) : 0;
    const gy = y > 0 && y < h - 1 && mask[k - w] && mask[k + w] ? (height[k + w]! - height[k - w]!) / (2 * mmPerPx) : 0;
    const thin = field.region[k] === REGION.ear ? 1 : 0.8 * zoneWeight(pt, 'ala');
    const nb = gx === 0 && gy === 0 ? n : norm(n[0] - gx * n[2], n[1] - gy * n[2], n[2]);
    const out = shade({ sample: s, base, n, nb, ao: ao[k]!, L, lights, thin, exposure: cx.surface.exposure });
    const j = k * 4;
    for (let c = 0; c < 3; c++) {
      const ratio = out.ratio[c]!;
      mul[j + c] = Math.min(1, ratio) * 255; dodge[j + c] = (1 - 1 / Math.max(1, ratio)) * 255; screen[j + c] = out.add[c]! * 255; coat[j + c] = s.coat[c]!;
      if (mul[j + c]! < 254) used.mul = true;
      if (dodge[j + c]! > 1) used.dodge = true;
      if (screen[j + c]! > 1) used.screen = true;
    }
    mul[j + 3] = dodge[j + 3] = screen[j + 3] = 255; coat[j + 3] = s.coat[3] * 255;
    if (coat[j + 3]! > 1) used.coat = true;
  }
  return { w, h, x0: g.x0, y0: g.y0, ppu, mul, dodge, screen, coat, used, sampler, mask };
}

export interface ComplexionLayers { readonly defs: string[]; readonly face: string; readonly lips: string; readonly neck: string }
const BLEND = { mul: 'multiply', dodge: 'color-dodge', screen: 'screen', coat: 'normal' } as const;
interface Box { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }

/** Recadrage d'un calque (repère de l'hôte) → `<image>` PNG (chaîne du moteur, même convention que `relief/overlay.ts`). */
function imageOf(im: SkinImages, key: keyof typeof BLEND, b: Box): string {
  const cl = (v: number, m: number): number => Math.min(m, Math.max(0, v));
  const i0 = cl(Math.floor((b.x0 - im.x0) * im.ppu), im.w - 1), j0 = cl(Math.floor((b.y0 - im.y0) * im.ppu), im.h - 1);
  const w = Math.max(1, cl(Math.ceil((b.x1 - im.x0) * im.ppu), im.w) - i0), h = Math.max(1, cl(Math.ceil((b.y1 - im.y0) * im.ppu), im.h) - j0);
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) rgba.set(im[key].subarray(((j0 + y) * im.w + i0) * 4, ((j0 + y) * im.w + i0 + w) * 4), y * w * 4);
  return `<image x="${(im.x0 + i0 / im.ppu).toFixed(3)}" y="${(im.y0 + j0 / im.ppu).toFixed(3)}" width="${(w / im.ppu).toFixed(3)}" height="${(h / im.ppu).toFixed(3)}" preserveAspectRatio="none" href="data:image/png;base64,${encodePngRgba(w, h, rgba).toString('base64')}"/>`;
}

export function complexionLayers(id: string, o: RasterInput, silhouette: Outline, neckD: string): ComplexionLayers {
  const im = rasterizeComplexion(o), { lm, p } = o, defs: string[] = [];
  const keys = (['mul', 'dodge', 'coat', 'screen'] as const).filter((k) => im.used[k]), mono = im.sampler.style.mono;
  // Le mode de fusion porte sur le groupe détouré LUI-MÊME : un groupe détouré est isolé, un mode posé à l'intérieur ne verrait pas la peau.
  const paint = (name: string, shapes: string[], b: Box): string => {
    const cid = `${id}-cx-clip-${name}`;
    defs.push(el('clipPath', { id: cid }, shapes));
    const group = (blend: string, body: string): string => `<g clip-path="${urlRef(cid)}" style="mix-blend-mode:${blend}">${body}</g>`;
    return keys.map((k) => group(BLEND[k], imageOf(im, k, b))).join('');
  };
  // Valeurs seules : la désaturation de la peau.
  const greyed = (cid: string, b: Box): string => (mono ? `<g clip-path="${urlRef(cid)}" style="mix-blend-mode:saturation">${el('rect', { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0, fill: '#808080' })}</g>` : '');
  const ears = earGeometry(p, lm).map((e) => el('path', { d: `M${e.poly.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}Z` }));
  const lipY = (lm.lips.topY + lm.lips.bottomY) / 2, lipH = (lm.lips.bottomY - lm.lips.topY) * 0.52;
  const all = im.w / im.ppu;
  const faceBox = { x0: im.x0, y0: im.y0, x1: im.x0 + all, y1: lm.outline.bottomY + 2 }, neckBox = { x0: im.x0, y0: lm.neck.topY, x1: im.x0 + all, y1: im.y0 + im.h / im.ppu };
  const face = paint('face', [el('path', { d: outlinePath(silhouette) }), ...ears], faceBox);
  // Après la bouche (les lèvres la recouvrent) : le calque des lèvres, puis le gris « manga » de tout le visage, lèvres comprises.
  const lips = paint('lips', [el('ellipse', { cx: 0, cy: lipY, rx: lm.lips.half * 0.96, ry: lipH })], { x0: -lm.lips.half, y0: lipY - lipH, x1: lm.lips.half, y1: lipY + lipH }) + greyed(`${id}-cx-clip-face`, faceBox);
  const neck = neckD ? paint('neck', [el('path', { d: neckD })], neckBox) + greyed(`${id}-cx-clip-neck`, neckBox) : '';
  return { defs, face, lips, neck };
}
