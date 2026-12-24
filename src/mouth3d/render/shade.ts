import { clamp, cross, dot, norm, rad, smooth, v, type V3 } from '../math';
import { MAT, type Mesh } from '../mesh';
import { isInternal } from '../anatomy/aperture';
import type { Mouth3D } from '../schema';
import { hex, mix, scale, type RGB } from './color';
import { palette, surfaceOf } from './materials';
import { rasterize, type Camera, type GB } from './raster';

export const lightDir = (q: Mouth3D): V3 => { const a = rad(q.look.lightAzimuth), e = rad(q.look.lightElevation); return norm(v(Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e))); };

/** Carte d'ombres : profondeur vue depuis la lumière (repère caméra), avec filtrage à 8 prises. */
function shadowMap(meshes: readonly Mesh[], cam: Camera, L: V3): (c: V3) => number {
  const ex = norm(cross(v(0, 1, 0), L)), ey = cross(L, ex), size = 420, span = 120, k = size / span;
  const toLight = (c: V3): V3 => v(size / 2 + dot(c, ex) * k, size / 2 + dot(c, ey) * k, dot(c, L));
  const camPoint = (p: V3): V3 => v(cam.dir(p).x, cam.dir(p).y, cam.dir(p).z);
  const map = rasterize(meshes, { project: (p) => toLight(camPoint(p)), dir: (n) => n }, size, size);
  const taps = [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3], [0.9, 0.9], [-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9]] as const;
  return (c) => {
    const q = toLight(c); let lit = 0;
    for (const [dx, dy] of taps) { const x = Math.round(q.x + dx * k * 0.8), y = Math.round(q.y + dy * k * 0.8); lit += x < 0 || y < 0 || x >= size || y >= size || map.depth[y * size + x]! < q.z + 1.6 ? 1 : 0; }
    return lit / taps.length;
  };
}

/** Occlusion de contact : part des voisins nettement plus proches de la caméra (lèvre contre dent, dent contre gencive, fond de cavité). */
function contactAO(g: GB, pxPerMm: number): (x: number, y: number) => number {
  const radii = [0.9, 2.4].map((r) => Math.max(1, Math.round(r * pxPerMm)));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] as const;
  return (x, y) => {
    const d = g.depth[y * g.w + x]!; let o = 0;
    for (const r of radii) for (const [dx, dy] of dirs) {
      const xx = Math.round(x + dx * r), yy = Math.round(y + dy * r);
      if (xx < 0 || yy < 0 || xx >= g.w || yy >= g.h) continue;
      const diff = g.depth[yy * g.w + xx]! - d - 0.35;
      if (diff > 0 && diff < 18) o += clamp(diff / 3.5, 0, 1) * (1 - diff / 18);
    }
    return 1 - 0.55 * clamp(o / 9, 0, 1);
  };
}

export interface Shaded { readonly rgb: Float32Array; readonly gb: GB; readonly wet: GB | null; /** Fenêtre buccale à l'écran (id ≠ 0 = on peut voir l'intérieur) et sa profondeur. */ readonly window: GB }
export interface ShadeInput { meshes: readonly Mesh[]; wet: readonly Mesh[]; aperture: Mesh; cam: Camera; w: number; h: number; pxPerMm: number; background: RGB; q: Mouth3D }

/** Éclairage différé : matière → diffuse enveloppée + ombre portée + occlusion → spéculaire → style (peint ou cel) → salive translucide. */
export function shade(I: ShadeInput): Shaded {
  const { q, w, h, cam } = I, pal = palette(q), L = lightDir(q), H = norm(v(L.x, L.y, L.z + 1)), fill = norm(v(0.55, 0.35, 0.75));
  const window = rasterize([I.aperture], cam, w, h), out = q.tongue.out;
  const gate = (list: readonly Mesh[]) => (i: number): Int16Array | null => (isInternal(list[i]!, out) ? window.id : null);
  const gb = rasterize(I.meshes, cam, w, h, gate(I.meshes)), shadows = shadowMap(I.meshes, cam, L), ao = contactAO(gb, I.pxPerMm);
  const rgb = new Float32Array(w * h * 3), cel = q.look.style === 'cel', ink = hex(q.look.ink);
  const origin = cam.project(v(0, 0, 0)), k = I.pxPerMm;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, id = gb.id[i]!;
    let c: RGB = I.background;
    if (id) {
      const m = I.meshes[id - 1]!, p = v(gb.P[3 * i]!, gb.P[3 * i + 1]!, gb.P[3 * i + 2]!);
      const s = surfaceOf(q, pal, m, gb.uv[2 * i]!, gb.uv[2 * i + 1]!, p);
      let n = norm(v(gb.N[3 * i]! + s.bx, gb.N[3 * i + 1]! + s.by, gb.N[3 * i + 2]!));
      if (n.z < -0.05) n = v(-n.x, -n.y, -n.z);
      // Point en repère caméra reconstruit du pixel (projection orthographique) : lu par la carte d'ombres.
      const pc = v((x + 0.5 - origin.x) / k, (y + 0.5 - origin.y) / k, gb.depth[i]! - origin.z);
      // L'émail est clair et diffusant : ombres et occlusion y sont adoucies, sinon les incisives sous la lèvre virent au gris.
      const enamel = m.mat === MAT.enamel, raw = gb.occ[i]! * ao(x, y), occ = enamel ? 0.38 + 0.62 * raw : raw;
      const sh = shadows(pc), nl = dot(n, L), floor = enamel ? 0.6 : m.mat === MAT.tongue ? 0.58 : 0.28;
      const diff = clamp((nl + s.wrap) / (1 + s.wrap), 0, 1) * (floor + (1 - floor) * sh);
      if (cel) {
        // La peau ne passe à l'ombre que sur une vraie ombre : un seuil unique la marbrait.
        const lit = smooth((diff * (0.4 + 0.6 * occ) - (m.mat === MAT.skin ? 0.2 : m.mat === MAT.enamel ? 0.16 : 0.34)) / 0.07);
        c = mix(mix(scale(s.c, m.mat === MAT.enamel ? 0.86 : 0.74), [120, 70, 90], m.mat === MAT.enamel ? 0.06 : 0.14), scale(s.c, 1.05), lit);
        if (occ < 0.42 && m.mat !== MAT.enamel) c = scale(c, 0.45 + 1.3 * occ);
        if (s.spec > 0.25 && Math.pow(Math.max(0, dot(n, H)), s.gloss * 1.4) * sh > 0.45) c = mix(c, [255, 250, 244], 0.85);
      } else {
        const amb = (0.5 + 0.08 * -n.y) * (0.25 + 0.75 * occ), dl = 0.64 * diff * (0.3 + 0.7 * occ);
        const light = amb + dl;
        c = scale(s.c, light);
        // Ombres chaudes (diffusion sous la surface) plutôt que grises.
        const warm = clamp(1 - light, 0, 1) * (enamel ? 0.45 : 1); c = [c[0] * (1 + 0.1 * warm), c[1] * (1 - 0.06 * warm), c[2] * (1 - 0.04 * warm)];
        c = mix(c, s.c, s.glow);
        const sp = s.spec * (Math.pow(Math.max(0, dot(n, H)), s.gloss) * sh + 0.28 * Math.pow(Math.max(0, dot(n, norm(v(fill.x, fill.y, fill.z + 1)))), s.gloss * 0.6)) * occ;
        c = mix(c, [255, 248, 240], clamp(sp, 0, 0.92));
        if (s.rim > 0) c = mix(c, [255, 214, 200], s.rim * Math.pow(1 - clamp(n.z, 0, 1), 2.5) * occ);
      }
    }
    rgb[3 * i] = c[0]; rgb[3 * i + 1] = c[1]; rgb[3 * i + 2] = c[2];
  }
  lineWork(I, gb, rgb, ink);
  const body = q.saliva.opacity / 0.35, tint = hex(q.saliva.tint);
  const wetGB = I.wet.length ? rasterize(I.wet, cam, w, h, gate(I.wet)) : null;
  if (wetGB) for (let i = 0; i < w * h; i++) {
    if (!wetGB.id[i] || wetGB.depth[i]! < gb.depth[i]! - 0.3) continue;
    let n = norm(v(wetGB.N[3 * i]!, wetGB.N[3 * i + 1]!, wetGB.N[3 * i + 2]!));
    if (n.z < 0) n = v(-n.x, -n.y, -n.z);
    const edge = Math.pow(1 - n.z, 1.6), glint = Math.pow(Math.max(0, dot(n, H)), 50) + 0.5 * Math.pow(Math.max(0, dot(n, fill)), 60);
    let c: RGB = [rgb[3 * i]!, rgb[3 * i + 1]!, rgb[3 * i + 2]!];
    c = mix(c, tint, clamp((0.13 + 0.42 * edge) * body, 0, 0.95)); c = mix(c, [255, 255, 255], clamp(glint, 0, 0.95));
    rgb[3 * i] = c[0]; rgb[3 * i + 1] = c[1]; rgb[3 * i + 2] = c[2];
  }
  return { rgb, gb, wet: wetGB, window };
}

/** Traits : ligne de fermeture, séparations des dents, bord du vermillon (cel), discontinuités de profondeur. */
function lineWork(I: ShadeInput, gb: GB, rgb: Float32Array, ink: RGB): void {
  const { w, h } = gb, cel = I.q.look.style === 'cel', lw = Math.max(1, Math.round(I.pxPerMm * (cel ? 0.34 : 0.18)));
  const marks = new Float32Array(w * h);
  for (let y = 0; y < h - lw; y++) for (let x = 0; x < w - lw; x++) {
    const i = y * w + x, a = gb.id[i]!;
    for (const j of [i + lw, i + lw * w]) {
      const b = gb.id[j]!;
      if (!a || !b) continue;
      const A = I.meshes[a - 1]!, B = I.meshes[b - 1]!;
      let s = 0;
      const lips = A.mat === MAT.vermilion && B.mat === MAT.vermilion && A.tag !== B.tag;
      if (lips) s = 0.62;
      else if (A.mat === MAT.enamel && B.mat === MAT.enamel && A.tag !== B.tag) s = cel ? 0.32 : 0.28;
      else if (cel && ((A.mat === MAT.skin) !== (B.mat === MAT.skin))) s = 0.4;
      else if (cel && A.mat !== B.mat && (A.mat === MAT.enamel || B.mat === MAT.enamel || A.mat === MAT.tongue || B.mat === MAT.tongue)) s = 0.55;
      else if (cel && Math.abs(gb.depth[i]! - gb.depth[j]!) > 3.5) s = 0.6;
      if (s > 0) { marks[i] = Math.max(marks[i]!, s); marks[j] = Math.max(marks[j]!, s * 0.6); }
    }
  }
  for (let i = 0; i < w * h; i++) if (marks[i]! > 0) {
    const t = marks[i]!, to = cel ? ink : mix([rgb[3 * i]!, rgb[3 * i + 1]!, rgb[3 * i + 2]!], [46, 14, 18], 0.8);
    for (let c = 0; c < 3; c++) rgb[3 * i + c] = rgb[3 * i + c]! + (to[c]! - rgb[3 * i + c]!) * t;
  }
}
