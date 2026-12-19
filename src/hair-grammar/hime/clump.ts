import { clamp, lerp, type P2 } from '../puff/kit';

/**
 * PAQUET DE MÈCHES (« clump ») : la primitive de la famille. Une mèche-masse n'est pas un trait : c'est un CHEMIN CENTRAL (Bézier cubique, tangentes données en degrés à la verticale)
 * et un PROFIL DE LARGEUR le long de ce chemin (racine qui s'évase, corps, effilement jusqu'à une pointe). Tout ce qu'on peint d'un paquet — contour d'encre, corps, lumière, ombre de pointe —
 * est une TRANCHE de ce même objet (`slice` : intervalle [u0, u1], échelle de largeur, décalage latéral) : changer le chemin ou le profil change tout, d'un seul geste (aucun calque figé).
 * Repère (s, t) de la tête, unité H ; t croît vers le bas.
 */
export interface Clump {
  readonly c: readonly P2[];       // points du chemin central (u de 0 à 1, n + 1 points)
  readonly w: readonly number[];   // largeur TOTALE en chaque point (H)
  readonly len: number;
}
export interface ClumpOpts {
  readonly root: P2; readonly tip: P2;
  readonly fanTop: number; readonly fanTip: number;   // ° à la verticale au départ et à la pointe (+ : vers la droite de l'image)
  readonly w0: number;                                  // largeur maximale (H)
  readonly wave?: number; readonly wavePhase?: number;  // ondulation latérale (H) et phase
  readonly uTaper?: number; readonly taperExp?: number; // début de l'effilement (fraction de la longueur) et exposant (1 = droit, > 1 = convexe)
  readonly tipW?: number;                               // passe 40 : largeur CONSERVÉE à la pointe (fraction de la largeur max, 0 = pointe franche, défaut) ; > 0 = bout COUPÉ (coupe franche aux ciseaux). Absent : mêmes octets qu'avant
  readonly tipShape?: number;                           // passe 41 : exposant p d'une SUPER-ELLIPSE pour le bout (largeur = (1 − x^p)^(1/p), x = progression dans la queue) : 2 = bout rond (quart de cercle), > 2 = bout carré aux angles adoucis ; absent = effilement des passes 30-40, mêmes octets
  readonly rootRamp?: number; readonly rootK?: number;  // fraction de longueur sur laquelle la racine s'évase ; largeur de départ (fraction de w0, 0,72 par défaut)
  readonly n?: number;
}
const smooth = (x: number): number => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const rad = (d: number): number => (d * Math.PI) / 180;

export function makeClump(o: ClumpOpts): Clump {
  const n = o.n ?? 20; const [rs, rt] = o.root; const [ts, tt] = o.tip; const L = Math.hypot(ts - rs, tt - rt);
  const d0: P2 = [Math.sin(rad(o.fanTop)), Math.cos(rad(o.fanTop))]; const d1: P2 = [Math.sin(rad(o.fanTip)), Math.cos(rad(o.fanTip))]; const k = 0.38 * L;
  const p1: P2 = [rs + k * d0[0], rt + k * d0[1]]; const p2: P2 = [ts - k * d1[0], tt - k * d1[1]];
  const bez = (u: number): P2 => { const a = (1 - u) ** 3; const b = 3 * u * (1 - u) ** 2; const c = 3 * u * u * (1 - u); const d = u ** 3; return [a * rs + b * p1[0] + c * p2[0] + d * ts, a * rt + b * p1[1] + c * p2[1] + d * tt]; };
  const uT = o.uTaper ?? 0.55; const ex = o.taperExp ?? 1.25; const ramp = o.rootRamp ?? 0.12; const c: P2[] = []; const w: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n; const p = bez(u); const wv = (o.wave ?? 0) * Math.sin((o.wavePhase ?? 0) + u * Math.PI * 2) * Math.sin(Math.PI * u) ** 0.8;
    c.push([p[0] + wv, p[1]]);
    const root = lerp(o.rootK ?? 0.72, 1, smooth(u / ramp)); const tap0 = u <= uT ? 1 : o.tipShape ? (1 - ((u - uT) / (1 - uT)) ** o.tipShape) ** (1 / o.tipShape) : (1 - ((u - uT) / (1 - uT)) ** ex); const tap = o.tipW ? o.tipW + (1 - o.tipW) * tap0 : tap0;
    w.push(Math.max(0, o.w0 * root * Math.max(0, tap)));
  }
  return { c, w, len: L };
}

/** Normale unitaire du chemin au point i (tangente centrée, tournée de +90°). */
function normal(cl: Clump, i: number): P2 {
  const a = cl.c[Math.max(0, i - 1)] as P2; const b = cl.c[Math.min(cl.c.length - 1, i + 1)] as P2; let tx = b[0] - a[0]; let ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m; return [-ty, tx];
}
/**
 * TRANCHE d'un paquet : contour fermé des points u0 ≤ u ≤ u1, largeur × `kw` − `inset` (retrait de chaque bord, H), centre décalé de `off` × (demi-largeur locale) vers +normale.
 * Rend [] si la tranche est dégénérée (moins de 3 points de largeur > 0.001). La pointe est conservée telle quelle (largeur 0 = pointe franche).
 */
export function slice(cl: Clump, u0 = 0, u1 = 1, kw = 1, off = 0, inset = 0): P2[] {
  const n = cl.c.length - 1; const i0 = Math.max(0, Math.floor(u0 * n)); const i1 = Math.min(n, Math.ceil(u1 * n)); const L: P2[] = []; const R: P2[] = [];
  for (let i = i0; i <= i1; i++) {
    const nm = normal(cl, i); const p = cl.c[i] as P2; const full = cl.w[i] as number; const h = Math.max(0, (full * kw) / 2 - inset); const cx = p[0] + nm[0] * off * (full / 2); const cy = p[1] + nm[1] * off * (full / 2);
    L.push([cx + nm[0] * h, cy + nm[1] * h]); R.push([cx - nm[0] * h, cy - nm[1] * h]);
  }
  if (L.length < 3 || (cl.w.slice(i0, i1 + 1).filter((x) => x * kw - 2 * inset > 0.001).length < 3)) return [];
  return [...L, ...R.reverse()];
}
/** Point du chemin central à la fraction u (interpolé). */
export function at(cl: Clump, u: number): P2 { const n = cl.c.length - 1; const f = clamp(u, 0, 1) * n; const i = Math.min(n - 1, Math.floor(f)); const a = cl.c[i] as P2; const b = cl.c[i + 1] as P2; return [lerp(a[0], b[0], f - i), lerp(a[1], b[1], f - i)]; }
/** Largeur (H) à la fraction u. */
export function widthAt(cl: Clump, u: number): number { const n = cl.w.length - 1; const f = clamp(u, 0, 1) * n; const i = Math.min(n - 1, Math.floor(f)); return lerp(cl.w[i] as number, cl.w[i + 1] as number, f - i); }
