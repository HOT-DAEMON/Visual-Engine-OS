import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src';
import { openingGeometry } from '../../src/geometry/eye';
import { resolveEye } from '../../src/render/eye/eye';
import { irisCenter, irisRadii } from '../../src/render/eye/helpers';
import { EyeSpec } from '../../src/schema';

/** PREUVE EN PIXELS DU RELIEF STROMAL (passe 36, EYE-04K) : texture fine (luminance − flou en boîte) de l'anneau d'iris, rendue sous deux directions de lumière ; corrélation de Pearson entre les deux textures. Sans relief la texture ne dépend pas de la lumière (≈ 1) ; avec relief les biseaux changent de flanc (corrélation plus basse). */
const W = 1000, H = 700, K = 3.2;
export function irisTexture(input: Record<string, unknown>, azimuthDeg: number): { tex: Float32Array; n: number } {
  const eye = resolveEye(EyeSpec.parse({ ...input, eyebrow: null })); const g = openingGeometry(eye.shape, eye.canthi);
  const r: any = compileScene({ width: W, height: H, background: '#f4ede6', light: { azimuthDeg, elevationDeg: 55 }, objects: [{ kind: 'eye', id: 'a', transform: { x: W / 2, y: H / 2, scale: K }, ...input, eyebrow: null }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  const img = new Resvg(r.svg as string, { fitTo: { mode: 'width', value: W } }).render();
  const px = img.pixels; const L = new Float32Array(W * H); for (let i = 0; i < W * H; i++) L[i] = 0.2126 * px[4 * i]! + 0.7152 * px[4 * i + 1]! + 0.0722 * px[4 * i + 2]!;
  const c = irisCenter(eye, g); const { rx, ry } = irisRadii(eye); const cx = W / 2 + c.x * K, cy = H / 2 + c.y * K, R = rx * K, Ry = ry * K;
  const k = Math.max(3, Math.round(R / 25)); const blur = new Float32Array(W * H);
  const box = (src: Float32Array, dst: Float32Array, horiz: boolean): void => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let d = -k; d <= k; d++) { const xx = horiz ? x + d : x, yy = horiz ? y : y + d; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; s += src[yy * W + xx]!; n++; } dst[y * W + x] = s / n; } };
  const tmp = new Float32Array(W * H); box(L, tmp, true); box(tmp, blur, false);
  const out: number[] = [];
  for (let y = Math.floor(cy - Ry); y <= cy + Ry; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) { const u = ((x - cx) / R) ** 2 + ((y - cy) / Ry) ** 2; if (u > 0.30 && u < 0.78 && y > cy) out.push(L[y * W + x]! - blur[y * W + x]!); }
  return { tex: Float32Array.from(out), n: out.length };
}
export function pearson(a: Float32Array, b: Float32Array): number {
  const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]!; mb += b[i]!; } ma /= n; mb /= n;
  let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const x = a[i]! - ma, y = b[i]! - mb; sab += x * y; saa += x * x; sbb += y * y; } return sab / Math.sqrt(saa * sbb || 1);
}
/** Œil de contrôle : iris plat à fibres de détail seulement (rien d'autre n'y dépend de la lumière : ni reflet, ni cils, ni lueur). */
export function reliefControlEye(seed: number, detail: object): Record<string, unknown> {
  return { kind: 'eye', id: 'c', seed, shape: { width: 240, height: 200, style: 'almond', openness: 1.2 }, gaze: { yawDeg: 0, pitchDeg: 0 },
    iris: { radius: 0.55, fibers: 0, limbalRing: 0, glow: null, material: { base: { type: 'solid', color: '#7a8f55' } }, detail: { density: 0.6, contrast: 1, collarette: null, crypts: 0, innerZone: null, bottomGlow: null, topShade: 0, pupilHalo: 0, sparkles: 0, limbal: { strength: 0 }, ...detail } },
    highlights: { primary: { size: 0.03, opacity: 0 }, secondary: null, list: [] }, lashes: { upper: { count: 0 }, lower: { count: 0 } } };
}

/** Passe 39 : œil de contrôle AVEC un reflet (la direction de la lumière devient lisible dans l'image, comme sur les références) ; `strength` 0 = sans relief. Sert au détecteur `relief_coherence`. */
export function reliefLitEye(seed: number, strength: number, width = 0.7): Record<string, unknown> {
  return { ...reliefControlEye(seed, strength > 0 ? { relief: { strength, width } } : {}), highlights: { primary: { size: 0.2, opacity: 1 }, secondary: null, list: [{ kind: 'reflection', size: 0.2 }] } };
}
