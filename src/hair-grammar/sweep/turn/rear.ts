import { clamp, lerp, type P2 } from '../../puff/kit';
import { band, crease, tornSheen, type Guide, type Sheet } from '../../sheet/surface';
import { LQ, PLUM } from '../../repr/palette-lacquer';
import type { Cubic } from '../curves';
import { BASE_STOPS, type Piece } from '../paint';
import type { SweepShape } from '../shape';
import type { SweepHairSpec } from '../spec';
import { smooth, type Shell } from './space';

/**
 * LE DOS. Le dessin de face ne contient pas ce qu'on voit de derrière : il est DESSINÉ ici, avec les mêmes outils (nappe, mèche, pli, reflet déchiré, paliers de gris) et la même enveloppe que la face, comme la vue
 * de dos d'une planche de personnage. Repère de la tête ; `far` = côté balayé.
 */
export interface Rear { readonly outline: P2[]; readonly pieces: Piece[]; readonly sheet: Sheet }

/** Courbe de Bézier passant par des points (Catmull-Rom) : un guide de nappe. */
function guide(p: readonly P2[]): Guide {
  const at = (i: number): P2 => p[clamp(i, 0, p.length - 1)]!;
  return p.slice(1).map((b, i): Cubic => { const a = p[i]!, o = at(i - 1), n = at(i + 2); return [a, [a[0] + (b[0] - o[0]) / 6, a[1] + (b[1] - o[1]) / 6], [b[0] - (n[0] - a[0]) / 6, b[1] - (n[1] - a[1]) / 6], b]; });
}

export function rearOf(S: SweepHairSpec, H: SweepShape, shell: Shell): Rear {
  const top = shell.top; const end = Math.min(shell.bottom, 1.5);
  const ts = [top + 0.004, top + 0.05, top + 0.16, 0.34, 0.6, 0.92, 1.22, end];
  const side = (f: (t: number) => number): P2[] => ts.map((t) => [f(t), t]);
  const sheet: Sheet = { outer: guide(side(shell.left)), inner: guide(side(shell.right)) };
  const down = Array.from({ length: 48 }, (_, i) => lerp(top + 0.002, Math.min(end, 1.08), (i / 47) ** 1.3));
  // bas en arc (pas de coupe droite) : les longueurs du dessin prennent le relais dessous
  const low = down[down.length - 1]!; const arc = Array.from({ length: 13 }, (_, i): P2 => { const k = i / 12; return [lerp(shell.left(low), shell.right(low), k), low + 0.14 * Math.sin(Math.PI * k)]; });
  const outline: P2[] = [...down.map((t): P2 => [shell.left(t), t]), ...arc.slice(1, -1), ...[...down].reverse().map((t): P2 => [shell.right(t), t])];
  const V = (v: number): number => (S.side > 0 ? v : 1 - v);   // v compté du côté de la raie (0) vers le côté balayé (1)
  const out: Piece[] = [];
  const g = ((): (() => number) => { let x = (S.seed * 2654435761) >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; })();
  const fall = (group: string, kind: string, u0: number, u1: number, a: number, b: number, stops: readonly (readonly [number, number, number?])[], keep = 0.5): void => { out.push({ kind, group, ring: band(sheet, u0, u1, V(a), V(b), keep, 0.5, 48), grad: { a: [0, 0], b: [0, end], stops } }); };
  // le corps de chaque nappe vu de dos (mêmes paliers que la base, donc invisible sans teinte) : un groupe teinté garde sa couleur derrière la tête
  const point = (t: number, v: number): P2 => [lerp(shell.left(t), shell.right(t), V(v)), t];
  // le corps du crâne s'efface sous la nuque : plus bas, ce sont les nappes elles-mêmes qui portent la couleur (aucune coupe droite)
  const span = S.length + S.crown; const off = (t: number): number => clamp((t + S.crown) / span, 0, 1);
  const base = (o: number): number => { let i = 1; while (i < BASE_STOPS.length - 1 && o > BASE_STOPS[i]![0]) i++; const p = BASE_STOPS[i - 1]!, q = BASE_STOPS[i]!; return lerp(p[1], q[1], clamp((o - p[0]) / (q[0] - p[0]), 0, 1)); };
  const fading = [...BASE_STOPS.map((q) => q[0]).filter((o) => o < off(0.66)), off(0.66), off(0.84), off(1.02)].map((o) => [o, base(o), 1 - smooth((o - off(0.66)) / (off(1.02) - off(0.66)))] as const);
  for (const [group, va, vb] of [['near/body', 0, 0.34], ['far/body', 0.34, 1]] as const) out.push({ kind: 'rear-body', group, ring: [...down.map((t) => point(t, va)), ...[...down].reverse().map((t) => point(t, vb))], grad: { a: [0, -S.crown], b: [0, S.length], stops: fading } });
  // ombre du côté de la raie, grand plan clair du côté balayé, retour sombre à la nuque : PEU de surfaces, larges
  fall('near/shade', 'rear-shade', 0.5, 7, 0.02, 0.34, [[0, LQ.lit - 24, 0], [0.2, LQ.deep + 40, 0.75], [0.7, LQ.deep + 22, 0.9], [1, PLUM, 0.9]]);
  fall('far/light', 'rear-light', 0.8, 6.6, 0.56, 0.86, [[0, LQ.halo, 0.3], [0.35, LQ.lit + 12, 0.75], [0.75, LQ.lit + 6, 0.45], [1, LQ.lit, 0]]);
  fall('far/light', 'rear-light', 1.6, 6.2, 0.36, 0.46, [[0, LQ.lit + 14, 0], [0.45, LQ.lit + 8, 0.6], [1, LQ.lit, 0]]);
  fall('far/shade', 'rear-turn', 0.8, 7, 0.9, 1, [[0, LQ.lit - 24, 0], [0.4, LQ.lit - 22, 0.75], [1, PLUM, 0.9]], 1);
  out.push({ kind: 'rear-nape', group: 'back/shade', ring: band(sheet, 3.6, 7, 0.14, 0.86, 0.5, 0.8), grad: { a: [0, 0.8], b: [0, end], stops: [[0, LQ.deep + 26, 0], [0.55, LQ.deep + 26, 0.6], [1, LQ.deep + 8, 0.75]] } });
  // lignes de force : de la couronne (côté raie) jusqu'aux longueurs, elles s'écartent comme les pointes
  const root = V(0.34);
  for (let i = 0; i < 6; i++) {
    const to = 0.08 + 0.17 * i + 0.06 * (g() - 0.5); const bow = 0.05 * (g() - 0.5);
    out.push({ kind: 'rear-flow', group: to < 0.34 ? 'near/line' : 'far/line', ring: crease(sheet, 0.35 + 0.9 * g(), 5.2 + 1.6 * g(), (k) => lerp(root, V(to), smooth(Math.min(1, k * 1.8))) + bow * Math.sin(Math.PI * k), 0.0062 + 0.003 * g(), 1, 48), gray: i % 2 ? LQ.mid - 26 : LQ.mid });
  }
  // épi de la couronne : courts traits qui naissent au même point et s'ouvrent (la raie s'y termine)
  for (let i = 0; i < 4; i++) out.push({ kind: 'rear-whorl', group: 'far/line', ring: crease(sheet, 0.45, 1.5 + 0.3 * g(), (k) => root + (i - 1.5) * 0.11 * k + 0.02 * Math.sin(Math.PI * k), 0.0058, 0.8), gray: LQ.deep });
  // reflet de calotte : EN TRAVERS du flux, il suit la courbure du crâne (anneau anisotrope), déchiré comme celui de face
  const ring = (k: number): number => 2.05 - 0.55 * Math.sin(Math.PI * k);
  const main = tornSheen(sheet, { v0: 0.1, v1: 0.9, u: ring, depth: S.shine * 2.1, teeth: S.teeth + 2, spike: 0.22 }, g);
  const core = tornSheen(sheet, { v0: V(0.5) - 0.1, v1: V(0.5) + 0.3, u: (k) => ring(lerp(0.4, 0.8, k)) - 0.02, depth: S.shine * 0.9, teeth: S.teeth, spike: 0.12 }, g);
  out.push({ kind: 'halo', group: 'far/sheen', ring: main.ring, gray: LQ.halo, opacity: 0.8 }, { kind: 'core', group: 'far/sheen', ring: core.ring, gray: LQ.core, opacity: 0.85 });
  for (const v of [0.3, 0.66]) out.push({ kind: 'slit', group: 'far/light', ring: crease(sheet, 1.2, 2.4, (k) => V(v) + 0.03 * k, 0.008, 0.9), gray: LQ.lit });
  for (const [a, b] of [[0.004, 0.05], [0.95, 0.996]] as const) out.push({ kind: 'rim', group: (a < 0.5) === (S.side > 0) ? 'near/sheen' : 'far/sheen', ring: band(sheet, 0.3, 5, a, b, 0.5, 0.4, 40), grad: { a: [0, 0], b: [0, 1.2], stops: [[0, LQ.halo, 0.7], [0.6, LQ.halo, 0.4], [1, LQ.lit, 0]] } });
  // les mèches de l'ourlet sont celles de la masse arrière ; vues de dehors elles sont ÉCLAIRÉES
  for (const q of H.backShade) if (q.kind.startsWith('back-lock') || q.kind === 'back-pli') {
    const lit = (x: number): number => (x <= LQ.abyss ? x : Math.min(LQ.lit, x + 34));
    out.push({ ...q, ...(q.gray !== undefined ? { gray: lit(q.gray) } : {}), ...(q.grad ? { grad: { ...q.grad, stops: q.grad.stops.map(([o, x, a]) => [o, lit(x), a] as const) } } : {}) });
  }
  return { outline, pieces: out, sheet };
}
