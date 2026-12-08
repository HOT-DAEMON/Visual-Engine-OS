import afro from '../profiles/curly_afro_crown.ribbons.json';
import twinRef from '../profiles/curly_twin_puffs.ribbons.json';
import type { Ribbon, RibbonProfile, SolidMass, ToneMass } from '../ribbon';
import { prng } from '../vec';
import { clamp, crossings, edgeDist, inside, lerp, ringlet, spiral, toUVOf, type P2 } from './kit';
import { AXIS_U, CROWN_V, lobeThickness, openingRing } from './puff';
import type { JointModel } from './verify';

/**
 * FAMILLE « TOUFFES JUMELLES » (deux afro puffs de part et d'autre d'une raie centrale ; référence h43). Même représentation riche que la couronne (masse pleine + tons + rubans de boucles) et mêmes primitives (`kit.ts`),
 * mais une AUTRE topologie : deux boules tangentes, une vallée en V à la raie, une base arrondie qui s'arrête à la joue (les boucles pendantes prolongent) — pas un fer à cheval.
 * Plages tirées de h43 SEULE (relevé rangée par rangée de son anneau, docs/HAIR-TWIN-PUFFS.md) : famille PROVISOIRE (n = 1), élargie de ±10 % autour de la mesure, jamais validée en leave-one-out.
 * Mesuré sur h43 (repère de tête, unité H) : sommet à −0,95 (above), largeur ±1,25 à t ≈ −0,1, boules de rayon ≈ 0,5 centrées à ±0,62 / t ≈ −0,45 (mesuré sur la planche : 120 px de large pour un visage de 110 px), raie fermée à t ≈ −0,6, bas des boules à t ≈ 0,4, boucles pendantes jusqu'à 0,7.
 */
export interface TwinSpec {
  readonly c: number; readonly r: number; readonly above: number; readonly ty: number;       // centre de boule (H), rayon, hauteur au-dessus du crâne ; ty DÉDUIT = r − above
  readonly tp: number; readonly hairlineT: number; readonly jawT: number;   // fond de la vallée, lisière, bas des boules
  readonly skew: number; readonly lean: number; readonly scallops: number; readonly scallopAmp: number;
  readonly curls: number; readonly curlR: readonly [number, number]; readonly turns: readonly [number, number]; readonly flyaways: number; readonly drops: readonly [number, number]; readonly dropLen: number; readonly seed: number;
}
type K = 'c' | 'r' | 'above' | 'tp' | 'hairlineT' | 'jawT' | 'skew' | 'lean' | 'scallops' | 'scallopAmp' | 'curls' | 'flyaways' | 'dropLen';
export const TWIN_RANGES: { readonly [k in K]: readonly [number, number] } = { c: [0.66, 0.76], r: [0.5, 0.6], above: [0.88, 1.02], tp: [-0.66, -0.52], hairlineT: [0.04, 0.14], jawT: [0.14, 0.3], skew: [0, 0.1], lean: [0, 0.05], scallops: [8, 11], scallopAmp: [0.03, 0.058], curls: [120, 300], flyaways: [0, 10], dropLen: [0.1, 0.22] };
export const MIN_SKIRT = 0.13;   // H : épaisseur minimale d'une jupe à jawT − 0,04 (même garde que MIN_LOBE de la couronne)
const toUV = toUVOf({ axisU: AXIS_U, crownV: CROWN_V });
/**
 * Limites d'anatomie / style de la FAMILLE (pas les planchers de mesure de h43, qui sont ± 0,035 autour d'une seule valeur : voir docs/HAIR-FAMILY-VALIDATION.md). Dérivées des plages du générateur et de h43 ramenées au visage du moteur :
 * crown = above [0,88-1,02] ± 0,06 ; overhang / width = valeurs de h43 × HOST_W (0,8 → 0,66 ; 2,57 → 2,1) élargies de ± 0,25 ; fringe et side : INCONNUS (h43 y mesure +0,4 et +0,15 H, des pendants sous le menton dont la nature — mèches, cordons de capuche, anneaux — n'est pas établie) : non contraints.
 */
export const TWIN_LIMITS = { crown: [0.8, 1.1], overhang: [0.4, 0.95], width: [1.8, 2.6], fringe: [-1, 1], side: [-1, 1] } as const;

export function sampleTwin(seed: number): TwinSpec {
  const g = prng(seed * 6007 + 29); const r = (k: K): number => lerp(TWIN_RANGES[k][0], TWIN_RANGES[k][1], g()); const side: 1 | -1 = g() < 0.5 ? -1 : 1;
  const rad = r('r'); const above = r('above'); const drop = (): number => (g() < 0.4 ? 0 : g() < 0.6 ? 1 : 2);
  let S: TwinSpec = { c: r('c'), r: rad, above, ty: rad - above, tp: r('tp'), hairlineT: 0, jawT: 0, skew: side * r('skew'), lean: side * r('lean'), scallops: Math.round(r('scallops')), scallopAmp: r('scallopAmp'),
    curls: Math.round(r('curls')), curlR: [0.02, 0.04 + 0.015 * g()], turns: [1.0, 1.5 + 0.4 * g()], flyaways: Math.round(r('flyaways')), drops: [drop(), drop()], dropLen: r('dropLen'), seed };
  const hl = r('hairlineT'); S = { ...S, hairlineT: hl, jawT: Math.max(r('jawT'), hl + 0.1) };   // le bas des boules est au moins 0,1 H sous la lisière : sinon il n'y a pas d'ouverture à ce niveau et la masse reste continue sur le front
  for (let k = 0; k < 12; k++) { const th = skirtThickness(S); if (th && Math.min(th[0], th[1]) >= MIN_SKIRT) break; S = { ...S, lean: S.lean * 0.8, skew: S.skew * 0.8 }; }
  return S;
}
/** Épaisseur (H) des deux lobes bas à jawT − 0,04 (même mesure que la couronne : `lobeThickness`). */
export const skirtThickness = (S: TwinSpec): readonly [number, number] | null => lobeThickness(twinRing(S), S.jawT - 0.04);

/** Boule `sg` (+1 droite, −1 gauche) : centre, rayon. `skew` rend la droite plus grosse que la gauche (ou l'inverse), `lean` décale les deux. */
/**
 * HOST_W : le visage du moteur est plus étroit (demi-largeur 0,34-0,38 H aux pommettes, FACE_LOW) que celui de h43 (0,46 H). Les relevés de h43 sont en H ; poser des boules de ±0,62 H autour d'un visage de 0,36 H donnait un cœur (rendu vu), la planche montre
 * 2,45 × la largeur du visage. On garde les PROPORTIONS à la tête : les abscisses (centre, rayon horizontal) sont multipliées par 0,82, les ordonnées restent en H. Conséquence documentée : mass.spanW de la famille est ≈ 0,82 × celle de h43.
 */
export const HOST_W = 0.82;
const puffOf = (S: TwinSpec, sg: 1 | -1): { cx: number; rx: number; r: number } => { const r = S.r * (1 + sg * S.skew); return { cx: (sg * S.c) * HOST_W + S.lean, rx: r * HOST_W, r }; };

/** Contour extérieur d'UNE boule + sa jupe, de bas en haut jusqu'au fond de la vallée (sg = +1 ; sg = −1 est le miroir parcouru à l'envers). k, dy : réduction autour du centre et décalage (bandes de ton, boule seule). */
function side(S: TwinSpec, sg: 1 | -1, k = 1, dy = 0, tone = false): P2[] {
  const { cx, rx, r } = puffOf(S, sg); const g = prng(S.seed * 41 + (sg > 0 ? 3 : 9)); const amp = Array.from({ length: S.scallops }, () => 0.7 + 0.6 * g()); const ph = g(); const ty = S.ty; const rLo = Math.max(0.3, S.jawT - ty);   // boule = demi-cercle haut + demi-ellipse basse (le bas finit à jawT)
  const aIn = Math.PI - Math.asin(clamp((ty - S.tp) / r, -0.95, 0.95)); const a0 = -Math.PI / 2; const a1 = tone ? Math.PI * 1.5 : aIn; const N = 26 * S.scallops; const pts: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N; const a = lerp(a0, a1, f); const kk = f * S.scallops * ((a1 - a0) / (Math.PI * 1.5)) + ph; const x = kk - Math.floor(kk); const m = 1 + S.scallopAmp * (amp[Math.floor(kk) % S.scallops] as number) * (Math.sin(Math.PI * x) ** 0.6 - 0.62);
    const sn = Math.sin(a); pts.push([cx + sg * rx * Math.cos(a) * m, ty - (sn < 0 ? rLo : r) * sn * m]);   // a croît du bas vers l'extérieur, le haut puis l'intérieur ; sg place l'extérieur du bon côté
  }
  return tone ? pts.map((p) => [cx + (p[0] - cx) * k, ty + (p[1] - ty) * k + dy] as P2) : pts;
}

/** Anneau complet : jupe droite → boule droite → vallée → boule gauche → jupe gauche → bulbe bas gauche → ouverture du visage (suit le contour du visage) → bulbe bas droit. Même ordre que `horseshoe`. */
export function twinRing(S: TwinSpec): P2[] {
  const R = side(S, 1); const L = side(S, -1).reverse();   // R : bas → vallée ; L : vallée → bas
  const dv = 0.035; const valley: P2 = [S.lean * 0.5, S.tp + dv]; const op = openingRing(S);
  const corner = (a: P2, b: P2): P2[] => { const h = clamp(0.4 * Math.hypot(b[0] - a[0], b[1] - a[1]), 0.04, 0.15); return Array.from({ length: 9 }, (_, i) => { const x = (i + 1) / 10; return [lerp(a[0], b[0], x), lerp(a[1], b[1], x) + h * Math.sin(Math.PI * x) ** 0.75] as P2; }); };
  const rBottom = R[0] as P2; const lBottom = L[L.length - 1] as P2; const oL = op[0] as P2; const oR = op[op.length - 1] as P2;
  return [...R, valley, ...L, ...corner(lBottom, oL), ...op, ...corner(oR, rBottom)];
}
/** `jawBacking` : l'ouverture, élargie d'un liseré de 0,015 H, plafonnée par l'extérieur de la masse (même règle que la couronne : le fond reste dans le trou). */
export const twinBackingOf = (S: TwinSpec): (readonly [number, number])[] => {
  const ring = twinRing(S);
  return openingRing(S).map((p) => { const sg = p[0] < 0 ? -1 : 1; const xs = crossings(ring, p[1]); const w = xs.length ? (sg < 0 ? -(xs[0] as number) : (xs[xs.length - 1] as number)) : null; const s = Math.abs(p[0]) + 0.015; return toUV(sg * (w === null || w <= 0 ? s : Math.min(s, Math.max(Math.abs(p[0]), w - 0.03))), p[1]); });
};

/** Boucles serrées : spirales posées par rejet de collision dans la masse ; gris modulé par la lumière du haut et la proximité du bord supérieur-extérieur. */
export function twinCurls(S: TwinSpec, ring: readonly P2[]): Ribbon[] {
  const g = prng(S.seed * 19 + 7); const placed: { c: P2; r: number }[] = []; const out: Ribbon[] = []; const xs = ring.map((p) => p[0]); const ys = ring.map((p) => p[1]);
  const x0 = Math.min(...xs); const x1 = Math.max(...xs); const y0 = Math.min(...ys); const y1 = Math.max(...ys);
  const shade = (c: P2): number => 22 * (1 - 2 * clamp((c[1] - y0) / (y1 - y0), 0, 1)) + clamp(1 - edgeDist(ring, c) / 0.15, 0, 1) * (0.5 - clamp((c[1] - y0) / (y1 - y0), 0, 1)) * 40 * (g() < 0.5 ? 1 : 0.4);
  for (let tries = 0; tries < S.curls * 40 && out.length < S.curls; tries++) {
    const c: P2 = [lerp(x0, x1, g()), lerp(y0, y1, g())]; const r = lerp(S.curlR[0], S.curlR[1], g() ** 1.5);
    if (!inside(ring, c) || edgeDist(ring, c) < r * 0.9 || placed.some((q) => Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < (q.r + r) * 0.85)) continue;
    out.push(spiral(out.length, toUV, c, r, lerp(S.turns[0], S.turns[1], g()), g() < 0.5 ? 1 : -1, g() * Math.PI * 2, shade(c))); placed.push({ c, r });
  }
  return out;
}
/** Boucles échappées sur le flanc EXTÉRIEUR des boules (pas au sommet : un sommet de plus casserait mass.peaks = 2). */
export function twinEscaped(S: TwinSpec, firstId: number): Ribbon[] {
  const g = prng(S.seed * 59 + 13); const out: Ribbon[] = []; const placed: P2[] = [];
  for (let i = 0; i < S.flyaways; i++) {
    const sg: 1 | -1 = g() < 0.5 ? -1 : 1; const { cx, rx, r } = puffOf(S, sg); const a = lerp(-0.2, 0.9, g()); const rr = lerp(0.015, 0.026, g());
    const c: P2 = [cx + sg * (rx + rr * 0.5) * Math.cos(a), S.ty - (r + rr * 0.5) * Math.sin(a)];
    if (placed.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < rr * 2.2)) continue;
    out.push(spiral(firstId + out.length, toUV, c, rr, lerp(1.0, 1.6, g()), g() < 0.5 ? 1 : -1, g() * Math.PI * 2, 14)); placed.push(c);
  }
  return out;
}
/** Boucles pendantes au bas des jupes (retombée de h43 sous la joue). */
export function twinDrops(S: TwinSpec, ring: readonly P2[], firstId: number): Ribbon[] {
  const g = prng(S.seed * 83 + 17); const out: Ribbon[] = []; const th = crossings(ring, S.jawT - 0.04); if (th.length !== 4) return out;
  for (const sd of [0, 1] as const) { const [a, b] = sd === 0 ? [th[0] as number, th[1] as number] : [th[2] as number, th[3] as number];
    for (let j = 0; j < S.drops[sd]; j++) out.push(ringlet(firstId + out.length, toUV, lerp(a, b, 0.3 + 0.4 * g()), S.jawT, S.dropLen * (0.8 + 0.4 * g()), 0.02 + 0.012 * g(), 2.4 + 1.4 * g(), g() * Math.PI * 2, -4)); }
  return out;
}
/** Raie centrale tressée : fine chaîne en zigzag du fond de la vallée à la lisière (h43 : raie tressée entre les deux touffes). */
export function partPlait(S: TwinSpec, id: number): Ribbon {
  const n = 14; const pts: [number, number, number][] = []; const gray: number[] = [];
  for (let i = 0; i <= n; i++) { const f = i / n; const [u, v] = toUV(S.lean * 0.5 + 0.014 * (i % 2 ? 1 : -1), lerp(S.tp + 0.035, S.hairlineT, f)); pts.push([Math.round(u * 1e4) / 1e4, Math.round(v * 1e4) / 1e4, 0.016]); gray.push(i % 2 ? 150 : 96); }
  return { id, role: 'hair', p: pts, g: gray };
}

export function twinProfile(S: TwinSpec): RibbonProfile {
  const ring = twinRing(S); const uv = (r: readonly P2[]): (readonly [number, number])[] => r.map((p) => toUV(p[0], p[1]));
  const solids: SolidMass[] = [{ role: 'hair', ring: uv(ring) }];
  const tone = (k: number, dy: number): (readonly [number, number])[][] => [uv(side(S, 1, k, dy, true)), uv(side(S, -1, k, dy, true))];
  const tones: ToneMass[] = [{ level: 1, gray: 224, rings: [uv(ring)] }, { level: 2, gray: 190, rings: tone(0.93, 0.02) }, { level: 3, gray: 154, rings: tone(0.82, 0.045) }, { level: 4, gray: 122, rings: tone(0.68, 0.07) }];
  const T = twinRef as unknown as RibbonProfile; const curls = twinCurls(S, ring); const esc = twinEscaped(S, curls.length); const drops = twinDrops(S, ring, curls.length + esc.length);
  return { frame: T.frame, landmarks: T.landmarks, protect: T.protect, limits: TWIN_LIMITS as never, styleLimits: (afro as unknown as RibbonProfile).styleLimits, countLimits: T.countLimits, isoLimits: T.isoLimits, ribbons: [...curls, ...esc, ...drops, partPlait(S, curls.length + esc.length + drops.length)], solids, tones } as RibbonProfile;
}

/** Jonction visage / masse des touffes jumelles : mêmes invariants que la couronne (lobes, fond, ouverture), via `verifyJointModel`. */
export const twinJoint = (S: TwinSpec): JointModel => ({ ring: twinRing(S), jawT: S.jawT, opening: openingRing(S), backing: twinBackingOf(S) });
