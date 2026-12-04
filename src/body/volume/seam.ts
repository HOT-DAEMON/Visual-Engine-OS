import type { GBuffer } from './gbuffer';
import type { VolumeSet } from './types';

/**
 * Itération 19 : peau de la COUTURE tête / corps. Cause trouvée de l'« échec de teinte à 45° » (itération 18) : l'ancrage de l'itération 16 règle l'albédo pour qu'une surface de FACE (0, 0, 1) rende la couleur du visage,
 * mais la peau juste sous le menton est inclinée vers le bas (normale vue moyenne (0, +0,35, 0,94) de face, (−0,21, +0,18, 0,96) à 45°, ≈ (−0,05, −0,04, 1) à 90°, scripts/body-19/seam-normals.ts) et la lumière vient d'en haut : plus sombre
 * (hôte 3 à 45° : ΔL −3,3). Supprimer l'occlusion ou l'ombre portée ne change pas la couleur (162, 93, 78 → 163, 94, 78, shading-ablation.ts) : c'est la normale. Essayé et ABANDONNÉ : ancrer sur la normale moyenne de la couture
 * (la moyenne des normales n'est pas la médiane des couleurs : 45° bon, mais 90° dégradé à ΔE 2,7 / 3,5) et ancrer sur la part diffuse seule (90° trop clair, ΔE 5,2). Retenu : ajustement en boucle fermée sur la peau rendue.
 */
export interface SeamWindow { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number }
/** Fenêtre de couture : ±`halfW` h autour de l'axe (x = 0), de `y0` à `y1` hauteurs de tête SOUS le menton (`chinY`, px d'hôte ; coordonnées du corps = vue à pitch 0, y vers le bas). Défaut ±0,06 h, 0,02 à 0,12 h : plus large que la fenêtre de MESURE de `profileWindows` (±0,04 h), pour que la mesure ne soit pas l'endroit exact du réglage. */
export const seamWindow = (chinY: number, h: number, halfW = 0.06, y0 = 0.02, y1 = 0.12): SeamWindow => ({ x0: -halfW * h, x1: halfW * h, y0: chinY + y0 * h, y1: chinY + y1 * h });

const inWindow = (g: GBuffer, win: SeamWindow, f: (px: number, py: number, k: number) => void): void => {
  for (let py = Math.max(0, Math.floor((win.y0 - g.y0) * g.ppu)); py < Math.min(g.Hh, Math.ceil((win.y1 - g.y0) * g.ppu)); py++) for (let px = Math.max(0, Math.floor((win.x0 - g.x0) * g.ppu)); px < Math.min(g.W, Math.ceil((win.x1 - g.x0) * g.ppu)); px++) f(px, py, py * g.W + px);
};
/** Diagnostic : normale moyenne (normalisée) des pixels de PEAU (`kind: 'skin'`) de la fenêtre ; `null` sous `minPixels`. */
export function seamNormal(g: GBuffer, set: VolumeSet, win: SeamWindow, minPixels = 120): [number, number, number] | null {
  const skin = g.ids.map((n) => set.byId.get(n)?.kind === 'skin');
  let n = 0, sx = 0, sy = 0, sz = 0;
  inWindow(g, win, (_x, _y, k) => { const id = g.id[k]!; if (id < 0 || !skin[id]) return; n++; sx += g.nx[k]!; sy += g.ny[k]!; sz += g.nz[k]!; });
  const l = Math.hypot(sx, sy, sz); return n < minPixels || l < 1e-9 ? null : [sx / l, sy / l, sz / l];
}
/**
 * Gain par canal (cible ÷ médiane rendue) à appliquer à l'albédo pour que la médiane de la PEAU rendue dans la fenêtre soit `target` (RGB 0–255). `rgba` : image rendue (`pixels` de `renderVolumesPixel`, largeur `w`, éventuellement réduite de `ss`
 * par rapport au G-buffer). `null` sous `minPixels` de peau. Une seule passe laisse un résidu (ombrage non linéaire) : le rendu qui s'en sert est à re-mesurer.
 */
export function seamGain(g: GBuffer, set: VolumeSet, img: { readonly w: number; readonly rgba: Uint8ClampedArray | Uint8Array }, win: SeamWindow, target: readonly number[], minPixels = 120): [number, number, number] | null {
  const skin = g.ids.map((n) => set.byId.get(n)?.kind === 'skin'), k = img.w / g.W, ch: number[][] = [[], [], []];
  inWindow(g, win, (px, py, key) => { const id = g.id[key]!; if (id < 0 || !skin[id]) return; const i = (Math.floor(py * k) * img.w + Math.floor(px * k)) * 4; for (let c = 0; c < 3; c++) ch[c]!.push(img.rgba[i + c]!); });
  if (ch[0]!.length < minPixels) return null;
  const med = (v: number[]): number => { v.sort((p, q) => p - q); return v[v.length >> 1]!; };
  return [0, 1, 2].map((c) => target[c]! / Math.max(1, med(ch[c]!))) as [number, number, number];
}
