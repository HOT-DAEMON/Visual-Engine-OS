import type { Ribbon } from '../ribbon';
import { clamp, lerp, type P2, type UV } from '../puff/kit';

/**
 * TRESSAGE À LENTILLES (passe 25, docs/HAIR-BRAID-FAMILY.md). Une tresse n'est pas un calque : c'est un AXE (courbe dans le repère de tête), un PROFIL DE LARGEUR le long de l'axe, et des LENTILLES posées par rangées.
 * Les règles viennent des bandes redressées de 09 (`scripts/hair-grammar/measure-braid.py`, `braid/refs.ts`) :
 *  - 2 rangées de lentilles pour une tresse à 3 brins (3 pour une tresse épaisse), les rangées décalées d'un DEMI-PAS ; pas = `rho` × largeur locale (mesuré 0,71-0,86) ;
 *  - lentille longue ≈ 0,95 × largeur, inclinée de ±`tilt` (mesuré 29,6° et 28,6°) sur l'axe, signe alterné d'une rangée à l'autre (V) ;
 *  - chaque lentille = 2 lignes de contour (ombre sous la lentille, bord clair), `strands` lignes de mèche qui convergent aux pointes, 1 reflet ; gris étalonnés sur le p10 / p50 / p90 mesurés.
 * Rien ici ne dépend du visage : tout est en (s, t), s = abscisse depuis l'axe du visage, t = 0 au sommet du crâne, 1 au menton (unité H), converti en (u, v) par `uv`.
 * (L'ancien `plait()` de `face/hair/ribbon.ts` : une seule rangée, inclinaison 0,8 rad = 46°, pas 0,95 w — conservé tel quel pour ne casser aucun hôte ; écart documenté.)
 */
export interface PlaitSpec {
  readonly w: number; readonly taper: number;                   // largeur du corps (H) ; largeur de la queue / corps
  readonly rho: number; readonly tiltDeg: number;               // pas / largeur ; inclinaison des lentilles (°)
  readonly rows: 1 | 2 | 3; readonly strands: number;              // rangées de lentilles ; lignes de mèche par lentille
  readonly rootShade: number; readonly tie: boolean;            // ombre de racine (0-1 de gris) ; élastique de pied
  readonly gray: { readonly contour: number; readonly fill: number; readonly light: number };   // 0-255
  readonly seed: number;
}
export interface Axis { readonly pts: readonly P2[]; readonly arc: readonly number[]; readonly total: number }
export interface Lens { readonly row: number; readonly k: number; readonly a: number; readonly c: P2; readonly d: P2; readonly n: P2; readonly half: number; readonly thick: number; readonly width: number }
export interface PlaitModel { readonly axis: Axis; readonly spec: PlaitSpec; readonly lenses: readonly Lens[]; readonly pitch: readonly number[] }

const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
const smooth = (x: number): number => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/** Axe à partir d'une polyligne (s, t) quelconque, rééchantillonné par abscisse curviligne en `n` segments. */
export function axisFromPolyline(raw: readonly P2[], n = 160): Axis {
  const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push((cum[i - 1] as number) + Math.hypot((raw[i] as P2)[0] - (raw[i - 1] as P2)[0], (raw[i] as P2)[1] - (raw[i - 1] as P2)[1]));
  const total = cum[cum.length - 1] as number; const pts: P2[] = []; const arc: number[] = []; let j = 0;
  for (let i = 0; i <= n; i++) { const a = (total * i) / n; while (j < cum.length - 2 && (cum[j + 1] as number) < a) j++; const f = (a - (cum[j] as number)) / (((cum[j + 1] as number) - (cum[j] as number)) || 1); const p = raw[j] as P2; const q = raw[j + 1] as P2; pts.push([lerp(p[0], q[0], f), lerp(p[1], q[1], f)]); arc.push(a); }
  return { pts, arc, total };
}
/** Axe d'une tresse pendante : de la racine (s0, t0) vers le bas sur `len` (H), dérive latérale `drift` (vers l'axe du visage pour sg = ±1, s0 signé) et ondulation `sway`. */
export function makeAxis(s0: number, t0: number, len: number, sg: 1 | -1, drift: number, sway: number, phase: number, n = 160): Axis {
  const raw: P2[] = []; for (let i = 0; i <= n * 3; i++) { const u = i / (n * 3); raw.push([s0 - sg * drift * u ** 1.3 + sway * Math.sin(2 * Math.PI * 1.3 * u + phase) * u ** 0.6, t0 + len * u]); }
  return axisFromPolyline(raw, n);
}
/** Point et tangente (unitaire) de l'axe à l'abscisse curviligne `a`. */
export function atArc(ax: Axis, a: number): { p: P2; T: P2 } {
  const n = ax.pts.length - 1; const i = clamp(Math.floor((a / ax.total) * n), 0, n - 1); const f = clamp((a - (ax.arc[i] as number)) / (((ax.arc[i + 1] as number) - (ax.arc[i] as number)) || 1), 0, 1);
  const p = ax.pts[i] as P2; const q = ax.pts[i + 1] as P2; const dx = q[0] - p[0]; const dy = q[1] - p[1]; const m = Math.hypot(dx, dy) || 1;
  return { p: [lerp(p[0], q[0], f), lerp(p[1], q[1], f)], T: [dx / m, dy / m] };
}
/** Largeur locale (H) : corps constant puis resserrement lisse vers la queue (`taper` = largeur de la queue / corps, mesuré 0,77-0,97). */
export const widthAt = (S: PlaitSpec, u: number): number => S.w * lerp(1, S.taper, smooth((u - 0.55) / 0.45));

export function plaitModel(ax: Axis, S: PlaitSpec): PlaitModel {
  const lenses: Lens[] = []; const pitch: number[] = []; const tail = 0.04 * ax.total;
  // positions des lentilles de la rangée 0 : pas = rho × largeur LOCALE (le pas suit le resserrement)
  const a0: number[] = []; for (let a = 0.02 * ax.total; a < ax.total - tail; ) { a0.push(a); a += Math.max(1e-3, S.rho * widthAt(S, a / ax.total)); }
  const rowGap = S.rows === 2 ? 0.5 : 0.36;   // écart entre rangées / largeur ; une natte collée (rows = 1) zigzague d'un demi-décalage
  for (let r = 0; r < S.rows; r++) {
    for (let k = 0; k < a0.length; k++) {
      const off = S.rows === 1 ? (k % 2 === 0 ? -0.18 : 0.18) : (r - (S.rows - 1) / 2) * rowGap;
      const next = a0[k + 1] ?? (a0[k] as number) + S.rho * widthAt(S, (a0[k] as number) / ax.total);
      const a = r % 2 === 0 ? (a0[k] as number) : ((a0[k] as number) + next) / 2;   // rangées impaires décalées d'un demi-pas
      if (a > ax.total - tail) continue;
      const u = a / ax.total; const w = widthAt(S, u); const { p, T } = atArc(ax, a); const N: P2 = [-T[1], T[0]];   // N : normale à l'axe (vers −s quand l'axe descend)
      const sgn = (S.rows === 1 ? k : r) % 2 === 0 ? 1 : -1; const th = (sgn * S.tiltDeg * Math.PI) / 180; const d: P2 = [T[0] * Math.cos(th) + N[0] * Math.sin(th), T[1] * Math.cos(th) + N[1] * Math.sin(th)];
      const n: P2 = [-d[1], d[0]]; const c: P2 = [p[0] + N[0] * off * w, p[1] + N[1] * off * w];
      lenses.push({ row: r, k, a, c, d, n, half: 0.5 * 0.95 * w, thick: 0.5 * (S.rows === 3 ? 0.44 : 0.58) * w, width: w });
    }
  }
  for (let k = 1; k < a0.length; k++) pitch.push((a0[k] as number) - (a0[k - 1] as number));
  return { axis: ax, spec: S, lenses, pitch };
}

/** Gris d'un point de lentille : f ∈ [−1, 1] position dans l'épaisseur (+ = bord clair), φ ∈ [0, 1] le long de la lentille, u position sur la tresse. */
function grayAt(S: PlaitSpec, f: number, phi: number, u: number): number {
  const G = S.gray; const hl = Math.exp(-(((f - 0.35) / 0.4) ** 2)) * Math.sin(Math.PI * phi) ** 1.2;   // reflet : bande claire au tiers haut de la lentille
  const under = Math.max(0, 1 - phi / 0.25) * 34;                                                       // la lentille passe sous sa voisine côté racine
  const side = (G.fill - G.contour) * 0.55 * smooth((0.2 - f) / 1.0);                                   // ombre propre côté bas
  const root = S.rootShade * 255 * (1 - smooth(u / 0.3));                                               // ombre de racine (occlusion du voisinage : mesuré −0,20 sur R1)
  return Math.round(clamp(G.fill + (G.light - G.fill) * 0.85 * hl - side - under - root, 25, 235));
}

/** Ruban le long d'une lentille à la fraction d'épaisseur f (−1 bord bas … +1 bord haut), de φ0 à φ1. Largeur de trait `lw` (H), amincie aux deux pointes. */
function strandOf(uv: UV, L: Lens, f: number, lw: number, phi0 = 0, phi1 = 1, n = 9): Ribbon {
  const pts: [number, number, number][] = []; const g: number[] = [];
  for (let i = 0; i <= n; i++) {
    const phi = lerp(phi0, phi1, i / n); const x = (2 * phi - 1) * L.half; const e = L.thick * Math.sin(Math.PI * phi) ** 0.8; const bow = 0.12 * L.thick * Math.sin(Math.PI * phi);
    const q: P2 = [L.c[0] + L.d[0] * x + L.n[0] * (f * e + bow), L.c[1] + L.d[1] * x + L.n[1] * (f * e + bow)]; const [uu, vv] = uv(q[0], q[1]);
    pts.push([r4(uu), r4(vv), r4(lw * (0.45 + 0.55 * Math.sin(Math.PI * phi) ** 0.5))]); g.push(0);   // le gris est posé par `plaitRibbons` (il dépend de la position sur la tresse)
  }
  return { id: 0, role: 'hair', p: pts, g };
}

/** Tous les rubans de la tresse : par lentille, contour bas, contour haut, `strands` mèches, un reflet ; plus l'élastique de pied et la houppe. Ids consécutifs à partir de `firstId`. */
/** Lisière continue d'une tresse (côté −1 ou +1) : ligne fine le long du bord, ce qui fait LIRE une natte collée comme une bande et non comme des taches. */
export function edgeRibbon(M: PlaitModel, uv: UV, id: number, side: 1 | -1): Ribbon {
  const pts: [number, number, number][] = []; const g: number[] = []; const n = 24;
  for (let i = 0; i <= n; i++) { const a = (M.axis.total * i) / n; const { p, T } = atArc(M.axis, a); const w = widthAt(M.spec, a / M.axis.total); const [uu, vv] = uv(p[0] + -T[1] * side * 0.5 * w * 0.96, p[1] + T[0] * side * 0.5 * w * 0.96); pts.push([r4(uu), r4(vv), 0.011]); g.push(Math.round(M.spec.gray.contour + 8)); }
  return { id, role: 'hair', p: pts, g };
}
/** Bande de fond d'une natte collée : un seul trait large le long de l'axe, un ton au-dessus de la calotte, sur lequel les lentilles se lisent comme un tressage (et non comme des taches). */
export function bandRibbon(M: PlaitModel, uv: UV, id: number): Ribbon {
  const pts: [number, number, number][] = []; const g: number[] = []; const n = 24;
  for (let i = 0; i <= n; i++) { const a = (M.axis.total * i) / n; const { p } = atArc(M.axis, a); const w = widthAt(M.spec, a / M.axis.total); const [uu, vv] = uv(p[0], p[1]); pts.push([r4(uu), r4(vv), r4(0.82 * w * Math.min(1, 0.55 + 4 * Math.min(i, n - i) / n))]); g.push(Math.round(M.spec.gray.fill - 6)); }
  return { id, role: 'hair', p: pts, g };
}
export function plaitRibbons(M: PlaitModel, uv: UV, firstId: number, lite = false): Ribbon[] {
  const S = M.spec; const out: Ribbon[] = lite ? [bandRibbon(M, uv, firstId)] : []; const add = (r: Ribbon, f: number, phi0: number, phi1: number, L: Lens, bias = 0): void => {
    const u = L.a / M.axis.total; out.push({ ...r, id: firstId + out.length, g: r.p.map((_, i) => Math.round(clamp(grayAt(S, f, lerp(phi0, phi1, i / (r.p.length - 1)), u) + bias, 25, 235))) });
  };
  const m = Math.max(1, S.strands);
  for (const L of M.lenses) {
    add(strandOf(uv, L, -1, 0.0145, 0, 1), -1, 0, 1, L, -12);                       // ombre sous la lentille
    if (lite) { add(strandOf(uv, L, 0.3, 0.0145, 0.1, 0.9, 7), 0.3, 0.1, 0.9, L, 4); continue; }   // natte collée : ombre + reflet seulement (nombre de rubans, limite de style : trait ≥ 1,2 px)
    add(strandOf(uv, L, 1, 0.0135, 0.04, 0.96), 1, 0.04, 0.96, L, -4);              // bord clair, légèrement marqué
    for (let j = 0; j < m; j++) { const f = m === 1 ? 0 : lerp(-0.62, 0.62, j / (m - 1)); add(strandOf(uv, L, f, 0.0155, 0.02, 0.98), f, 0.02, 0.98, L); }
    add(strandOf(uv, L, 0.38, 0.02, 0.22, 0.78, 7), 0.38, 0.22, 0.78, L, 6);       // reflet
  }
  if (lite) { out.push(edgeRibbon(M, uv, firstId + out.length, 1)); out.push(edgeRibbon(M, uv, firstId + out.length, -1)); }
  if (S.tie) {   // élastique de pied : anneau court perpendiculaire à l'axe, puis houppe de 3 brins
    const a = M.axis.total * 0.965; const { p, T } = atArc(M.axis, a); const N: P2 = [-T[1], T[0]]; const w = widthAt(S, a / M.axis.total) * 0.62; const mk = (pts: [number, number, number][], gr: number[]): void => { out.push({ id: firstId + out.length, role: 'hair', p: pts, g: gr }); };
    mk([-0.5, -0.17, 0.17, 0.5].map((x) => { const [uu, vv] = uv(p[0] + N[0] * x * w, p[1] + N[1] * x * w); return [r4(uu), r4(vv), 0.02] as [number, number, number]; }), [60, 40, 40, 60]);
    for (let j = -1; j <= 1; j++) { const pts: [number, number, number][] = []; const gr: number[] = []; for (let i = 0; i <= 6; i++) { const f = i / 6; const [uu, vv] = uv(p[0] + N[0] * (j * 0.16 * w + j * 0.1 * w * f) + T[0] * 0.05 * f, p[1] + N[1] * j * 0.16 * w + T[1] * (0.012 + 0.05 * f)); pts.push([r4(uu), r4(vv), r4(0.012 * (1 - 0.6 * f))]); gr.push(Math.round(lerp(S.gray.fill, S.gray.light, f))); } mk(pts, gr); }
  }
  return out;
}

/** Silhouette (anneau fermé, (s, t)) : bords à ±largeur/2 avec un festonnage au pas des lentilles ; `k` réduit la largeur autour de l'axe (bandes de ton) ; `dt` démarre plus bas. */
export function plaitBody(M: PlaitModel, k = 1, dt = 0): P2[] {
  const L: P2[] = []; const R: P2[] = []; const ax = M.axis; const n = ax.pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const a = ax.arc[i] as number; if (a < dt) continue; const u = a / ax.total; const w = widthAt(M.spec, u); const sc = 1 + 0.045 * Math.cos((2 * Math.PI * a) / Math.max(1e-3, M.spec.rho * w));
    const { p, T } = atArc(ax, a); const N: P2 = [-T[1], T[0]]; const tipK = a > ax.total * 0.97 ? 0.5 : 1;   // la pointe se resserre sur l'élastique
    L.push([p[0] - N[0] * 0.5 * w * sc * k * tipK, p[1] - N[1] * 0.5 * w * sc * k * tipK]); R.push([p[0] + N[0] * 0.5 * w * sc * k * tipK, p[1] + N[1] * 0.5 * w * sc * k * tipK]);
  }
  return [...L, ...R.reverse()];
}
