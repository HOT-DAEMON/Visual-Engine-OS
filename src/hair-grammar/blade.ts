import { project, type View } from './head';
import { twistWidth, widthAt } from './width-program';
import type { LockSpec, Sample } from './lock';
import { clamp, smooth, type V2 } from './vec';

/**
 * LAME : conversion d'une mèche 3D en forme 2D (dessin d'encre). Étapes : projection de l'axe → rééchantillonnage lissé →
 * demi-largeur variable (montée douce depuis la racine, maximum à `peak`, pointe effilée d'exposant `taper`) → contour.
 * Le sens de lecture de l'axe (racine → pointe) est conservé : le rendu en tire dégradé, hachures et bord d'ombre.
 */
export interface Blade {
  readonly spine: V2[];
  readonly half: number[];
  /** Contours gauche/droite le long de l'axe (même longueur que `spine`). */
  readonly left: V2[];
  readonly right: V2[];
  /** Profondeur projetée (>0 vers la caméra) et facing (n·vue) des échantillons d'origine, ré-échantillonnés. */
  readonly facing: number[];
  readonly t: number[];
  /** Profondeur projetée (grand = proche de la caméra) le long de l'axe : base de l'occlusion locale (`occlusion.ts`). */
  readonly depth: number[];
  /** Torsion du ruban (rad) le long de l'axe ; 0 sans programme de courbes. */
  readonly twist: number[];
  /** ÉPAISSEUR de la mèche en profondeur (unités H, même unité que `depth`) : `RIBBON_K` × largeur locale. Une mèche est une dalle [depth ± thick/2], pas un plan (`occlusion.ts`, mode `all`). */
  readonly thick?: number[];
}

/** Épaisseur d'un ruban de cheveux rapportée à sa largeur (mèche plate : un quart à un tiers de la largeur). */
export const RIBBON_K = 0.3;

/** Interpolation Catmull-Rom (centripète simplifiée, uniforme) d'une polyligne à `n` points. */
export function resample(pts: V2[], n: number): { p: V2; k: number }[] {
  const m = pts.length - 1;
  const at = (i: number): V2 => pts[clamp(i, 0, m)] as V2;
  const out: { p: V2; k: number }[] = [];
  for (let j = 0; j < n; j++) {
    const u = (j / (n - 1)) * m;
    const i = Math.min(m - 1, Math.floor(u));
    const f = u - i;
    const p0 = at(i - 1); const p1 = at(i); const p2 = at(i + 1); const p3 = at(i + 2);
    const f2 = f * f; const f3 = f2 * f;
    const c = (a: number, b: number, c2: number, d: number): number => 0.5 * (2 * b + (-a + c2) * f + (2 * a - 5 * b + 4 * c2 - d) * f2 + (-a + 3 * b - 3 * c2 + d) * f3);
    out.push({ p: { x: c(p0.x, p1.x, p2.x, p3.x), y: c(p0.y, p1.y, p2.y, p3.y) }, k: u / m });
  }
  return out;
}

/** Profil de largeur 0–1 le long de t : naissance douce (la racine est cachée sous les autres mèches), maximum, pointe effilée. */
export function widthProfile(t: number, peak: number, taper: number): number {
  if (t < peak) return 0.04 + 0.96 * Math.sin((smooth(t / peak) * Math.PI) / 2);
  const u = (t - peak) / Math.max(1e-6, 1 - peak);
  return Math.max(0, 1 - u) ** taper * (1 - 0.0 * u);
}

export function makeBlade(L: LockSpec, samples: Sample[], view: View, ray: { x: number; y: number; z: number }, N = 40): Blade {
  const proj = samples.map((s) => project(view, s.p));
  const facing = samples.map((s) => s.n.x * ray.x + s.n.y * ray.y + s.n.z * ray.z);
  const rs = resample(proj, N);
  const lerpAt = (arr: readonly number[], k: number): number => { const j = k * (arr.length - 1); const i0 = Math.min(arr.length - 2, Math.floor(j)); return (arr[i0] as number) * (1 - (j - i0)) + (arr[i0 + 1] as number) * (j - i0); };
  const twistArr = samples.map((s) => s.twist ?? 0);
  const depthArr = proj.map((p) => p.d);
  const twistAt = (t: number): number => lerpAt(twistArr, t);
  const spine = rs.map((r) => r.p);
  const half: number[] = []; const left: V2[] = []; const right: V2[] = [];
  for (let i = 0; i < N; i++) {
    const a = spine[Math.max(0, i - 1)] as V2; const b = spine[Math.min(N - 1, i + 1)] as V2;
    let dx = b.x - a.x; let dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const t = (rs[i] as { k: number }).k;
    const phi = twistAt(t);
    const w = 0.5 * L.width * view.s * widthAt(L.widthProg, t, (u) => widthProfile(u, L.peak, L.taper)) * (L.program ? twistWidth(phi) : 1);
    half.push(w);
    const p = spine[i] as V2;
    left.push({ x: p.x - dy * w, y: p.y + dx * w });
    right.push({ x: p.x + dy * w, y: p.y - dx * w });
  }
  const f = rs.map((r) => { const j = r.k * (facing.length - 1); const i0 = Math.min(facing.length - 2, Math.floor(j)); return (facing[i0] as number) * (1 - (j - i0)) + (facing[i0 + 1] as number) * (j - i0); });
  return { spine, half, left, right, facing: f, t: rs.map((r) => r.k), depth: rs.map((r) => lerpAt(depthArr, r.k)), twist: rs.map((r) => twistAt(r.k)), thick: half.map((w) => (RIBBON_K * 2 * w) / view.s) };
}

/**
 * Chemin SVG lissé À COINS VIFS (passe 42) : Catmull-Rom partout SAUF aux sommets dont l'angle de virage dépasse `cornerDeg` — là, les deux tangentes sont nulles (le segment arrive et repart droit, le coin reste un coin).
 * Pourquoi : une TRANCHE de mèche (`slice`) est un anneau fin dont la coupe transversale a deux coins à ~90°. `smoothPath` les arrondit ET les fait déborder (le Catmull-Rom dépasse le sommet) : chaque tranche devient une perle à bouts ronds
 * et la mèche, empilée de 20 à 40 tranches, une chenille (constaté à 8× sur la frange du carré, graine 3). Mesure : voir docs/HAIR-PASS42-CRISP.md. `smoothPath` est inchangé (ses octets servent au rejeu fidèle, testés).
 */
export function crispPath(pts: V2[], close = false, cornerDeg = 50): string {
  const n = pts.length;
  if (n < 2) return '';
  const at = (i: number): V2 => (close ? (pts[((i % n) + n) % n] as V2) : (pts[clamp(i, 0, n - 1)] as V2));
  const f = (v: number): string => (Math.round(v * 100) / 100).toString();
  const cosCut = Math.cos((cornerDeg * Math.PI) / 180);
  const corner = (i: number): boolean => {
    if (!close && (i <= 0 || i >= n - 1)) return true;
    const a = at(i - 1); const b = at(i); const c = at(i + 1); const ux = b.x - a.x; const uy = b.y - a.y; const vx = c.x - b.x; const vy = c.y - b.y; const m = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    return m > 1e-9 && (ux * vx + uy * vy) / m < cosCut;
  };
  let d = `M${f((pts[0] as V2).x)} ${f((pts[0] as V2).y)}`;
  const last = close ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1); const p1 = at(i); const p2 = at(i + 1); const p3 = at(i + 2);
    const k1 = corner(i); const k2 = corner(i + 1);
    const c1x = k1 ? p1.x : p1.x + (p2.x - p0.x) / 6; const c1y = k1 ? p1.y : p1.y + (p2.y - p0.y) / 6; const c2x = k2 ? p2.x : p2.x - (p3.x - p1.x) / 6; const c2y = k2 ? p2.y : p2.y - (p3.y - p1.y) / 6;
    d += `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return close ? `${d}Z` : d;
}

/** Chemin SVG lissé (Catmull-Rom → Bézier cubique) d'une polyligne, fermé ou non. */
export function smoothPath(pts: V2[], close = false): string {
  const n = pts.length;
  if (n < 2) return '';
  const at = (i: number): V2 => (close ? (pts[((i % n) + n) % n] as V2) : (pts[clamp(i, 0, n - 1)] as V2));
  const f = (v: number): string => (Math.round(v * 100) / 100).toString();
  let d = `M${f((pts[0] as V2).x)} ${f((pts[0] as V2).y)}`;
  const last = close ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1); const p1 = at(i); const p2 = at(i + 1); const p3 = at(i + 2);
    d += `C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return close ? `${d}Z` : d;
}

/** Contour fermé d'une lame (gauche aller, droite retour). */
export const bladeOutline = (b: Blade): V2[] => [...b.left, ...[...b.right].reverse()];
