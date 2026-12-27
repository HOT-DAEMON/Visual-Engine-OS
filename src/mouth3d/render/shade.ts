import { clamp, cross, dot, lerp, norm, smooth, v, type V3 } from '../math';
import { detailFor, lighting } from './light';
import { vis } from '../vis';
import { MAT, type Mesh } from '../mesh';
import { isInternal } from '../anatomy/aperture';
import type { Mouth3D } from '../schema';
import { hex, mix, scale, type RGB, luma } from './color';
import { palette, surfaceOf, type Pal } from './materials';
import { rasterize, type Camera, type GB } from './raster';
import { inkStrokes, type Ink, type LipLines } from './repr';

/** Carte d'ombres : profondeur vue depuis la lumière (repère caméra), avec filtrage à 8 prises. */
function shadowMap(meshes: readonly Mesh[], cam: Camera, L: V3): (c: V3) => number {
  const ex = norm(cross(v(0, 1, 0), L)), ey = cross(L, ex), size = 520, span = 170, k = size / span;
  const toLight = (c: V3): V3 => v(size / 2 + dot(c, ex) * k, size / 2 + dot(c, ey) * k, dot(c, L));
  const camPoint = (p: V3): V3 => v(cam.dir(p).x, cam.dir(p).y, cam.dir(p).z);
  const map = rasterize(meshes, { project: (p) => toLight(camPoint(p)), dir: (n) => n }, size, size);
  const taps = [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3], [0.9, 0.9], [-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [2.6, 1], [-2.6, -1], [1, -2.6], [-1, 2.6]] as const;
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

export interface Shaded { readonly rgb: Float32Array; readonly gb: GB; readonly wet: GB | null; /** Fenêtre buccale à l'écran (id ≠ 0 = on peut voir l'intérieur) et sa profondeur. */ readonly window: GB; /** Traits des modes graphiques (déjà appliqués à `rgb`). */ readonly ink: Ink | null }
export interface ShadeInput { meshes: readonly Mesh[]; wet: readonly Mesh[]; aperture: Mesh; cam: Camera; w: number; h: number; pxPerMm: number; ss: number; background: RGB; q: Mouth3D; lines?: LipLines }

/** Modes graphiques sans couleur (le volume reste, le pigment disparaît) et modes en aplat. */
const UNFILLED = ['minimal', 'minimalAsym', 'closureLine', 'partial'];
function graphicFill(q: Mouth3D, pal: Pal, c: RGB, lit: RGB, upper: boolean, u: number, vv: number): RGB {
  const mode = q.repr.mode;
  const lip = upper ? pal.lip.upper : pal.lip.lower;
  if (UNFILLED.includes(mode)) {
    // Peau foncée : un trait seul n'a plus de valeur pour se détacher — l'illustrateur ajoute un ton à la lèvre INFÉRIEURE.
    const k = upper ? 0 : 0.45 * smooth((125 - luma(pal.skin)) / 60);
    if (!k) return lit;
    const toned: RGB = [lit[0] * lerp(1, lip[0] / Math.max(1, pal.skin[0]), k), lit[1] * lerp(1, lip[1] / Math.max(1, pal.skin[1]), k), lit[2] * lerp(1, lip[2] / Math.max(1, pal.skin[2]), k)];
    // La TEINTE change, la VALEUR presque pas (au plus +18 %) : sinon la lèvre s'allume comme du plastique à contre-jour.
    const gain = Math.min(1, (1.18 * luma(lit)) / Math.max(1, luma(toned)));
    return [toned[0] * gain, toned[1] * gain, toned[2] * gain];
  }
  if (mode === 'full') return upper ? scale(lip, 0.86) : lip;
  if (mode === 'illustrative') { const two = upper ? scale(lip, 0.84) : vv > 0.56 ? scale(lip, 0.82) : mix(lip, [255, 214, 205], 0.12); return Math.hypot((u - 0.38) / 0.09, (vv - 0.4) / 0.07) < 1 && !upper ? mix(two, [255, 244, 240], 0.85) : two; }
  return c;
}

/** Éclairage différé : matière → diffuse enveloppée + ombre portée + occlusion → spéculaire → style (peint ou cel) → salive translucide. */
export function shade(I: ShadeInput): Shaded {
  const { q, w, h, cam } = I, pal = palette(q), Lt = lighting(q), L = Lt.dir, H = norm(v(L.x, L.y, L.z + 1)), fill = norm(v(0.55, 0.35, 0.75));
  const window = rasterize([I.aperture], cam, w, h), out = q.tongue.out;
  const gate = (list: readonly Mesh[]) => (i: number): Int16Array | null => (isInternal(list[i]!, out) ? window.id : null);
  const gb = rasterize(I.meshes, cam, w, h, gate(I.meshes)), shadows = shadowMap(I.meshes, cam, L), ao = contactAO(gb, I.pxPerMm);
  const rgb = new Float32Array(w * h * 3), cel = q.look.style === 'cel', ink = hex(q.look.ink);
  const origin = cam.project(v(0, 0, 0)), k = I.pxPerMm, detail = detailFor((q.lips.width * k) / I.ss);
  const graphic = q.repr.mode !== 'volumetric' && q.repr.mode !== 'hybrid', unfilled = UNFILLED.includes(q.repr.mode);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, id = gb.id[i]!;
    let c: RGB = I.background;
    if (id) {
      const m = I.meshes[id - 1]!, p = v(gb.P[3 * i]!, gb.P[3 * i + 1]!, gb.P[3 * i + 2]!), uu = gb.uv[2 * i]!, vv = gb.uv[2 * i + 1]!;
      const lipMat = m.mat === MAT.vermilion, bare = lipMat && unfilled;
      const s = surfaceOf(q, pal, m, uu, vv, p, detail);
      if (bare) { s.c = pal.skin; s.spec = 0.05; s.rim = 0; s.bx = 0; s.by = 0; s.wrap = 0.55; }
      let n = norm(v(gb.N[3 * i]! + s.bx, gb.N[3 * i + 1]! + s.by, gb.N[3 * i + 2]!));
      if (n.z < -0.05) n = v(-n.x, -n.y, -n.z);
      // Point en repère caméra reconstruit du pixel : lu par la carte d'ombres.
      const pc = cam.unproject ? cam.unproject(x + 0.5, y + 0.5, gb.depth[i]!) : v((x + 0.5 - origin.x) / k, (y + 0.5 - origin.y) / k, gb.depth[i]! - origin.z);
      // ÉMAIL : l'ombre de la lèvre reste au COLLET (bandeau qui donne le volume) ; les deux tiers libres restent clairs, sinon les incisives grisent.
      const enamel = m.mat === MAT.enamel, tongue = m.mat === MAT.tongue, neck = enamel ? smooth((0.5 - vv) / 0.45) : 0;
      const raw = gb.occ[i]! * ao(x, y), occ = enamel ? lerp(0.83 + 0.17 * raw, 0.4 + 0.6 * raw, neck) : tongue ? 0.2 + 0.8 * raw : m.mat === MAT.gum ? 0.42 + 0.58 * raw : raw;
      const sh = shadows(pc), nl = dot(n, L), floor = enamel ? lerp(0.93, 0.6, neck) : tongue ? 0.74 : m.mat === MAT.gum ? 0.66 : m.mat === MAT.skin ? 0.46 : 0.28;
      // LANGUE : le dos reçoit la lumière du haut, les flancs tombent — c'est ce qui la fait lire comme un volume.
      const form = tongue ? clamp(0.94 - 0.55 * n.y - 0.25 * Math.abs(n.x), 0.5, 1.3) : 1;
      const diff = clamp((nl + s.wrap) / (1 + s.wrap), 0, 1) * (floor + (1 - floor) * sh) * form * Lt.key;
      if (cel) {
        // La peau ne passe à l'ombre que sur une vraie ombre : un seuil unique la marbrait.
        // NEZ en cel : un illustrateur ne pose que l'ombre sous la pointe et les narines — jamais l'ombre portée ni le modelé des ailes (taches).
        const nose = m.name === 'nose';
        const lit = nose ? smooth((occ - 0.64) / 0.1) : smooth((diff * (0.4 + 0.6 * occ) - (m.mat === MAT.skin ? 0.2 : enamel ? 0.12 : 0.34)) / 0.07);
        const dark = enamel ? mix(scale(s.c, 0.93), [206, 158, 138], 0.1) : mix(scale(s.c, nose ? 0.82 : 0.74), [120, 70, 90], 0.14);
        c = mix(dark, scale(s.c, enamel ? 1.07 : 1.05), lit);
        if (occ < 0.42 && !enamel) c = scale(c, 0.45 + 1.3 * occ);
        if (nose && s.spec > 0 && n.z > 0.985 && p.y < -24 && Math.abs(p.x) < 3) c = mix(c, [255, 244, 232], 0.45);
        if (tongue) c = scale(c, 0.78 + 0.3 * clamp(form, 0, 1.2));
        if (s.spec > 0.25 && Math.pow(Math.max(0, dot(n, H)), s.gloss * 1.4) * sh > 0.45) c = mix(c, [255, 250, 244], 0.85 * detail);
      } else {
        const amb = (0.5 + 0.08 * -n.y) * (0.25 + 0.75 * occ) * Lt.ambient, dl = 0.64 * diff * (0.3 + 0.7 * occ);
        const light = amb + dl;
        c = scale(s.c, light);
        // Ombres chaudes (diffusion sous la surface) plutôt que grises ; sur l'émail, ivoire.
        const warm = clamp(1 - light, 0, 1); c = enamel ? [c[0] * (1 + 0.07 * warm), c[1] * (1 - 0.01 * warm), c[2] * (1 - 0.1 * warm)] : [c[0] * (1 + 0.1 * warm), c[1] * (1 - 0.06 * warm), c[2] * (1 - 0.04 * warm)];
        // L'auto-éclairage des muqueuses internes SUIT la lumière de la scène : à contre-jour, la bouche s'éteint avec le visage.
        c = mix(c, s.c, m.mat === MAT.cavity || m.mat === MAT.palate || m.mat === MAT.gum ? s.glow * clamp(Lt.ambient * Lt.key, 0, 1) ** 2 : s.glow);
        const sp = s.spec * (Math.pow(Math.max(0, dot(n, H)), s.gloss) * sh * Lt.key + 0.28 * Math.pow(Math.max(0, dot(n, norm(v(fill.x, fill.y, fill.z + 1)))), s.gloss * 0.6)) * occ;
        c = mix(c, s.tint ?? [255, 248, 240], clamp(sp, 0, 0.92));
        if (s.rim > 0) c = mix(c, s.tint ?? (s.rim > 0.5 ? mix(s.c, [255, 255, 255], 0.45) : [255, 214, 200]), s.rim * Math.pow(1 - clamp(n.z, 0, 1), s.rim > 0.5 ? 1.3 : 2.5) * occ);
      }
      // HIÉRARCHIE DES VALEURS : les incisives du haut dominent ; l'arcade du bas, en retrait derrière elles, est un ton plus sourde.
      if (enamel && m.tag > 28) c = [c[0] * 0.93, c[1] * 0.915, c[2] * 0.9];
      // Reflet rouge de la langue sur le bord libre des dents ; liseré de contre-jour.
      if (enamel && q.look.bounce > 0) c = mix(c, [c[0], c[1] * 0.78, c[2] * 0.74], q.look.bounce * 0.55 * smooth((vv - 0.62) / 0.38) * (1 - 0.5 * sh));
      // COULOIR BUCCAL : la lumière n'entre pas jusqu'au fond — molaires, gencives et racine de la langue s'éteignent avec la profondeur.
      if (enamel || tongue || m.mat === MAT.gum) { const deep = smooth((-p.z - 19) / 22); if (deep > 0) c = mix(c, [58, 18, 24], (enamel ? 0.5 : 0.42) * deep); }
      // Contre-jour : la lumière arrière rase l'EXTÉRIEUR seulement — l'intérieur de la bouche ne la reçoit pas.
      if (Lt.rim > 0 && !isInternal(m, out)) c = mix(c, [255, 196, 164], Lt.rim * Math.pow(1 - clamp(n.z, 0, 1), 1.7));
      if (lipMat && graphic) c = graphicFill(q, pal, c, c, m.tag !== 2, uu, vv);
    }
    rgb[3 * i] = c[0]; rgb[3 * i + 1] = c[1]; rgb[3 * i + 2] = c[2];
  }
  transmit(I, gb, rgb, pal, window.id, detail);
  lineWork(I, gb, rgb, ink, detail, q.repr.mode !== 'volumetric' && q.repr.mode !== 'hybrid');
  const drawn = I.lines && q.repr.mode !== 'volumetric' ? inkStrokes(q, pal, I.lines, cam, gb, I.pxPerMm, I.ss) : null;
  // Le trait reste TOUJOURS plus sombre que ce qu'il recouvre (au plus 30 % de la valeur locale) : lisible sur toute carnation et sous tout éclairage.
  if (drawn) for (let i = 0; i < w * h; i++) if (drawn.alpha[i]! > 0) for (let c = 0; c < 3; c++) rgb[3 * i + c] = lerp(rgb[3 * i + c]!, unfilled ? Math.min(drawn.color[c]!, 0.3 * rgb[3 * i + c]!) : drawn.color[c]!, drawn.alpha[i]!);
  const body = q.saliva.opacity / 0.35, tint = hex(q.saliva.tint);
  const wetGB = I.wet.length ? rasterize(I.wet, cam, w, h, gate(I.wet)) : null;
  const under = wetGB ? Float32Array.from(rgb) : null, lens = 1.6 * I.pxPerMm;
  if (wetGB) for (let i = 0; i < w * h; i++) {
    if (!wetGB.id[i] || wetGB.depth[i]! < gb.depth[i]! - 0.3) continue;
    let n = norm(v(wetGB.N[3 * i]!, wetGB.N[3 * i + 1]!, wetGB.N[3 * i + 2]!));
    if (n.z < 0) n = v(-n.x, -n.y, -n.z);
    const G = q.saliva.glint, e = 12 + 130 * (1 - G.size), edge = Math.pow(1 - n.z, 1.6), raw = Math.pow(Math.max(0, dot(n, H)), e) + 0.5 * Math.pow(Math.max(0, dot(n, fill)), e * 1.2);
    // Netteté : reflet à bord franc (1) ou diffus (0), à taille égale.
    const glint = lerp(raw, smooth((raw - 0.25) / 0.3), clamp(G.sharpness * 2 - 1, 0, 1)) * (0.55 + 0.9 * Math.min(0.5, G.sharpness));
    // RÉFRACTION : l'eau agit comme une lentille — on lit ce qui est derrière, décalé selon la pente de la surface, un peu concentré.
    const sx = Math.round(clamp((i % w) - n.x * lens, 0, w - 1)), sy = Math.round(clamp(Math.floor(i / w) - n.y * lens, 0, h - 1)), j = 3 * (sy * w + sx), focus = 1 + 0.16 * (1 - edge);
    let c: RGB = [under![j]! * focus, under![j + 1]! * focus, under![j + 2]! * focus];
    c = mix(c, tint, clamp((0.13 + 0.42 * edge) * body, 0, 0.95)); c = mix(c, [255, 255, 255], clamp(glint, 0, 0.95));
    rgb[3 * i] = c[0]; rgb[3 * i + 1] = c[1]; rgb[3 * i + 2] = c[2];
  }
  return { rgb, gb, wet: wetGB, window, ink: drawn };
}

/**
 * TRANSMISSION de l'émail : près du bord libre, la couronne est mince et laisse voir ce qui est DERRIÈRE (noir de la cavité, rose de la langue).
 * Second tampon géométrique sans les dents ; en vignette l'effet est invisible, on l'épargne.
 */
function transmit(I: ShadeInput, gb: GB, rgb: Float32Array, pal: Pal, window: Int16Array, detail: number): void {
  if (detail < 0.6 || !I.meshes.some((m) => m.mat === MAT.enamel)) return;
  const behind = I.meshes.filter((m) => m.mat !== MAT.enamel), out = I.q.tongue.out, bg = rasterize(behind, I.cam, gb.w, gb.h, (i) => (isInternal(behind[i]!, out) ? window : null));
  for (let i = 0; i < gb.w * gb.h; i++) {
    const id = gb.id[i], b = bg.id[i];
    if (!id || !b) continue;
    const m = I.meshes[id - 1]!, vv = gb.uv[2 * i + 1]!;
    if (m.mat !== MAT.enamel || m.tag % 10 > 3 || vv < 0.76) continue;
    const k = 0.62 * (I.q.teeth.each[String(m.tag)]?.translucency ?? 0.35) * smooth((vv - 0.76) / 0.2), o = behind[b - 1]!;
    const s = surfaceOf(I.q, pal, o, bg.uv[2 * i]!, bg.uv[2 * i + 1]!, v(bg.P[3 * i]!, bg.P[3 * i + 1]!, bg.P[3 * i + 2]!), 0);
    const lit = 0.3 + 0.6 * bg.occ[i]!;
    for (let c = 0; c < 3; c++) rgb[3 * i + c] = lerp(rgb[3 * i + c]!, s.c[c]! * lit, k);
  }
}

/** Traits : ligne de fermeture, séparations des dents, bord du vermillon, discontinuités de profondeur. À petite taille, la fermeture s'affirme. */
function lineWork(I: ShadeInput, gb: GB, rgb: Float32Array, ink: RGB, detail: number, penned: boolean): void {
  const { w, h } = gb, q = I.q, cel = q.look.style === 'cel', small = 1 - detail, Vc = vis(q, 'closure'), Vt = vis(q, 'teeth');
  const lw = Math.max(1, Math.round(I.pxPerMm * (cel ? 0.34 : 0.18)), small > 0.3 ? Math.round(I.ss * (0.6 + 0.7 * small)) : 0);
  const marks = new Float32Array(w * h);
  for (let y = 0; y < h - lw; y++) for (let x = 0; x < w - lw; x++) {
    const i = y * w + x, a = gb.id[i]!;
    for (const j of [i + lw, i + lw * w]) {
      const b = gb.id[j]!;
      if (!a || !b) continue;
      const A = I.meshes[a - 1]!, B = I.meshes[b - 1]!;
      let s = 0;
      if (A.mat === MAT.vermilion && B.mat === MAT.vermilion && A.tag !== B.tag) s = penned ? 0 : (0.62 + 0.32 * small) * Vc.ink;
      else if (A.mat === MAT.enamel && B.mat === MAT.enamel && A.tag !== B.tag) s = (cel ? 0.32 : 0.28) * detail * detail * Vt.ink;
      else if (cel && ((A.mat === MAT.skin) !== (B.mat === MAT.skin))) s = A.name === 'nose' || B.name === 'nose' ? 0 : 0.4 + 0.15 * small;
      else if (cel && A.mat !== B.mat && (A.mat === MAT.enamel || B.mat === MAT.enamel || A.mat === MAT.tongue || B.mat === MAT.tongue)) s = 0.55 * (0.45 + 0.55 * detail);
      else if (cel && Math.abs(gb.depth[i]! - gb.depth[j]!) > 3.5) s = 0.6;
      if (s > 0) { marks[i] = Math.max(marks[i]!, s); marks[j] = Math.max(marks[j]!, s * 0.6); }
    }
  }
  for (let i = 0; i < w * h; i++) if (marks[i]! > 0) {
    const t = Math.min(1, marks[i]!), to = cel ? ink : mix([rgb[3 * i]!, rgb[3 * i + 1]!, rgb[3 * i + 2]!], [46, 14, 18], 0.8);
    for (let c = 0; c < 3; c++) rgb[3 * i + c] = rgb[3 * i + c]! + (to[c]! - rgb[3 * i + c]!) * t;
  }
}
