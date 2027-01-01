import { clamp, lerp, type P2 } from '../../puff/kit';
import { apply, applyT, lift, mul, smooth, section, transpose, type M3, type Shell, type Side, type V3 } from './space';

/**
 * CE QUI PEND. Au-dessus de la hauteur d'attache la chevelure est portée par le crâne : elle tourne avec lui. Dessous, elle est LIBRE : sa direction est ramenée vers le bas du monde (gravité), d'autant plus
 * qu'on s'éloigne de l'attache, et elle suit la rotation avec retard (inertie : `lag` est la pose en retard, calculée par `motion.ts`).
 */
export const SUPPORT = 0.62;
const FLEX = 0.3;
/** Épaisseur gardée par la retombée couchée (part de la largeur avalée par l'axe de chute qui se rouvre à l'horizontale). */
const BODY = 0.85;
/** Part de la demi-largeur gardée, pliée, au passage de la vrille. */
const FOLD = 0.8;
/** Tête couchée : hauteur d'attache moyenne, étagement d'un côté à l'autre, décollement des bords à la vrille (unités de tête). */
const COUCHED = 0.36;
const STAGGER = 0.3;
const SPLAY = 0.12;
/** Face ou nuque tournée vers le sol : hauteur où la moitié du dessous se décroche du crâne (unités de tête). */
const UNDER = 0.3;
const DOWN: V3 = [0, 1, 0];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const m = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
/** Rotation de Rodrigues de v autour de l'axe unitaire k. */
function spin(v: V3, k: V3, a: number): V3 {
  const c = Math.cos(a), s = Math.sin(a), x = cross(k, v), d = dot(k, v) * (1 - c);
  return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
}

const TRAIL = 0.75;
/** Fraction `w` de l'écart entre la pose retardée et la pose présente, en axe-angle (borné : une chevelure ne fait pas l'hélicoptère). */
function trail(R: M3, lag: M3, w: number): { axis: V3; angle: number } | undefined {
  const D = mul(lag, transpose(R)); const angle = Math.acos(clamp((D[0]! + D[4]! + D[8]! - 1) / 2, -1, 1));
  if (angle < 1e-4 || w <= 0) return undefined;
  const axis = unit([D[7]! - D[5]!, D[2]! - D[6]!, D[3]! - D[1]!]);
  return { axis, angle: Math.min(angle, 1.3) * w };
}

/**
 * Sortie d'un disque unité depuis un centre DÉCALÉ `o` (à l'intérieur) : le point `q` pris dedans est poussé le long de la demi-droite o→q jusqu'au bord. Sur le bord rien ne bouge (continu).
 */
function exit(q: readonly number[], o: readonly number[]): number[] {
  const d = q.map((v, i) => v - o[i]!); const A = d.reduce((a, v) => a + v * v, 0); if (A < 1e-9) return o.map((v, i) => (i === o.length - 1 ? -Math.sign(v) : 0));
  const B = d.reduce((a, v, i) => a + v * o[i]!, 0), K = o.reduce((a, v) => a + v * v, 0) - 1; const t = (-B + Math.sqrt(B * B - A * K)) / A;
  return o.map((v, i) => v + t * d[i]!);
}
/** Décalage du centre de sortie (part du rayon) : la moitié arrière sort par l'arrière, la moitié avant par l'avant. */
const AWAY = 0.7;
/**
 * Le crâne et le cou, pour que rien ne les traverse (repère de la tête). Poussés depuis le CENTRE de la tête, deux fils voisins passant de part et d'autre partaient à l'opposé : un morceau de nappe se
 * tendait d'un bord à l'autre du crâne (grand disque rouge sur le visage, menton levé et roulis).
 */
function outsideHead(p: V3, side: Side): V3 {
  const c: V3 = [0, 0.47, -0.02], r: V3 = [0.34, 0.47, 0.38];
  const q: V3 = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]];
  if (Math.hypot(q[0], q[1], q[2]) < 1) { const e = exit(q, [0, 0, -side * AWAY]); return [c[0] + e[0]! * r[0], c[1] + e[1]! * r[1], c[2] + e[2]! * r[2]]; }
  if (p[1] > 0.9 && p[1] < 1.3) { const n = [p[0] / 0.17, (p[2] + 0.05) / 0.17]; if (Math.hypot(n[0]!, n[1]!) < 1) { const e = exit(n, [0, -side * AWAY]); return [e[0]! * 0.17, p[1], e[1]! * 0.17 - 0.05]; } }
  return p;
}

export interface Placed { readonly p: V3; readonly turn: (n: V3) => V3 }

/** 0 = tête debout ou couchée sur le côté, 1 = renversée : la chevelure ne repose plus sur le crâne, elle pend. */
export const hungOf = (R: M3): number => smooth((Math.acos(clamp(dot(unit(apply(R, DOWN)), DOWN), -1, 1)) - 1.2) / 1.5);

/** Position, après rotation R de la tête autour du pivot, du point dessiné (s, t) de la moitié `side`. */
export function place(S: Shell, at: P2, side: Side, R: M3, lag: M3, pivot: V3): Placed {
  const rest = lift(S, at, side);
  const move = (m: M3, v: V3): V3 => { const r = apply(m, [v[0] - pivot[0], v[1] - pivot[1], v[2] - pivot[2]]); return [r[0] + pivot[0], r[1] + pivot[1], r[2] + pivot[2]]; };
  // hauteur d'attache : basse au milieu (les cheveux plaquent jusqu'à la nuque), plus haute sur les côtés ; tête renversée, la retombée dessine un arc et non une règle
  // tête RENVERSÉE : la chevelure ne repose plus sur le crâne, elle pend de ses racines — l'attache remonte vers la calotte (de face, debout ou couchée sur le côté, rien ne change)
  const ref = section(S, SUPPORT, side); const e = clamp((at[0] - ref.c) / ref.a, -1, 1); const hung = hungOf(R);
  // TÊTE COUCHÉE sur le côté : avec une attache commune, les fils tombaient tous dans le même plan et la nappe se réduisait à un ruban. Les attaches s'ÉTAGENT d'un côté à l'autre (`e`), le sens s'échangeant
  // passé le quart de tour (`flip`, vers 115° : plus tôt, la nappe se pinçait net entre 90° et 100°) ; à la vrille (vers 100-115°)
  // les bords se décollent plus haut que le milieu : un écart PAIR ne s’annule pas quand les colonnes se croisent. Réservé à la tête couchée dont le visage reste de face
  // (`lying`, éteint vers 37° de lacet ou de tangage) : au-delà, il allongeait la retombée hors cadre et couvrait le visage.
  const g = applyT(R, DOWN); const flip = 2 * smooth((-0.295 - g[1]) / 0.25) - 1; const twist = Math.exp(-(((g[1] + 0.3) / 0.2) ** 2));
  const couched = COUCHED + STAGGER * e * g[0] * flip - SPLAY * twist * (2 * e * e - 1); const lying = g[0] * g[0] * smooth((apply(R, [0, 0, 1])[2] - 0.8) / 0.2);
  // SOUS LE CRÂNE (visage vers le ciel ou vers le sol) : la moitié tournée vers le bas ne repose sur rien, elle tombe dès la calotte. Avec l'attache commune, tous ses fils lâchaient à la même latitude :
  // vue de profil, la tête couchée portait un nœud et une queue. Les bords (`e` = ±1), partagés entre les deux moitiés, gardent leur attache (rien ne se déchire) ; nul tant que la face fait moins de 30° avec l'horizontale. Réservé aux têtes tournées de côté (comme un
  // animateur redessine pour la caméra) : de face, il découvrait sous le menton le revers de la nappe en une grande langue sombre.
  const under = smooth((side * g[2] - 0.5) / 0.45) * (1 - e * e) * smooth((Math.abs(apply(R, [1, 0, 0])[2]) - 0.5) / 0.45);
  const sup = lerp(lerp(lerp(SUPPORT + 0.1 - 0.22 * e * e, 0.2 + 0.1 * e * e, hung), couched, lying), UNDER, under);
  const run = at[1] - sup;
  if (run <= 0) return { p: move(R, rest), turn: (n) => apply(R, n) };
  // le fil de CE point : sous la même abscisse à la hauteur d'attache (continu en s : aucune pièce ne s'étire), l'évasement restant en décalage latéral
  const s0 = section(S, sup, side); const x0 = clamp(at[0], s0.c - s0.a, s0.c + s0.a); const u = (x0 - s0.c) / s0.a; const root = lift(S, [x0, sup], side);
  const d = unit(apply(R, DOWN)); const cos = clamp(dot(d, DOWN), -1, 1);
  // La mèche quitte la direction d'attache `d` pour rejoindre le bas en passant par un point MILIEU (courbe sur la sphère) : à tête droite c'est le plus court chemin, à tête renversée elle contourne le crâne
  // par l'EXTÉRIEUR (jamais à travers). Deux axes de rotation mélangés pouvaient s'annuler entre 120° et 150° et la mèche sautait en boucle : un point milieu, lui, ne s'annule jamais.
  const out = apply(R, unit([u, 0, side * Math.sqrt(1 - u * u)])); const aside = unit([out[0], 0, out[2]]); const beta = 0.7 * smooth((-cos - 0.2) / 0.8);
  const mid = unit([d[0] + beta * aside[0], d[1] + 1 + beta * aside[1], d[2] + beta * aside[2]]);
  const toward = (w: number): V3 => unit([0, 1, 2].map((i) => (1 - w) * (1 - w) * d[i]! + 2 * w * (1 - w) * mid[i]! + w * w * DOWN[i]!) as unknown as V3);
  const full = Math.acos(cos);
  // plus la tête est renversée, plus la mèche se couche tôt : une chevelure lourde ne tient pas en l'air
  const flex = FLEX * (1 - 0.85 * smooth(full / Math.PI)); const knee = 0.08 * (1 - 0.6 * smooth(full / Math.PI));
  const weight = (r: number): number => 0.97 * (1 - Math.exp(-r / flex)) * smooth(r / knee);
  // l'AXE de la mèche se plie comme une corde (la hauteur suit la courbe) ; la FORME autour de l'axe (largeur, profondeur) est transportée telle quelle : aucune pièce ne se déchire
  let p: V3 = move(R, root); const n = Math.max(4, Math.ceil(run / 0.06)); const step = run / n;
  for (let i = 0; i < n; i++) {
    const seg = toward(weight((i + 0.5) * step));
    p = [p[0] + step * seg[0], p[1] + step * seg[1], p[2] + step * seg[2]];
  }
  // LA SECTION (largeur, profondeur) suit le fil au bout. Penchée, elle pivote avec lui (plus court chemin de `d` vers le bas, axe commun à toutes les mèches). Renversée, on ne la fait plus pivoter :
  // cela intervertissait l'avant et l'arrière (masse déchirée). Elle est CISAILLÉE : seule la composante le long du fil se retourne, largeur et profondeur restent où la tête les a mises.
  const last = toward(weight(run)); const end = Math.acos(clamp(dot(d, last), -1, 1)); const near = cross(d, DOWN); const k = unit(near);
  const over = Math.hypot(near[0], near[1], near[2]) < 1e-6 && end < 1 ? 0 : smooth((end - 0.9) / 0.9);
  // passé le quart de tour vers l'envers, gauche et droite s'échangent : l'ouverture s'éteint, plus tôt près de la racine que vers la pointe — la mèche se VRILLE comme un ruban au lieu de se pincer d'un bloc
  const gain = BODY * smooth((dot(d, last) + 0.22 + 0.3 * smooth(run / 1.1)) / 0.45);
  // à l'instant de la vrille (vers 105° de roulis ; fenêtre étroite : au-delà elle pincerait à son tour un côté) tout tomberait sur une ligne : la mèche se PLIE en deux d'un côté et garde la moitié de sa largeur
  const fold = FOLD * Math.exp(-(((dot(d, last) + 0.27) / 0.14) ** 2));
  const carry = (v: V3): V3 => {
    // la largeur qui se retrouve DANS l'axe de chute (tête couchée : l'écart gauche-droite devient vertical) s'étalerait en un fil : une nappe lourde garde son épaisseur, elle s'ouvre du côté du fil de départ
    const along = dot(v, d); const lost = dot(v, last) - along * dot(d, last); const lean = dot(d, last); const open = gain * lost + fold * Math.abs(lost);
    const sheared: V3 = [0, 1, 2].map((i) => v[i]! + along * (last[i]! - d[i]!) - open * (d[i]! - lean * last[i]!)) as unknown as V3;
    if (over >= 1) return sheared;
    const turned = spin(v, k, end);
    return [lerp(turned[0], sheared[0], over), lerp(turned[1], sheared[1], over), lerp(turned[2], sheared[2], over)];
  };
  const lat = carry(apply(R, [rest[0] - root[0], rest[1] - root[1] - run, rest[2] - root[2]]));
  // les RACINES aussi : tête couchée elles s'étagent en hauteur et toute la retombée tomberait dans le même plan ; loin du crâne, les fils s'écartent les uns des autres
  const across = dot(apply(R, [x0 - s0.c, 0, 0]), last); const spread = smooth(run / 0.55) * (gain * across + fold * Math.abs(across)); const lean = dot(d, last);
  p = [0, 1, 2].map((i) => p[i]! + lat[i]! - spread * (d[i]! - lean * last[i]!)) as unknown as V3;
  // INERTIE : plus la mèche est loin de l'attache, plus elle est en retard sur la tête (elle pivote en partie vers la pose d'il y a un instant)
  const late = trail(R, lag, TRAIL * smooth(run / 1.1));
  if (late) { const q = spin([p[0] - pivot[0], p[1] - pivot[1], p[2] - pivot[2]], late.axis, late.angle); p = [q[0] + pivot[0], q[1] + pivot[1], q[2] + pivot[2]]; }
  const local = applyT(R, [p[0] - pivot[0], p[1] - pivot[1], p[2] - pivot[2]]);
  const kept = outsideHead([local[0] + pivot[0], local[1] + pivot[1], local[2] + pivot[2]], side);
  const spot = move(R, kept);
  // NORMALE d'une chute : loin de la tête, la chevelure qui pend est un RIDEAU autour d'un axe vertical ; chaque fil regarde vers le dehors de cet axe. La normale transportée avec la section
  // passait à plat à 90° (tout le dos s'allumait d'un coup entre 90° et 100° de tangage).
  const curtain = smooth((end - 0.6) / 0.9) * smooth(run / 0.12);
  const out2: V3 = [spot[0] - pivot[0], 0, spot[2] - pivot[2]]; const reach = Math.hypot(out2[0], out2[2]);
  return { p: spot, turn: (m) => {
    let t = unit(carry(apply(R, m)));
    if (curtain > 0 && reach > 1e-6) { const w = curtain * smooth(reach / 0.2); t = unit([lerp(t[0], out2[0] / reach, w), lerp(t[1], 0, w), lerp(t[2], out2[2] / reach, w)]); }
    return late ? spin(t, late.axis, late.angle) : t;
  } };
}
