import { clamp, type P2 } from '../../puff/kit';
import { LQ } from '../../repr/palette-lacquer';
import { stroke, tornSheen, type Guide, type Sheet } from '../../sheet/surface';
import type { Cubic } from '../curves';
import { BASE_STOPS, type Piece } from '../paint';
import type { SweepHairSpec } from '../spec';
import { clipBy } from './clip';
import { section, smooth, type Shell, type Side } from './space';

/**
 * LE CÔTÉ. De face, les flancs du volume sont vus par la tranche : le dessin n'y porte rien. Ils sont donc DESSINÉS ici avec la même grammaire (flux long, plan clair, plan d'ombre, anneau de reflet déchiré).
 *
 * Repère du côté : `(x, t)` où `x` est l'écart à la LIGNE DE PROFIL (là où la face et le dos se rejoignent), compté vers l'arrière. Une pièce la traverse d'un seul trait, puis est coupée en sa moitié de FACE
 * (`x ≤ 0`) et sa moitié de DOS (`x ≥ 0`), posées sur la même enveloppe : sans cela, chaque moitié s'arrêtait près du profil et laissait une bande vide au milieu de la vue de côté.
 * `x` est la PROFONDEUR cachée : vu de profil, le côté apparaît exactement comme il est dessiné ici (`u = √(1 − (x/b)²)` sur l'ellipse de la section).
 */
export interface SidePieces { readonly front: Piece[]; readonly back: Piece[] }


/** `seen` : part du flanc découverte (0 de face, 1 de profil). */
export function sidePieces(S: SweepHairSpec, shell: Shell, seen = 1): SidePieces {
  // l'ourlet ne se fond pas en transparence (ses pointes dépassent de la masse : des fantômes sur le papier) : il POUSSE, en largeur et en longueur
  const grow = smooth((seen - 0.35) / 0.65);
  const front: Piece[] = [], back: Piece[] = [];
  const g = ((): (() => number) => { let x = (S.seed * 1103515245 + 12345) >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; })();
  const top = shell.top; const end = Math.min(shell.bottom, 1.45);
  const place = (e: number, side: Side) => (p: P2): P2 => { const t = p[1]; const q = section(shell, t, side); const k = Math.min(0.97, Math.abs(p[0]) / q.b); return [q.c + q.a * e * Math.sqrt(1 - k * k), t]; };
  const put = (e: number, q: Omit<Piece, 'ring'>, ring: readonly P2[]): void => {
    for (const [list, dir] of [[front, -1], [back, 1]] as const) { const half = clipBy(ring, (v) => dir * v[0]!); if (half.length >= 3) list.push({ ...q, ring: half.map((v): P2 => [v[0]!, v[1]!]), map: place(e, dir < 0 ? 1 : -1) }); }
  };
  const path = (t0: number, t1: number, x: (k: number) => number, n = 36): P2[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [x(k), t0 + (t1 - t0) * k]; });
  /** Plan effilé : ligne médiane `x(k)`, demi-largeur qui s'annule aux deux bouts. */
  const leaf = (t0: number, t1: number, x: (k: number) => number, half: number, p = 0.6): P2[] => {
    const w = (k: number): number => half * Math.max(0, Math.sin(Math.PI * clamp(k, 0, 1))) ** p;
    return [...path(t0, t1, (k) => x(k) - w(k)), ...path(t0, t1, (k) => x(k) + w(k)).reverse()];
  };
  for (const e of [-1, 1]) {
    const lit = e === S.side; const mass = lit ? 'far' : 'near';
    // corps : la ligne de profil porte la couleur de sa nappe (mêmes paliers que la base, donc invisible sans teinte)
    put(e, { kind: 'side-body', group: `${mass}/body`, grad: { a: [0, -S.crown], b: [0, S.length], stops: BASE_STOPS } }, leaf(top + 0.012, Math.min(end, 1.2), () => 0, 0.06, 0.3));
    // ombre propre : tout l'arrière du flanc, sous une lisière en S qui suit la chute (un grand plan, pas un fuseau posé au milieu)
    const edge = (k: number): number => 0.04 + 0.13 * k * k * (3 - 2 * k) + 0.045 * Math.sin(Math.PI * 1.8 * k) * (1 - 0.4 * k);
    put(e, { kind: 'side-shade', group: `${mass}/shade`, grad: { a: [0, 0.18], b: [0, end], stops: [[0, LQ.lit - 26, 0], [0.24, LQ.deep + 34, lit ? 0.62 : 0.78], [0.7, LQ.deep + 20, 0.8], [1, LQ.deep, 0.6]] } },
      [...path(0.18, end - 0.02, edge), ...path(0.18, end - 0.02, (k) => edge(k) + 0.34 * Math.sin(Math.PI * clamp(0.06 + 0.9 * k, 0, 1)) ** 0.5).reverse()]);
    // ombre sous l'oreille : sépare la masse de la mâchoire
    put(e, { kind: 'side-shade', group: `${mass}/shade`, grad: { a: [0, 0.55], b: [0, 1.25], stops: [[0, LQ.deep + 30, 0], [0.4, LQ.deep + 24, lit ? 0.55 : 0.7], [1, LQ.deep + 10, 0]] } },
      leaf(0.56, Math.min(end, 1.22), (k) => -0.09 + 0.06 * k, 0.05, 0.8));
    // MÈCHES du flanc : rubans en S à deux valeurs (dos clair, liseré d'ombre), qui partent de devant et s'en vont vers l'arrière
    for (let i = 0; i < 3; i++) {
      const x0 = -0.13 + 0.085 * i + 0.02 * (g() - 0.5); const drift = 0.09 + 0.04 * g(); const t0 = top + 0.16 + 0.17 * i + 0.05 * g(); const t1 = Math.min(end - 0.02, t0 + 0.72 + 0.14 * g());
      const x = (k: number): number => x0 + drift * k * k * (3 - 2 * k) + 0.03 * Math.sin(Math.PI * 2 * k + i);
      put(e, { kind: 'side-lock', group: `${mass}/shade`, gray: LQ.deep + 26, opacity: 0.85 }, leaf(t0 + 0.05, t1, (k) => x(k) + 0.022, 0.024, 0.75));
      put(e, { kind: 'side-lock', group: `${mass}/body`, grad: { a: [0, t0], b: [0, t1], stops: [[0, LQ.lit - 6, 0], [0.3, i === 1 ? LQ.lit + 16 : LQ.lit + 8, 1], [0.66, LQ.lit - 14, 1], [1, LQ.mid - 14, 0.9]] } }, leaf(t0, t1, x, 0.027, 0.7));
    }
    // plan clair : de la couronne, devant la ligne de profil, il glisse sur le galbe du crâne puis se perd
    put(e, { kind: 'side-light', group: `${mass}/light`, grad: { a: [0, top], b: [0, 1], stops: [[0, LQ.halo, 0.2], [0.3, LQ.halo, lit ? 0.62 : 0.34], [0.72, LQ.lit + 10, lit ? 0.3 : 0.16], [1, LQ.lit, 0]] } },
      leaf(top + 0.04, 0.86 + 0.08 * g(), (k) => -0.04 - 0.07 * Math.sin(Math.PI * k), 0.075));
    // retour de lumière bas, derrière : la longueur tourne et reprend le jour
    put(e, { kind: 'side-light', group: `${mass}/light`, grad: { a: [0, 0.7], b: [0, end], stops: [[0, LQ.lit + 8, 0], [0.45, LQ.lit + 14, lit ? 0.7 : 0.45], [1, LQ.lit - 8, 0]] } },
      leaf(0.74 + 0.06 * g(), end - 0.1, (k) => 0.22 + 0.06 * Math.sin(Math.PI * k), 0.042, 0.8));
    // OURLET : les longueurs descendent jusqu'en bas en mèches effilées, à des hauteurs inégales. Sans lui, le bas du profil n'était fait que des pointes de face et de dos vues par la tranche : des marches coupées droit
    for (let i = 0; i < 4; i++) {
      const x0 = -0.11 + 0.075 * i + 0.02 * (g() - 0.5); const t0 = 0.72 + 0.16 * g(); const t1 = Math.min(shell.bottom - 0.02, t0 + 0.6 + 0.14 * ((i * 3) % 4) + 0.08 * g()); const curl = (i % 2 ? 1 : -1) * (0.035 + 0.025 * g());
      if (t1 - t0 < 0.3) continue;
      const x = (k: number): number => x0 + 0.05 * k * k + curl * k ** 3; const low = t0 + (t1 - t0) * (0.35 + 0.65 * grow);
      /** Mèche pendante : naît en pointe sous le flanc, pleine passé le milieu, finit en pointe (deux bouts fins : aucun bord droit à la naissance). */
      const tail = (half: number, shift: number): P2[] => { const w = (k: number): number => grow * half * Math.max(0, Math.sin(Math.PI * clamp(k, 0, 1) ** 0.8)) ** 0.75; return [...path(t0, low, (k) => x(k) + shift - w(k)), ...path(t0, low, (k) => x(k) + shift + w(k)).reverse()]; };
      if (grow <= 0.05) continue;
      put(e, { kind: 'side-hem', group: `${mass}/shade`, grad: { a: [0, t0], b: [0, low], stops: [[0, LQ.deep + 22, 0], [0.34, LQ.deep + 22, 1], [1, LQ.deep + 10, 1]] } }, tail(0.062, 0.018));
      put(e, { kind: 'side-hem', group: `${mass}/body`, grad: { a: [0, t0], b: [0, low], stops: [[0, LQ.lit - 14, 0], [0.34, LQ.lit - 8, 1], [0.6, LQ.lit - 18, 1], [1, LQ.mid - 20, 1]] } }, tail(0.052, 0));
      if (i % 2 === 0) put(e, { kind: 'side-hem', group: `${mass}/light`, gray: LQ.lit + 14, opacity: lit ? 0.75 : 0.45 }, stroke(path(t0 + 0.14, low - 0.12, (k) => x(0.2 + 0.65 * k) - 0.014), 0.014 * grow, 0.9));
    }
    // lignes de force : elles naissent vers l'avant, traversent la ligne de profil et s'en vont vers l'arrière, en S
    for (let i = 0; i < 6; i++) {
      const x0 = -0.18 + 0.06 * i + 0.02 * (g() - 0.5); const drift = 0.08 + 0.07 * g(); const bow = 0.012 + 0.008 * g();
      const t0 = top + 0.06 + 0.2 * g() + 0.05 * i; const t1 = end - 0.03 - 0.24 * g();
      const x = (k: number): number => x0 + drift * k * k * (3 - 2 * k) + bow * Math.sin(Math.PI * 1.7 * k);
      put(e, { kind: 'side-flow', group: `${mass}/line`, gray: i % 3 === 1 ? LQ.mid : LQ.mid - 26 }, stroke(path(t0, t1, x), 0.0062 + 0.002 * g(), 0.85));
      if (i % 3 === 2) put(e, { kind: 'side-light', group: `${mass}/light`, gray: LQ.lit + 14, opacity: lit ? 0.75 : 0.45 }, stroke(path(t0 + 0.12, t1 - 0.14, (k) => x(k) - 0.018), 0.012, 0.9));
    }
    // anneau de reflet : en travers du flux, continu d'une moitié à l'autre, déchiré comme ceux de la face et du dos
    const ts = [top + 0.004, top + 0.05, top + 0.16, 0.34, 0.6];
    const guide = (x: number): Guide => { const p = ts.map((t, i): P2 => [x * (0.4 + 0.6 * Math.min(1, i / 2)), t]); return p.slice(1).map((b, i): Cubic => { const a = p[i]!, o = p[Math.max(0, i - 1)]!, n = p[Math.min(p.length - 1, i + 2)]!; return [a, [a[0] + (b[0] - o[0]) / 6, a[1] + (b[1] - o[1]) / 6], [b[0] - (n[0] - a[0]) / 6, b[1] - (n[1] - a[1]) / 6], b]; }); };
    const sheet: Sheet = { outer: guide(-0.21), inner: guide(0.27) };
    const main = tornSheen(sheet, { v0: 0.04, v1: 0.96, u: (k) => 2.42 - 0.56 * Math.sin(Math.PI * k), depth: S.shine * 1.7, teeth: 5, spike: 0.2 }, g);
    put(e, { kind: 'halo', group: `${mass}/sheen`, gray: LQ.halo, opacity: lit ? 0.82 : 0.5 }, main.ring);
    if (lit) put(e, { kind: 'core', group: `${mass}/sheen`, gray: LQ.core, opacity: 0.82 }, tornSheen(sheet, { v0: 0.24, v1: 0.72, u: (k) => 2.0 - 0.14 * Math.sin(Math.PI * k), depth: S.shine * 0.7, teeth: 3, spike: 0.12 }, g).ring);
  }
  return { front, back };
}
