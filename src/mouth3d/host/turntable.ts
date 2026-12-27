import { encodePngRgba } from '../../core/png';
import { buildParts } from '../../head-turntable/parts';
import { PART, type Mesh as HeadMesh } from '../../head-turntable/mesh';
import { paint } from '../../head-turntable/paint';
import { dirToCam, PERSP_FOCUS_Y, project, toCam } from '../../head-turntable/math';
import { rasterize as rasterHead, type Frame } from '../../head-turntable/raster';
import { cullFarEar } from '../../head-turntable/engines/ear-cull';
import { neckClipPx } from '../../head-turntable/neck-clip';
import { withRig } from '../../head-turntable/roll';
import { defaultFrame } from '../../head-turntable/render';
import { sectionAt } from '../../head-turntable/sections';
import { headRelief } from '../../head-turntable/engines/head-relief';
import { skullSurfacePoint } from '../../head-turntable/mesh';
import type { HeadTurnSpec, View } from '../../head-turntable/types';
import { assemble, type Assembly } from '../assemble';
import { mandibleWeight, masseterSwell, type FaceSurface } from '../anatomy/skin';
import { isInternal } from '../anatomy/aperture';
import { clamp, add, lerp, norm, sub, unorient, v, type V3 } from '../math';
import { MAT } from '../mesh';
import { mandible } from '../pose/mandible';
import { Mouth3D, type Mouth3DInput } from '../schema';
import { hex, luma, mix, type RGB } from '../render/color';
import { downsample } from '../render/image';
import type { Camera } from '../render/raster';
import { shade } from '../render/shade';

/** Correspondance bouche (mm) ↔ tête (U) : origine au stomion, `k` U par mm. */
export interface Fit { readonly k: number; readonly origin: V3; readonly surface: FaceSurface; readonly toHead: (p: V3) => V3; readonly toMouth: (p: V3) => V3 }

/** Ajuste la bouche à la tête : largeur de la bouche de l'hôte, hauteur de sa fente, surface EXACTE de son crâne (relief compris), limites nez et menton. */
export function fitToHead(spec: HeadTurnSpec, q: Mouth3D): Fit {
  const k = (spec.mouth.halfW / 25) * 0.9, my = spec.mouth.y, relief = headRelief(spec.engine);
  const headZ = (X: number, Y: number): number => {
    let lo = -Math.PI / 2, hi = Math.PI / 2;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (skullSurfacePoint(spec, relief, Y, m).x < X) lo = m; else hi = m; }
    return skullSurfacePoint(spec, relief, Y, (lo + hi) / 2).z;
  };
  const origin = v(0, my, sectionAt(spec, my).zf + 4.2 * k);
  const chinY = spec.rows[spec.rows.length - 1]!.y;
  // Table de la surface (mm), interpolée : l'inversion est trop coûteuse par sommet.
  const X0 = -64, Y0 = -32, STEP = 2, NX = 65, NY = 56;
  const tab = Array.from({ length: NY }, (_, j) => Array.from({ length: NX }, (_, i) => (headZ((X0 + i * STEP) * k, Math.min(chinY - 0.004, my + (Y0 + j * STEP) * k)) - origin.z) / k));
  const z = (x: number, y: number): number => {
    const u = Math.max(0, Math.min(NX - 1.001, (x - X0) / STEP)), w = Math.max(0, Math.min(NY - 1.001, (y - Y0) / STEP)), i = Math.floor(u), j = Math.floor(w);
    return lerp(lerp(tab[j]![i]!, tab[j]![i + 1]!, u - i), lerp(tab[j + 1]![i]!, tab[j + 1]![i + 1]!, u - i), w - j);
  };
  const top = Math.max(-21, (spec.nose.baseY + 0.008 - my) / k), bottom = Math.max(18, (chinY - 0.014 - my) / k);
  return { k, origin, surface: { z, top, bottom, halfW: q.lips.width / 2 + 11, relief: 0.55, weight: mandibleWeight }, toHead: (p) => v(origin.x + p.x * k, origin.y + p.y * k, origin.z + p.z * k), toMouth: (p) => v((p.x - origin.x) / k, (p.y - origin.y) / k, (p.z - origin.z) / k) };
}

const inPolygon = (P: readonly V3[], x: number, y: number): boolean => {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i]!, b = P[j]!; if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside; }
  return inside;
};

/** Tête de l'hôte : bouche peinte et bosse labiale retirées, menton et mâchoire portés par la mandibule, fenêtre découpée sous la pièce péri-orale. */
function hostParts(spec: HeadTurnSpec, fit: Fit, A: Assembly): { parts: HeadMesh[]; bare: HeadTurnSpec; follow: number | null } {
  const bare: HeadTurnSpec = { ...spec, mouth: { ...spec.mouth, halfW: -1, knots: spec.mouth.knots.map(([y]) => [y, sectionAt(spec, y).zf - 0.05, 0.002] as const) } };
  const J = mandible(A.q.jaw);
  const hole = A.skinOuter.map((p) => { const h = fit.toHead(p), c = fit.toHead(v(0, 6, 0)); return v(c.x + (h.x - c.x) * 0.975, c.y + (h.y - c.y) * 0.975, h.z); });
  const xs = hole.map((p) => p.x), ys = hole.map((p) => p.y), box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] as const;
  const zMin = fit.origin.z - 46 * fit.k;
  let follow: number | null = null;
  const parts = buildParts(bare).map((m): HeadMesh => {
    if (m.id !== PART.head) return m;
    const f = (p: V3): V3 => { const q = fit.toMouth(p), bulge = masseterSwell(A.q, q.x, q.y, q.z); return fit.toHead(J.move(v(q.x + Math.sign(q.x) * bulge, q.y, q.z), mandibleWeight(q.x, q.y, q.z))); };
    const P = m.P.map(f), N = m.N.map((n, i) => norm(sub(f(add(m.P[i]!, v(n.x * fit.k, n.y * fit.k, n.z * fit.k))), P[i]!)));
    // COHÉRENCE DE LA MÂCHOIRE, mesurée sur le maillage rendu : le dessous du menton (30 mm en arrière) se déplace avec la pointe du menton.
    const mid = m.P.map((p, i) => ({ q: fit.toMouth(p), d: Math.hypot(P[i]!.x - p.x, P[i]!.y - p.y, P[i]!.z - p.z) })).filter(({ q }) => Math.abs(q.x) < 18 && q.y > 8);
    const low = Math.max(...mid.map(({ q }) => q.y)), chin = mid.filter(({ q }) => q.y > low - 8).reduce((a, b) => (b.q.z > a.q.z ? b : a));
    const under = mid.filter(({ q }) => q.z < chin.q.z - 16 && q.z > chin.q.z - 48).reduce((a, b) => (b.q.y > a.q.y ? b : a), chin);
    if (chin.d > 0.5 * fit.k && under !== chin) follow = under.d / chin.d;
    return { ...m, P, N, clip: (p) => !(p.z > zMin && p.x > box[0] && p.x < box[1] && p.y > box[2] && p.y < box[3] && inPolygon(hole, p.x, p.y)) };
  });
  return { parts, bare, follow };
}

export interface HeadOptions { readonly frame?: Frame; readonly ss?: number; readonly background?: string; readonly lineU?: number; /** Part de l'ouverture anatomique appliquée à la tête stylisée. */ readonly jawScale?: number; /** Volume des lèvres relatif à l'anatomie, pour rester dans le style de la tête. */ readonly lipStyle?: number }
export interface HeadRender { readonly width: number; readonly height: number; readonly rgba: Uint8ClampedArray; readonly png: Buffer; readonly assembly: Assembly; readonly fit: Fit; /** Déplacement du sous-menton rapporté à celui du menton (null mâchoire close) : lu par `verify/head.ts`. */ readonly jawFollow: number | null; /** Pixels (sur-échantillonnés) où la bouche est visible, par matière. */ readonly visible: Readonly<Record<number, number>> }

/**
 * ASSISE DE LA TEINTE : la tête hôte n'a qu'un rose clair ; sur une carnation profonde il lisait comme un fard posé sur la peau. Règle de peintre :
 * une lèvre nue n'est jamais beaucoup plus claire que la peau voisine (un rouge choisi — `finish.palette`, `upperColor` — reste prioritaire).
 */
export function seatedLip(lip: string, skin: string): string {
  const rose: RGB = [122, 47, 56];
  const l = hex(lip), ceiling = luma(hex(skin)) + 14, t = clamp((luma(l) - ceiling) / Math.max(1, luma(l) - luma(rose)), 0, 0.85);
  return t === 0 ? lip : `#${mix(l, rose, t).map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
}

/** TÊTE ENTIÈRE avec la bouche volumétrique, sous tout lacet / tangage / roulis : même géométrie de bouche qu'en gros plan, même caméra que la tête rotative. */
export function renderHeadWithMouth(spec: HeadTurnSpec, input: Mouth3DInput, view0: View, o: HeadOptions = {}): HeadRender {
  const view = withRig(view0, spec), f = o.frame ?? defaultFrame(620), ss = o.ss ?? 2, pal = spec.palette;
  const hi: Frame = { w: f.w * ss, h: f.h * ss, ppu: f.ppu * ss, ox: f.ox * ss, oy: f.oy * ss };
  const base = Mouth3D.parse(input);
  const q = Mouth3D.parse({ ...base, jaw: { ...base.jaw, open: base.jaw.open * (o.jawScale ?? 0.8) }, look: { ...base.look, style: 'cel', skin: pal.skin, ink: pal.ink, lightAzimuth: -17, lightElevation: 33 }, lips: { ...base.lips, color: seatedLip(pal.lip, pal.skin), volume: base.lips.volume * (o.lipStyle ?? 0.82) } });
  const fit = fitToHead(spec, q);
  const A = assemble(q, { surface: fit.surface, gravity: unorient(v(0, 1, 0), { yaw: view.yaw, pitch: view.pitch, roll: view.roll ?? 0 }) });
  const { parts, bare, follow } = hostParts(spec, fit, A);
  // La tête ne voit que l'enveloppe (peau, lèvres, langue tirée) : par l'ouverture, elle voit sa propre nuque ou le fond ; l'intérieur est composé ensuite.
  const outer = [...A.meshes.filter((m) => m.mat === MAT.skin || m.mat === MAT.vermilion || m.mat === MAT.mucosa || (m.mat === MAT.tongue && !isInternal(m, A.q.tongue.out)))];
  const asHead: HeadMesh[] = outer.map((m) => ({ id: PART.head, P: m.P.map(fit.toHead), N: m.N, T: m.T }));
  const g = rasterHead(cullFarEar([...parts, ...asHead], view), view, hi, neckClipPx(bare, view, hi));
  const painted = paint(bare, g, view, { lineU: o.lineU ?? 0.02, ppuHi: hi.ppu });
  // Même projection que la tête (orthographique, ou perspective-correcte si `view.persp`).
  const pivot = toCam(fit.origin, view, 'head'), focus = toCam(v(0, PERSP_FOCUS_Y, 0), { yaw: view.yaw, pitch: view.pitch });
  const cam: Camera = {
    project: (p) => {
      const c = project(toCam(fit.toHead(p), view, 'head'), view), x = hi.ox + c.x * hi.ppu, y = hi.oy + c.y * hi.ppu, z = c.z / fit.k;
      return view.persp ? { x, y, z, iw: c.iw } : v(x, y, z);
    },
    unproject: (x, y, depth) => {
      const z = depth * fit.k, s = view.persp ? Math.max(0.08 * view.persp, view.persp - (z - focus.z)) / view.persp : 1;
      const cx = (x - hi.ox) / hi.ppu, cy = (y - hi.oy) / hi.ppu, ux = view.persp ? focus.x + (cx - focus.x) * s : cx, uy = view.persp ? focus.y + (cy - focus.y) * s : cy;
      return v((ux - pivot.x) / fit.k, (uy - pivot.y) / fit.k, (z - pivot.z) / fit.k);
    },
    dir: (n) => { const d = dirToCam(n, view, 'head', fit.origin.y); return v(d.x, d.y, d.z); },
  };
  const mine = shade({ meshes: A.meshes, wet: A.wet, aperture: A.aperture, cam, w: hi.w, h: hi.h, pxPerMm: hi.ppu * fit.k, ss, lines: A.lips, background: [0, 0, 0], q: A.q });
  const bg = hex(o.background ?? '#3b4157'), rgb = new Float32Array(hi.w * hi.h * 3), visible: Record<number, number> = {};
  const r = Math.max(1, Math.round(((o.lineU ?? 0.02) * hi.ppu) / 2));
  const bareLips = ['minimal', 'minimalAsym', 'closureLine', 'partial'].includes(A.q.repr.mode);
  const nearBackground = (x: number, y: number): boolean => [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]].some(([dx, dy]) => { const xx = x + dx!, yy = y + dy!; return xx < 0 || yy < 0 || xx >= hi.w || yy >= hi.h || !g.id[yy * hi.w + xx]; });
  for (let y = 0; y < hi.h; y++) for (let x = 0; x < hi.w; x++) {
    const i = y * hi.w + x;
    for (let c = 0; c < 3; c++) rgb[3 * i + c] = g.id[i] ? painted.rgba[4 * i + c]! : bg[c]!;
    const id = mine.gb.id[i]!;
    // Dans la fenêtre, la surface vue par la tête est la membrane : on la remplace par ce qui est derrière (sauf si nez ou joue passent devant).
    const through = !!mine.window.id[i] && g.depth[i]! <= mine.window.depth[i]! * fit.k + 0.8 * fit.k;
    // Traits des modes graphiques : ils se posent aussi sur la peau de la tête.
    const inked = mine.ink?.alpha[i] ?? 0;
    const wetHere = !!mine.wet?.id[i] && (through || mine.wet.depth[i]! * fit.k >= g.depth[i]! - 0.6 * fit.k);
    if ((!id || (!through && mine.gb.depth[i]! * fit.k < g.depth[i]! - 0.7 * fit.k)) && !wetHere) continue;
    const mat = id ? A.meshes[id - 1]!.mat : MAT.saliva;
    if (g.id[i] && nearBackground(x, y) && !through) continue;   // le contour d'encre de la tête reste maître sur la silhouette
    // Peau (et lèvres « sans couleur » des modes graphiques) : la peau peinte de la tête reste maîtresse, on n'y porte que les reliefs et l'encre.
    if ((mat === MAT.skin || (bareLips && mat === MAT.vermilion)) && !wetHere) {
      const k = 1 - 0.4 * (1 - mine.gb.occ[i]!);
      for (let c = 0; c < 3; c++) { const under = rgb[3 * i + c]! * k; rgb[3 * i + c] = under * (1 - inked) + Math.min(mine.ink?.color[c] ?? 0, 0.3 * under) * inked; }   // trait toujours plus sombre que la peau
      continue;
    }
    for (let c = 0; c < 3; c++) rgb[3 * i + c] = mine.rgb[3 * i + c]!;
    visible[mat] = (visible[mat] ?? 0) + 1;
  }
  const rgba = downsample(rgb, f.w, f.h, ss);
  return { width: f.w, height: f.h, rgba, png: encodePngRgba(f.w, f.h, rgba), assembly: A, fit, visible, jawFollow: follow };
}
