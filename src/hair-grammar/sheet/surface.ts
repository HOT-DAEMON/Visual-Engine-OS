import { bez, sample, type Cubic } from '../sweep/curves';
import { clamp, lerp, type P2 } from '../puff/kit';

/**
 * NAPPE CAPILLAIRE (passe 48, atlas 05 §3.2, §4.3, §8.3) : une grande surface tendue entre deux GUIDES (bord externe v = 0, bord interne v = 1), chacun fait du même nombre de cubiques.
 * `u` = abscisse le long du flux (partie entière = tronçon), `v` = travers. Tout le détail (mèches, ombres, reflets, pointes, plis) est exprimé en (u, v) : il suit donc la courbure de la nappe,
 * et changer un guide déplace tout le modelé avec lui (aucun calque figé). Primitive générique : aucune valeur propre à une coiffure ici. Repère (s, t) de la tête, unité H.
 */
export type Guide = readonly Cubic[];
export interface Sheet { readonly outer: Guide; readonly inner: Guide }

export function guideAt(g: Guide, u: number): P2 {
  const i = Math.min(g.length - 1, Math.max(0, Math.floor(u)));
  return bez(g[i] as Cubic, clamp(u - i, 0, 1));
}
export const guidePoints = (g: Guide, n = 18): P2[] => g.flatMap((c, i) => sample(c, n).slice(i ? 1 : 0));
export function onSheet(S: Sheet, u: number, v: number): P2 {
  const a = guideAt(S.outer, u); const b = guideAt(S.inner, u);
  return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)];
}
const fade = (k: number, p: number): number => Math.max(0, Math.sin(Math.PI * clamp(k, 0, 1))) ** p;

/** MÈCHE de surface : bande [va, vb] sur [u0, u1], EFFILÉE aux deux bouts (aucun bout carré) ; `keep` = bord de `v` vers lequel elle se referme (0 = va, 1 = vb). */
export function band(S: Sheet, u0: number, u1: number, va: number, vb: number, keep = 0.5, pow = 0.6, n = 30): P2[] {
  const L: P2[] = []; const R: P2[] = []; const pin = lerp(va, vb, keep);
  for (let i = 0; i <= n; i++) {
    const k = i / n; const u = lerp(u0, u1, k); const w = fade(k, pow);
    L.push(onSheet(S, u, lerp(pin, va, w))); R.push(onSheet(S, u, lerp(pin, vb, w)));
  }
  return [...L, ...R.slice(1, -1).reverse()];
}

/** PLI : trait effilé le long du flux `v(u)`, largeur en H (normale au trait), nul aux deux bouts ; `skew` < 1 porte le ventre vers la racine, > 1 vers la pointe. */
export function crease(S: Sheet, u0: number, u1: number, v: (k: number) => number, width: number, skew = 1, n = 28): P2[] {
  const pts: P2[] = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return onSheet(S, lerp(u0, u1, k), v(k)); });
  return stroke(pts, width, skew);
}
export function stroke(pts: readonly P2[], width: number, skew = 1): P2[] {
  const n = pts.length - 1; const L: P2[] = []; const R: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = pts[Math.max(0, i - 1)] as P2; const b = pts[Math.min(n, i + 1)] as P2; const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (width / 2) * fade((i / n) ** skew, 0.85); const p = pts[i] as P2;
    L.push([p[0] - ((b[1] - a[1]) / m) * h, p[1] + ((b[0] - a[0]) / m) * h]); R.push([p[0] + ((b[1] - a[1]) / m) * h, p[1] - ((b[0] - a[0]) / m) * h]);
  }
  return [...L, ...R.slice(1, -1).reverse()];
}

export interface TornSpec { readonly v0: number; readonly v1: number; readonly u: (k: number) => number; readonly depth: number; readonly teeth: number; readonly spike: number; /** élargit le MILIEU seulement (`sin²` : pente nulle aux bouts, les pointes restent effilées) ; 1 = sans effet */ readonly swell?: number }
/**
 * REFLET DÉCHIRÉ (réf. 05) : bande posée EN TRAVERS du flux (`u(k)` pour k = travers), dont les dents s'étirent LE LONG du flux, surtout vers la racine (− u), de longueurs inégales.
 * Rend l'anneau et les longueurs de dents (lues par la vérification de style).
 */
export function tornSheen(S: Sheet, T: TornSpec, g: () => number): { ring: P2[]; depths: number[] } {
  const back: P2[] = []; const front: P2[] = []; const depths: number[] = [];
  const taper = (k: number): number => fade(k, 0.8) * (1 + ((T.swell ?? 1) - 1) * Math.sin(Math.PI * clamp(k, 0, 1)) ** 2);
  // les dents occupent le milieu du travers : les deux BOUTS restent de longues pointes (un reflet coupé net se lit comme un rectangle collé)
  const span = (x: number): number => 0.09 + 0.78 * x;
  for (let i = 0; i < T.teeth; i++) {
    const a = span((i + 0.05 + 0.15 * g()) / T.teeth); const m = span((i + 0.35 + 0.3 * g()) / T.teeth); const b = span((i + 0.9 + 0.1 * g()) / T.teeth);
    const len = T.spike * (i % 2 ? 1.2 + 0.9 * g() : 0.3 + 0.4 * g()) * taper(m); depths.push(len);
    const at = (k: number, du: number): P2 => onSheet(S, Math.max(0, T.u(clamp(k, 0, 1)) + du), lerp(T.v0, T.v1, clamp(k, 0, 1)));
    back.push(at(a, -T.depth * taper(a)), at(m + 0.07, -T.depth * taper(m) - len), at(b, -T.depth * 0.45 * taper(b)));
    front.push(at(a, T.depth * 0.75 * taper(a)), at(m, T.depth * taper(m)), at(b, T.depth * 0.85 * taper(b)));
  }
  return { ring: [onSheet(S, T.u(0), T.v0), ...back, onSheet(S, T.u(1), T.v1), ...front.reverse()], depths };
}
