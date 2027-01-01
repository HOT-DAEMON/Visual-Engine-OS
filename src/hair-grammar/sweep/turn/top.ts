import { clamp, lerp, type P2 } from '../../puff/kit';
import { LQ } from '../../repr/palette-lacquer';
import type { SweepHairSpec } from '../spec';
import { clipBy, weld, type Vert } from './clip';
import { section, type Shell, type Side } from './space';
import type { Paint } from './turn';

/**
 * LA VUE DE DESSUS. Le dessin de face ne montre pas le sommet : en plongée on n'y voyait que les pièces de face et de dos empilées. Il est DESSINÉ ici, comme sur une planche de personnage : l'épi, la raie
 * jusqu'à la lisière, les mèches qui en partent (devant la raie de part et d'autre, derrière l'épi en étoile) et l'anneau de reflet déchiré autour de l'épi.
 * Plan de dessin `(x, z)` (vu d'en haut, z vers le front), posé sur l'enveloppe ; la couche n'apparaît qu'à mesure que le sommet se tourne vers le lecteur.
 */
export type TopVert = (at: P2, side: Side) => Vert;

const DEPTH = 0.2;
/** Les mèches du sommet débordent un peu son bord et se fondent dans les pièces de face et de dos : aucun disque posé. */
const SPILL = 1.22;

/** Le plan du sommet : point (x, z) vu d'en haut → point (s, t) du dessin, moitié avant ou arrière. */
function plan(shell: Shell, vert: TopVert) {
  const base = shell.top + DEPTH; const rim = section(shell, base, 1), back = section(shell, base, -1);
  /**
   * Point du plan vu d'en haut → point du dessin : le rayon (rapporté au bord du sommet) donne la hauteur, l'angle donne la place sur la section. La correspondance est continue et sans repli :
   * le diamètre z = 0 devient exactement le contour, et le centre l'apex.
   */
  const onShell = (x: number, z: number, side: Side): P2 => {
    const q = z >= 0 ? rim : back; const X = (x - q.c) / q.a, Z = z / q.b; const r = Math.hypot(X, Z);
    const t = shell.top + 0.002 + (DEPTH - 0.002) * Math.min(SPILL, r) ** 2; const at = section(shell, t, side);
    return [at.c + at.a * (r < 1e-6 ? 0 : X / r), t];
  };
  /** Ramène (x, z) dans le disque du sommet (facteur `r` du bord). */
  const inside = (x: number, z: number, r = SPILL - 0.01): P2 => { const q = z >= 0 ? rim : back; const e = Math.hypot((x - q.c) / q.a, z / q.b); return e > r ? [q.c + ((x - q.c) * r) / e, (z * r) / e] : [x, z]; };
  const paint = (rings: readonly (readonly P2[])[], keep?: (d: number) => number): P2[][] => weld(rings.flatMap((ring) => ([1, -1] as const).flatMap((side) => {
    // chaque moitié (avant / arrière) se découpe à z = 0, sur le contour même de l'enveloppe
    const half = clipBy(ring.map((p) => [p[0], p[1]]), (v) => side * v[1]!);
    if (half.length < 3) return [];
    const dense = half.flatMap((a, i) => { const b = half[(i + 1) % half.length]!; const n = Math.max(1, Math.ceil(Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) / 0.04)); return Array.from({ length: n }, (_, j) => [lerp(a[0]!, b[0]!, j / n), lerp(a[1]!, b[1]!, j / n)] as const); });
    let v: Vert[] = dense.map(([x, z]) => vert(onShell(x, z, side), side));
    v = clipBy(v, (p) => p[2]! + 0.1);
    if (keep && v.length >= 3) v = clipBy(v, (p) => keep(p[3]!));
    if (v.length < 3) return [];
    const out = v.map((p) => [p[0]!, p[1]!] as P2);
    let area = 0; for (let i = 0; i < out.length; i++) { const q = out[(i + 1) % out.length]!; area += out[i]![0] * q[1] - q[0] * out[i]![1]; }
    return [area < 0 ? out.reverse() : out];
  })));
  const disc = (r: number): P2[] => Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * 2 * Math.PI; const q = Math.sin(a) >= 0 ? rim : back; return [q.c + q.a * r * Math.cos(a), q.b * r * Math.sin(a)] as P2; });
  return { rim, back, onShell, inside, paint, disc };
}

/** BOUCHON DE CALOTTE : au sommet, face et dos peuvent laisser un jour minuscule (le trait de silhouette s'y lisait comme un point noir). Posé SOUS les pièces, il ne se voit que là. */
export function crownPlug(shell: Shell, vert: TopVert): Paint {
  const P = plan(shell, vert);
  return { kind: 'top-plug', group: 'base/body', polys: P.paint([P.disc(0.55)]), gray: LQ.lit - 6 };
}

export function topPaints(S: SweepHairSpec, shell: Shell, vert: TopVert, opacity: number): Paint[] {
  if (opacity <= 0) return [];
  const { rim, back, inside, paint, disc } = plan(shell, vert);
  /** Bord du sommet en POINTES de mèches, inégales : la calotte se raccorde aux longueurs comme des mèches qui se chevauchent. */
  const torn = (reach: number): P2[] => Array.from({ length: 168 }, (_, i) => { const a = (i / 168) * 2 * Math.PI; const q = Math.sin(a) >= 0 ? rim : back; const k = Math.floor(i / 7); const u = (i % 7) / 7; const tip = 1 - Math.abs(2 * u - 1); const r = 0.93 + reach * tip ** 2 * (0.5 + 0.5 * Math.abs(Math.sin(k * 2.7 + S.seed))); return [q.c + q.a * r * Math.cos(a), q.b * r * Math.sin(a)] as P2; });
  const part = -S.side * S.part; const eye: P2 = [part, -0.12];
  /** Mèche : courbe du plan, effilée aux deux bouts. */
  const stroke = (a: P2, c: P2, b: P2, width: number): P2[] => {
    const n = 14; const at = (k: number): P2 => [(1 - k) * (1 - k) * a[0] + 2 * k * (1 - k) * c[0] + k * k * b[0], (1 - k) * (1 - k) * a[1] + 2 * k * (1 - k) * c[1] + k * k * b[1]];
    const side = (s: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; const p = at(k), o = at(Math.max(0, k - 0.02)), q = at(Math.min(1, k + 0.02)); const m = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; const w = width * Math.sin(Math.PI * clamp(k, 0.04, 0.96)); return inside(p[0] - (s * w * (q[1] - o[1])) / m, p[1] + (s * w * (q[0] - o[0])) / m); });
    return [...side(1), ...side(-1).reverse()];
  };
  const wob = (i: number, f: number): number => Math.sin(i * f + S.seed);
  const dark: P2[][] = [], light: P2[][] = [], gold: P2[][] = [];
  // DERRIÈRE L'ÉPI : en étoile, avec un léger tour (les épis tournent tous dans le même sens)
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (1.02 + (0.96 * (i + 0.3 * wob(i, 2.1))) / 14); const end = inside(eye[0] + 1.2 * Math.cos(a + 0.22), eye[1] + 1.2 * Math.sin(a + 0.22));
    const mid: P2 = [(eye[0] + end[0]) / 2 + 0.07 * Math.sin(a), (eye[1] + end[1]) / 2 - 0.07 * Math.cos(a)];
    (i % 3 === 1 ? light : dark).push(stroke(eye, mid, end, i % 3 === 1 ? 0.02 : 0.006 + 0.003 * Math.abs(wob(i, 3.7))));
  }
  // DEVANT : elles partent de la raie vers les deux côtés ; côté balayé elles traversent tout le sommet
  for (const way of [-1, 1] as const) for (let i = 0; i < 9; i++) {
    const z = eye[1] + 0.02 + 0.052 * i; const from: P2 = [part + 0.012 * way, z];
    const swept = way === S.side; const end = inside(part + way * 1.3, z - (swept ? 0.2 : 0.1) - 0.04 * wob(i, 1.7));
    const mid: P2 = [lerp(from[0], end[0], 0.45), z + (swept ? 0.11 : 0.06) + 0.02 * wob(i, 2.9)];
    (i % 3 === 1 ? light : dark).push(stroke(from, mid, end, i % 3 === 1 ? (swept ? 0.028 : 0.018) : 0.0062 + 0.002 * Math.abs(wob(i, 5.1))));
    if (swept && i % 4 === 2) gold.push(stroke([lerp(from[0], mid[0], 0.6), z + 0.075], [mid[0] + way * 0.05, mid[1] + 0.01], [lerp(mid[0], end[0], 0.55), z + 0.02], 0.012));
  }
  // ANNEAU DE REFLET autour de l'épi, déchiré, ouvert sur la raie : en travers du flux, comme celui de la face
  const ring: P2[][] = []; const core: P2[][] = [];
  const arc = (list: P2[][], a0: number, a1: number, r: number, depth: number, teeth: number): void => {
    const n = teeth * 6; const at = (k: number, rr: number): P2 => { const a = lerp(a0, a1, k); return inside(eye[0] + rr * 1.15 * Math.cos(a), eye[1] + 0.05 + rr * Math.sin(a)); };
    const tooth = (i: number): number => (i % 3 === 1 ? 1 : i % 3 === 2 ? 0.35 : 0);
    const outer = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return at(k, r + depth * Math.sin(Math.PI * k) ** 0.6 + tooth(i) * depth * 0.9 * Math.abs(wob(i, 1.3))); });
    const under = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return at(k, r - depth * Math.sin(Math.PI * k) ** 0.6 - tooth(i + 1) * depth * 0.7 * Math.abs(wob(i, 2.3))); });
    list.push([...outer, ...under.reverse()]);
  };
  const toward = S.side > 0 ? 0 : Math.PI;   // côté balayé = côté éclairé
  arc(ring, toward - 1.35, toward + 1.15, 0.27, 0.028, 7); arc(ring, toward + Math.PI - 0.75, toward + Math.PI + 0.55, 0.25, 0.018, 4);
  arc(core, toward - 0.75, toward + 0.5, 0.27, 0.012, 3);
  const o = (k: number): number => k * opacity;
  return [
    { kind: 'top-base', group: 'base/body', polys: paint([torn(0.26)]), gray: LQ.lit - 6, opacity },
    { kind: 'top-shade', group: 'near/shade', polys: paint([torn(0.18)], (d) => 0.34 - d), gray: LQ.mid - 6, opacity: o(0.75) },
    { kind: 'top-light', group: 'far/light', polys: paint([disc(0.82)], (d) => d - 0.72), gray: LQ.lit + 14, opacity: o(0.7) },
    { kind: 'top-flow', group: 'far/light', polys: paint(light), gray: LQ.lit + 18, opacity: o(0.75) },
    { kind: 'top-flow', group: 'far/line', polys: paint(dark), gray: LQ.mid - 26, opacity },
    { kind: 'top-sheen', group: 'far/sheen', polys: paint(ring, (d) => d - 0.25), gray: LQ.halo, opacity: o(0.88) },
    { kind: 'top-sheen', group: 'far/sheen', polys: paint([...core, ...gold], (d) => d - 0.45), gray: LQ.core, opacity: o(0.85) },
    { kind: 'top-part', group: 'near/line', polys: paint([stroke(eye, [part - 0.012 * S.side, 0.12], inside(part, 1), 0.012)]), gray: LQ.deep, opacity },
  ];
}
