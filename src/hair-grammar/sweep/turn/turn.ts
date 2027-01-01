import { clamp, type P2 } from '../../puff/kit';
import { LQ, PLUM } from '../../repr/palette-lacquer';
import { inset } from '../curves';
import { BASE_STOPS, type Grad, type Piece } from '../paint';
import { lineWeight } from '../profile';
import type { SweepShape } from '../shape';
import type { SweepHairSpec } from '../spec';
import { cells, clipBy, weld, type Vert } from './clip';
import { hungOf, place } from './hang';
import { rearOf } from './rear';
import { scalpPaints, type See } from './scalp';
import { sidePieces } from './side';
import { crownPlug, topPaints } from './top';
import { islands, pinholes } from './tidy';
import { headClearance, hiddenByShoulders, mannequin } from './mannequin';
import { UNDER, underPaints } from './under';
import { apply, applyT, cameraMatrix, headMatrix, HEAD_CENTRE, isRest, normalAt, section, screenOf, shellOf, smooth, type HeadPose, type M3, type Shell, type Side, type V3 } from './space';

/**
 * LE DESSIN TOURNÉ. Les pièces du dessin 2D (mêmes formes, mêmes paliers, mêmes dégradés) sont déplacées par la profondeur cachée ; ce qui passe derrière est découpé à la limite du visible et montre son envers.
 * Sans rotation, les anneaux d'origine sont rendus tels quels. Rien n'est repeint dans un autre style : la seule valeur ajoutée est l'ombre de rotation (dosée à zéro de face).
 */
export interface Paint { readonly kind: string; readonly polys: P2[][]; readonly gray?: number; readonly grad?: Grad; readonly ink?: boolean; readonly opacity?: number; readonly clip?: P2[][]; readonly stroke?: number; /** clé de teinte (`repr/palette-tint.ts`) : la même qu'au repos, pour que la couleur d'un groupe le suive à tout angle */ readonly group?: string }
export interface Turned { readonly back: Paint[]; readonly front: Paint[] }

const STEP = 0.045;
export { screenOf };
/** Lumière fixe du monde (du côté balayé, haute, devant) : celle que le dessin de face porte déjà. */
const lightOf = (side: 1 | -1): V3 => { const v: V3 = [0.45 * side, -0.55, 0.7]; const m = Math.hypot(...v); return [v[0] / m, v[1] / m, v[2] / m]; };
const HIGHLIGHT = new Set(['halo', 'core', 'slit', 'wave-light']);
const SETTLED = new Set(['halo', 'core', 'halo-second', 'side-shade', 'turn-shade', 'rear-turn', 'part-shade']);

interface Ctx { readonly shell: Shell; readonly R: M3; readonly C: M3; readonly lag: M3; readonly pivot: V3; readonly pose: HeadPose; readonly L: V3; readonly memo: Map<string, Vert>;
  /** Hauteur de dessin au-dessus de laquelle la face avant est cachée par le crâne (sommet tourné à l'opposé du lecteur). */
  readonly cut: number;
  /** 0 debout, 1 renversée (voir `hungOf`). */
  readonly hung: number;
  /** Voir `headClearance` ; `occlude` : la moitié arrière est découpée là où la tête passe devant. */
  readonly clear: (p: V3) => number; occlude: boolean;
  /** Écart dynamique (monde) d'un point dessiné : `runtime/sweep-source.ts`. Absent = la retombée calculée. */
  readonly disp: Disp | undefined }

export type Disp = (at: P2, side: Side) => V3;
const shifted = <T extends { readonly p: V3 }>(P: T, d: V3 | undefined): T => (d ? { ...P, p: [P.p[0] + d[0], P.p[1] + d[1], P.p[2] + d[2]] as V3 } : P);
/** Plus grand écart dynamique relevé sur le contour (dose le trait de silhouette d'une tête presque de face). */
const stir = (disp: Disp | undefined, ring: readonly P2[]): number => (disp ? ring.reduce((m, at) => Math.max(m, Math.hypot(...disp(at, 1))), 0) : 0);

/** Sommet : [x écran, y écran, orientation (>0 visible), lumière reçue]. */
function vert(c: Ctx, at: P2, side: Side): Vert {
  const key = `${side} ${at[0].toFixed(4)} ${at[1].toFixed(4)}`; let v = c.memo.get(key);
  if (!v) {
    const P = shifted(place(c.shell, at, side, c.R, c.lag, c.pivot), c.disp?.(at, side)); const n0 = normalAt(c.shell, at, side); const n = P.turn(n0);
    const s = screenOf(c.pose, P.p); const view = apply(c.C, n);
    const D = c.pose.persp; const facing = D ? (view[0] * -(s.x - c.pivot[0]) + view[1] * -(s.y - c.pivot[1]) + view[2] * (D - s.z)) / D : view[2];
    const d = n[0] * c.L[0] + n[1] * c.L[1] + n[2] * c.L[2];
    c.memo.set(key, (v = [s.x, s.y, facing, d, side < 0 ? c.clear(P.p) : 1]));
  }
  return v;
}

const area = (p: readonly P2[]): number => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]!; a += p[i]![0] * q[1] - q[0] * p[i]![1]; } return a / 2; };
const oriented = (p: P2[]): P2[] => (area(p) < 0 ? p.reverse() : p);
/** Morceaux d'un anneau, déplacés ; `show` +1 : ce qui se voit de dehors ; −1 : ce qui se voit de dedans. `keep` filtre en plus sur la lumière. */
function moved(c: Ctx, ring: readonly P2[], side: Side, show: 1 | -1, keep?: (d: number) => number, shift?: (p: P2) => P2, slack?: number, map?: (p: P2) => P2): P2[][] {
  const out: P2[][] = [];
  for (const cell of cells(shift ? ring.map(shift) : ring, STEP)) {
    // le SOMMET tourné à l'opposé (menton très levé, contre-plongée) est derrière le crâne : la face avant ne le repeint pas par-dessus (il dessinait un bandeau sous la tête). Le fond sombre, lui, reste.
    const shown = c.cut > -1 && (slack ?? 0) < 1 ? clipBy(cell.map((p) => [p[0], p[1]]), (v) => v[1]! - c.cut).map((v) => [v[0]!, v[1]!] as P2) : cell;
    if (shown.length < 3) continue;
    let poly: Vert[] = shown.map((at) => vert(c, map ? map(at) : at, side));
    // la face déborde un peu la limite (davantage renversée, où le raccord calotte-chute tourne vite) ; l'ENVERS la recouvre largement, sinon un fil de trait se lisait entre les deux, en travers des pointes
    poly = clipBy(poly, (v) => show * v[2]! + (show < 0 ? 0.04 + 0.25 * c.hung : slack ?? (side > 0 ? 0.05 : -0.02) - 0.25 * c.hung));
    if (side < 0 && c.occlude && poly.length >= 3) poly = clipBy(poly, (v) => v[4]!);
    if (keep && poly.length >= 3) poly = clipBy(poly, (v) => keep(v[3]!));
    if (poly.length >= 3) { const q = poly.map((v) => [v[0]!, v[1]!] as P2); if (Math.abs(area(q)) > 1.5e-5) out.push(oriented(q)); }
  }
  return weld(out);
}

/**
 * Le dégradé SUIT LA SURFACE déformée : chaque palier est un point de la pièce, déplacé comme elle, puis reporté sur la corde de l'axe déplacé. Là où la mèche se raccourcit (perspective, repli de la pesanteur) les paliers se
 * resserrent ; là où elle s'étale ils s'écartent. Des points intermédiaires suivent la courbure de l'axe. À rotation nulle les paliers retombent à leur place.
 */
function movedGrad(c: Ctx, g: Grad, ring: readonly P2[], side: Side, map?: (p: P2) => P2): Grad {
  const s = g.real ? 0 : ring.reduce((a, p) => a + p[0], 0) / ring.length;
  const at = (o: number): P2 => { const p: P2 = [s + g.a[0] + (g.b[0] - g.a[0]) * o, g.a[1] + (g.b[1] - g.a[1]) * o]; const v = vert(c, map ? map(p) : p, side); return [v[0]!, v[1]!]; };
  const head = at(0), tail = at(1);
  // AXE REPLIÉ : tête renversée, le haut de la pièce remonte avec la calotte puis la longueur redescend par-dessus. L'axe part alors du PLI (le point le plus en arrière), sinon tous les paliers
  // du haut s'écrasent au même endroit et le dégradé devient une coupe nette.
  const probe = [1, 2, 3, 4, 5].map((i) => at(i / 6));
  const back = (p: readonly number[]): number => ((p[0]! - head[0]!) * (tail[0]! - head[0]!) + (p[1]! - head[1]!) * (tail[1]! - head[1]!)) / (Math.hypot(tail[0]! - head[0]!, tail[1]! - head[1]!) || 1);
  let fold = -1, deepest = -0.06; probe.forEach((p, i) => { const d = back(p); if (d < deepest) { deepest = d; fold = i; } });
  const a = fold < 0 ? head : probe[fold]!, b = tail, from = fold < 0 ? 0 : (fold + 1) / 6;
  const dx = b[0]! - a[0]!, dy = b[1]! - a[1]!; const len2 = dx * dx + dy * dy;
  if (len2 < 0.0009) return { ...g, a: [a[0]!, a[1]! - 0.02], b: [a[0]!, a[1]! + 0.02] };
  const value = (o: number): readonly [number, number] => {
    let i = 1; while (i < g.stops.length - 1 && o > g.stops[i]![0]) i++; const p = g.stops[i - 1]!, q = g.stops[i]!; const t = clamp((o - p[0]) / (q[0] - p[0] || 1), 0, 1);
    return [p[1] === PLUM || q[1] === PLUM ? (t < 0.5 ? p[1] : q[1]) : Math.round((p[1] + (q[1] - p[1]) * t) * 10) / 10, Math.round(((p[2] ?? 1) + ((q[2] ?? 1) - (p[2] ?? 1)) * t) * 1000) / 1000];
  };
  // le PRUNE est une couleur à part (pas un palier de la rampe) : aucun point intermédiaire dans un intervalle qui le touche
  const plum = (o: number): boolean => g.stops.some((q, i) => i > 0 && o > g.stops[i - 1]![0] && o < q[0] && (q[1] === PLUM || g.stops[i - 1]![1] === PLUM));
  const offsets = [...new Set([...g.stops.map((q) => q[0]), ...[1, 2, 3, 4, 5].map((i) => i / 6).filter((o) => o > g.stops[0]![0] && o < g.stops[g.stops.length - 1]![0] && !plum(o))])].sort((x, y) => x - y);
  let last = 0;
  // au pli, la pièce reprend la valeur de son premier palier et ne rejoint les suivantes qu'un peu plus loin (un quart de l'axe) : elle naît en douceur
  const stops = [...(fold < 0 ? [] : [[0, ...value(g.stops[0]![0])] as const]), ...offsets.filter((o) => fold < 0 || o > from).map((o) => { const p = at(o); last = Math.max(last, clamp(((p[0]! - a[0]!) * dx + (p[1]! - a[1]!) * dy) / len2, 0, 1)); const [gray, op] = value(o); return [last, gray, op] as const; }).filter((q) => fold < 0 || q[0] >= 0.25)];
  return { a: [a[0]!, a[1]!], b: [b[0]!, b[1]!], stops };
}

/**
 * Le reflet suit la LUMIÈRE ET LE REGARD : il se tient où la normale regarde le demi-vecteur (lumière fixe du monde + direction de la caméra), ramené dans le repère de la tête. Il glisse sur la nappe en lacet,
 * le long du flux en tangage, des deux façons en roulis. Nul de face. Une seule règle pour les trois axes et la caméra.
 */
export function sheenShift(c: { readonly R: M3; readonly C: M3; readonly L: V3 }): { readonly across: number; readonly along: number } {
  const half = (v: V3): V3 => { const h: V3 = [c.L[0] + v[0], c.L[1] + v[1], c.L[2] + v[2]]; const m = Math.hypot(...h) || 1; return [h[0] / m, h[1] / m, h[2] / m]; };
  const rest = half([0, 0, 1]); const now = applyT(c.R, half(applyT(c.C, [0, 0, 1])));
  const az = (h: V3): number => Math.atan2(h[0], h[2]); const el = (h: V3): number => Math.asin(clamp(-h[1], -1, 1));
  // près de la verticale l'azimut n'a plus de sens : le glissement latéral s'éteint avec la composante horizontale
  return { across: Math.sin(az(now) - az(rest)) * Math.min(1, Math.hypot(now[0], now[2]) / Math.hypot(rest[0], rest[2])), along: -Math.sin(el(now) - el(rest)) };
}
function slide(c: Ctx, side: Side): (p: P2) => P2 {
  const { across, along } = sheenShift(c);
  return (p) => { const q = section(c.shell, p[1], side); const u = (p[0] - q.c) / q.a; if (Math.abs(u) >= 1) return p; const phi = clamp(Math.asin(u) + side * 0.55 * across, -1.5, 1.5); return [q.c + q.a * Math.sin(phi), p[1] + 0.1 * along * smooth((0.9 - p[1]) / 0.5)]; };
}

/** FLANCS et CALOTTE du volume : deux bandes collées au contour (u de ±0,7 à un rien au-delà de ±1, où la profondeur est exactement nulle). Peintes sous tout, elles ferment la jointure entre la face et le dos à tout angle. */
function flanks(shell: Shell, end: number): P2[][] {
  const n = Math.ceil((end - shell.top) / 0.02); const ts = Array.from({ length: n + 1 }, (_, i) => shell.top + 0.001 + ((end - shell.top) * i) / n);
  const cap = ts.filter((t) => t <= 0.13); const edge = (t: number, u: number): P2 => { const q = section(shell, t, 1); return [q.c + q.a * u, t]; };
  return [[...cap.map((t) => edge(t, -1.012)), ...[...cap].reverse().map((t) => edge(t, 1.012))], ...[-1, 1].map((e) => { const at = (t: number, u: number): P2 => { const q = section(shell, t, 1); return [q.c + q.a * u * e, t]; }; return [...ts.map((t) => at(t, 1.012)), ...[...ts].reverse().map((t) => at(t, 0.7))]; })];
}
/** Écart d'angle (rad → degrés, replié sur 0..180) entre la pose vue et la vue dans laquelle une pièce a été dessinée. */
const away = (deg: number): number => Math.abs(((((deg + 180) % 360) + 360) % 360) - 180);

export function turnSweep(S: SweepHairSpec, H: SweepShape, pose: HeadPose, lagPose: HeadPose = pose, disp?: Disp): Turned {
  const rest = isRest(pose) && isRest(lagPose) && !disp;
  const shell = shellOf([H.ring, H.backSilhouette]); const rear = rearOf(S, H, shell);
  const R = headMatrix(pose), C = cameraMatrix(pose);
  const hidden = smooth((-apply(C, apply(R, [0, -1, 0]))[2] - 0.5) / 0.35);
  const c: Ctx = { shell, R, C, lag: headMatrix(lagPose), pivot: pose.pivot ?? HEAD_CENTRE, pose, L: lightOf(S.side), memo: new Map(), cut: hidden > 0 ? -0.2 + 0.36 * hidden : -2, hung: hungOf(R), clear: headClearance(pose), occlude: false, disp };
  const base = inset(H.ring, lineWeight(S.side));
  const baseGrad: Grad = { a: [0, -S.crown], b: [0, S.length], stops: BASE_STOPS };
  // `amount` dose ce qui n'existe que tête tournée ; une chevelure agitée de face reçoit un peu de trait de silhouette
  const amount = Math.max(smooth((Math.abs(pose.yaw ?? 0) + Math.abs(pose.pitch ?? 0) + Math.abs(pose.roll ?? 0) + Math.abs(pose.elevation ?? 0) + Math.abs(pose.azimuth ?? 0)) / 14), 0.35 * smooth(stir(disp, H.ring) / 0.05));

  const turned = (pose.yaw ?? 0) - (pose.azimuth ?? 0);
  // les LISERÉS appartiennent au contour de la vue où ils ont été dessinés : dès que ce contour passe au milieu, ils s'éteignent
  const faded = (q: Piece, side: Side): Piece => (q.kind.startsWith('rim') ? { ...q, opacity: (q.opacity ?? 1) * (1 - smooth(away(turned + (side > 0 ? 0 : 180)) / 35)) } : q);
  const one = (q0: Piece, side: Side, show: 1 | -1, clip?: readonly P2[] | readonly (readonly P2[])[]): Paint => {
    const q = rest ? q0 : faded(q0, side);
    const clips = !clip ? [] : (typeof (clip[0] as P2)[0] === 'number' ? [clip as readonly P2[]] : (clip as readonly (readonly P2[])[]));
    const tag = q.group ? { group: q.group } : {};
    if (rest) return { kind: q.kind, ...tag, polys: [q.ring], gray: q.gray, grad: q.grad, ink: q.ink, opacity: q.opacity, ...(clips.length ? { clip: clips as P2[][] } : {}) };
    // les deux moitiés d'une pièce de flanc (`map`) se rejoignent à la ligne de profil, là où la face est vue par la tranche : sans jeu, un liseré dentelé les sépare
    const polys = q.map ? moved(c, q.ring, side, show, undefined, undefined, 0.16, q.map) : moved(c, q.ring, side, show, undefined, HIGHLIGHT.has(q.kind) ? slide(c, side) : undefined);
    return { kind: q.kind, ...tag, polys, gray: q.gray, ink: q.ink, opacity: q.opacity,
      ...(q.grad ? { grad: movedGrad(c, q.grad, q.ring, side, q.map) } : {}), ...(clips.length ? { clip: clips.flatMap((r) => moved(c, r, side, show)) } : {}) };
  };
  const inked = (ring: readonly P2[], side: Side): Paint => (rest ? { kind: 'ink', polys: [ring as P2[]], ink: true } : { kind: 'ink', polys: moved(c, ring, side, 1), ink: true });

  // ── derrière la tête : ce qu'on voit de L'INTÉRIEUR ──
  const back: Paint[] = [];
  // L'INTÉRIEUR du volume : les deux moitiés de chaque masse, les deux faces (`slack` large), sous la tête et sous tout. Vue de dessous ou tête renversée, on regarde DANS la chevelure : un fond sombre, jamais le papier
  if (!rest) {
    const lining: Paint[] = ([[H.ring, 1], [H.ring, -1], [rear.outline, -1], ...H.flicks.map((f) => [f, 1] as const)] as const).map(([r, side]) => ({ kind: 'lining', polys: moved(c, r, side, 1, undefined, undefined, 10), group: 'back/shade', gray: LQ.deep + 14 }));
    // TOUS les traits d'abord, puis tous les aplats : seul le bord du volume reste tracé (tracés un à un, les contours se croisaient dans le fond sombre, en dentelle noire le long de la joue)
    back.push(...lining.map((q) => ({ ...q, stroke: 0.008 * amount })), ...lining);
  }
  back.push(one({ kind: 'backing', group: 'back/body', ring: H.backing, gray: LQ.abyss }, -1, -1));
  for (const q of H.backShade) back.push(one(q, -1, -1, q.kind === 'back-ink' ? undefined : H.backSilhouette));

  // ── devant : la face dessinée, et le dos quand on le voit ──
  const face: Paint[] = [];
  for (const r of H.flicks) face.push(rest ? inked(r, 1) : one({ kind: 'flick-base', group: 'flick/body', ring: r, gray: LQ.mid - 18 }, 1, 1));
  for (const q of H.under) face.push(one(q, 1, 1, H.flicks[q.own as number]));
  // tournée, la masse n'a plus d'encre PLEINE sous ses aplats : le trait vient de la passe de silhouette (sinon il se lirait comme une couture au milieu)
  face.push(...(rest ? [inked(H.ring, 1)] : []), one({ kind: 'base', group: 'base/body', ring: rest ? base : H.ring, grad: baseGrad }, 1, 1, H.ring));
  for (const q of H.pieces) {
    const skin = q.kind === 'cast';   // ombre sur la PEAU : elle n'a de sens que tête presque de face
    if (skin && amount >= 1) continue;
    face.push(one(skin ? { ...q, opacity: (q.opacity ?? 1) * (1 - amount) } : q, 1, 1, q.free ? undefined : H.ring));
  }
  // RENVERSÉE, la chevelure qui retombe passe par-dessus la calotte : les reflets et les grands plans d'ombre, peints pour une chute debout, s'effacent (empilés en transparence ils brouillaient la masse)
  const calm = 1 - 0.75 * c.hung;
  const settle = (q: Paint): Paint => (calm < 1 && SETTLED.has(q.kind) ? { ...q, opacity: (q.opacity ?? 1) * calm, ...(q.grad ? { grad: { ...q.grad, stops: q.grad.stops.map(([o, x, a]) => [o, x, (a ?? 1) * calm] as const) } } : {}) } : q);
  const whole = [rear.outline, H.ring];
  const shade = (list: Paint[], ring: readonly P2[], side: Side): void => {
    // OMBRE DE ROTATION : la lumière du monde sur la normale courante (la même des deux côtés de la jointure : pas de marche), dosée depuis zéro à partir de la face
    list.push({ kind: 'turn-shade', polys: moved(c, ring, side, 1, (d) => -d + 0.02), gray: LQ.abyss, opacity: 0.22 * amount }, { kind: 'turn-shade', polys: moved(c, ring, side, 1, (d) => -d - 0.32), gray: LQ.abyss, opacity: 0.22 * amount });
  };
  // LES CÔTÉS : ils n'apparaissent qu'à mesure qu'on les découvre
  const seen = smooth(Math.abs(Math.sin((turned * Math.PI) / 180)) * 1.25 - 0.25);
  const fade = (q: Piece): Piece => ({ ...q, opacity: (q.opacity ?? 1) * seen, ...(q.grad ? { grad: { ...q.grad, stops: q.grad.stops.map(([o, x, a]) => [o, x, (a ?? 1) * seen] as const) } } : {}) });
  const solidSide = (q: Piece): Piece => (q.kind === 'side-body' || q.kind === 'side-hem' ? q : fade(q));   // la nappe et l'ourlet restent pleins
  const lateral = !rest && seen > 0.01 ? sidePieces(S, shell, seen) : undefined;
  // LE DOS = l'enveloppe en haut, puis les longueurs de la face vues de derrière (mêmes pointes) et la masse arrière
  const backHalf = (): Paint[] => {
    c.occlude = true; const list: Paint[] = [];
    for (const r of [rear.outline, H.ring, H.backSilhouette]) list.push(one({ kind: 'rear-base', group: 'back/body', ring: r, grad: baseGrad }, -1, 1));
    // les corps des deux nappes continuent derrière : mêmes paliers que la base (invisibles sans teinte), la couleur d'un groupe ne s'interrompt pas
    for (const q of H.pieces) if (q.kind === 'body') list.push(one(q, -1, 1, whole));
    for (const q of rear.pieces) list.push(one(q, -1, 1, q.kind.startsWith('back-') ? H.backSilhouette : whole));
    // le corps de la ligne de profil ne s'efface pas : c'est la couleur de la nappe
    if (lateral) for (const q of lateral.back) list.push(one(solidSide(q), -1, 1));
    shade(list, H.ring, -1);
    c.occlude = false; return list;
  };
  let behind: Paint[] = [];
  if (!rest) {
    // découpée PAR la tête : la moitié arrière ne passe jamais sur le visage (là où elle est retirée, le mannequin couvre le fond sombre : aucun jour)
    behind = backHalf();
    if (lateral) for (const q of lateral.front) face.push(one(solidSide(q), 1, 1));   // sans découpe : dans l'enveloppe par construction (un contour projeté, vu par la tranche, se dentelle)
    shade(face, H.ring, 1);
  }
  // le côté que la caméra regarde le plus est peint en dernier
  const toward = apply(c.C, apply(c.R, [0, 0, 1]))[2];
  const front = (toward >= 0 ? [...behind, ...face] : [...face, ...behind]).map(settle);
  // TRAIT de silhouette à tout angle : les masses sont tracées d'abord, sous TOUTES les pièces ; seul ce qui déborde reste visible, jamais la couture entre face et dos
  if (rest) return { back, front };
  const sides = flanks(shell, Math.min(shell.bottom, 1.3));
  // les bandes de flanc portent la teinte de leur nappe (`sides` : calotte, gauche, droite)
  const flankGroup = (i: number): string => (i === 0 ? 'base/body' : `${(i === 1 ? -1 : 1) === S.side ? 'far' : 'near'}/body`);
  c.occlude = true;   // la bande de flanc ARRIÈRE aussi passe derrière la tête
  const under: Paint[] = ([1, -1] as const).flatMap((side) => sides.map((r, i) => one({ kind: 'flank', group: flankGroup(i), ring: r, grad: baseGrad }, side, 1)));
  c.occlude = false;
  const line: Paint[] = [...front.filter((q) => q.kind === 'rear-base' || q.kind === 'base' || q.kind === 'flick-base'), ...under].map((q) => ({ kind: 'outline', polys: q.polys.filter((p) => Math.abs(area(p)) > 0.002), ink: true, stroke: 0.01 * amount }));   // pas de trait autour d'une boucle minuscule (un point noir au sommet)
  // sous tout le reste : le crâne porte ses racines à tout angle (tête renversée comprise)
  // MENTON LEVÉ, la NUQUE passe derrière les épaules : le cuir chevelu, peint devant le mannequin, ne doit pas transparaître sur le vêtement (un « collier » rouge)
  const hidden2 = hiddenByShoulders(pose);
  const see: See = (p, n) => { const r = apply(c.R, [p[0] - c.pivot[0], p[1] - c.pivot[1], p[2] - c.pivot[2]]); const sc = screenOf(pose, [r[0] + c.pivot[0], r[1] + c.pivot[1], r[2] + c.pivot[2]]); const m = apply(c.R, n); const view = apply(c.C, m); const D = pose.persp; const facing = D ? (view[0] * -(sc.x - c.pivot[0]) + view[1] * -(sc.y - c.pivot[1]) + view[2] * (D - sc.z)) / D : view[2]; return [sc.x, sc.y, p[1] > 0.55 && hidden2(sc) ? -1 : facing, m[0] * c.L[0] + m[1] * c.L[1] + m[2] * c.L[2]]; };
  // PLONGÉE : quand le sommet se tourne vers le lecteur, sa propre vue (épi, raie, anneau) prend le pas sur les pièces de face et de dos vues par la tranche
  const above = smooth((apply(c.C, apply(c.R, [0, -1, 0]))[2] - 0.62) / 0.16);
  // CONTRE-PLONGÉE FORTE : la caméra passe sous le personnage, la retombée se présente par ses pointes — on CHANGE DE DESSIN (vue dessinée à part)
  if (!rest && apply(c.C, [0, 1, 0])[2] > UNDER) {
    const hang = (at: P2, side: Side) => { const P = shifted(place(c.shell, at, side, c.R, c.lag, c.pivot), c.disp?.(at, side)); const s = screenOf(pose, P.p); return { x: s.x, y: s.y, p: P.p }; };
    return underPaints(S, shell, hang);
  }
  const scalp = scalpPaints(see, S.side, amount);
  // Le trait posé DEVANT ne sert que sur la tête et les épaules. Ailleurs il est tracé sous l'envers : une limite de découpe dans la masse (pointes vues par-dessous) y est recouverte par la chevelure de
  // derrière, au lieu de barrer les mèches d'un trait d'encre ; contre le papier, le trait reste.
  const skin = mannequin(pose).filter((m) => m.fill !== 'none').map((m) => oriented([...m.ring]));
  back.unshift(...line);
  const all = [...line.map((q) => ({ ...q, clip: skin })), ...under, crownPlug(shell, (at, side) => vert(c, at, side)), ...front, ...topPaints(S, shell, (at, side) => vert(c, at, side), above)];
  // les miettes détachées sont effacées (le cuir chevelu, lui, tient au crâne)
  const solid = (list: Paint[]): P2[][] => list.filter((q) => !q.clip).flatMap((q) => q.polys);
  const found = islands(solid(all), solid(back), skin);
  const tidy = (list: Paint[]): Paint[] => (found.small ? list.map((q) => ({ ...q, polys: q.polys.filter((p) => !found.isScrap(p)) })) : list);
  // les petits jours sont rebouchés à la couleur du fond : par-dessus les TRAITS de l'envers (qui les cernaient), sous ses aplats
  const holes = pinholes([...solid(tidy(back)), ...solid(tidy(all)), ...skin]);
  const patch: Paint[] = holes.length ? [{ kind: 'pinhole', group: 'back/shade', polys: holes, gray: LQ.deep + 14 }] : [];
  const behindAll = tidy(back); behindAll.splice(behindAll.findIndex((q) => q.kind === 'lining' && !q.stroke), 0, ...patch);
  return { back: behindAll, front: [...scalp, ...tidy(all)] };
}
