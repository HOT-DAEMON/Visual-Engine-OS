import afro from '../profiles/curly_afro_crown.ribbons.json';
import type { Ribbon, RibbonProfile, SolidMass, ToneMass } from '../ribbon';
import { prng } from '../vec';

/**
 * FAMILLE « COURONNE BOUCLÉE » (afro, puff) : générateur PARAMÉTRIQUE dans la représentation riche (`RibbonProfile` : masse pleine + bandes de ton + rubans de boucles), pas en lames de mèches.
 * Pourquoi pas `LockSpec` : essayé en premier (profil `CURLY_PUFF`, abandonné) — des lames en « feuille » ne font pas un volume bouclé, le haut du crâne devient un gribouillis noir (docs/HAIR-FAMILY-GAPS.md).
 * La masse est un FER À CHEVAL festonné autour du visage (bord extérieur : scallops ; bord intérieur : lisière haute + tempes), les boucles sont des spirales à largeur décroissante posées par rejet de collision.
 * Tout est écrit dans le repère de tête normalisé (s, t) des descripteurs (s = abscisse depuis l'axe du visage, t = 0 au sommet du crâne, 1 au menton ; unité = hauteur de tête), puis converti en (u, v) du repère de la référence 14
 * dont on reprend le cadre du visage (repères, zones protégées, bornes) : la couronne se place donc sur la tête du moteur par la même chaîne que les références extraites.
 */
export interface PuffSpec {
  readonly rx: number; readonly ry: number;          // demi-axes de l'ellipse de la couronne (H)
  readonly cy: number;                                // ordonnée t du centre de l'ellipse
  readonly scallops: number; readonly scallopAmp: number;  // nombre de festons et amplitude relative du bord
  readonly hairlineT: number;                         // t de la lisière sur l'axe (front dégagé si grand)
  readonly jawT: number;                              // t où la couronne se termine sur les côtés
  readonly curls: number; readonly curlR: readonly [number, number]; readonly turns: readonly [number, number];
  readonly seed: number;
}
export type PuffRanges = { readonly [K in keyof Omit<PuffSpec, 'seed' | 'curlR' | 'turns'>]: readonly [number, number] };
/** Plages de la famille. Bornes tirées des descripteurs MESURÉS sur h14 (afro), h08 (puff haut), h16 (couronne), h43 (touffes) : voir docs/HAIR-FAMILY-GAPS.md. */
export const PUFF_RANGES: PuffRanges = { rx: [0.62, 0.96], ry: [0.5, 0.8], cy: [0.1, 0.3], scallops: [9, 16], scallopAmp: [0.03, 0.075], hairlineT: [0.1, 0.3], jawT: [0.6, 0.8], curls: [110, 260] };

export const AXIS_U = -0.162; const CROWN_V = -0.5;   // axe du visage déduit de h14 ; sommet du crâne (unité = hauteur de tête)
const toUV = (s: number, t: number): readonly [number, number] => [AXIS_U + s, CROWN_V + t];
const lerp = (a: number, b: number, x: number): number => a + (b - a) * x;
type P2 = readonly [number, number];

export function sampleSpec(seed: number): PuffSpec {
  const g = prng(seed * 7919 + 13); const r = (k: keyof PuffRanges): number => lerp(PUFF_RANGES[k][0], PUFF_RANGES[k][1], g());
  const spec = { rx: r('rx'), ry: r('ry'), cy: r('cy'), scallops: Math.round(r('scallops')), scallopAmp: r('scallopAmp'), hairlineT: r('hairlineT'), jawT: r('jawT'), curls: Math.round(r('curls')), curlR: [0.022, 0.05 + 0.02 * g()] as const, turns: [1.0, 1.5 + 0.4 * g()] as const, seed };
  // Contrainte d'anatomie : le bord extérieur doit finir en LOBE sous l'oreille, pas en bande. L'ellipse descend jusqu'à sin a = 0,82 (≥ 0,12 H de masse entre le bord extérieur et l'ouverture à la mâchoire même pour rx = 0,62) :
  // ry est relevé (dans PUFF_RANGES), puis jawT ramené si besoin. Sans cela, graine 7 : bande plate de fond sous la tempe, puis cale en biais (docs/HAIR-FAMILY-GAPS.md).
  const ry = Math.min(PUFF_RANGES.ry[1], Math.max(spec.ry, (spec.jawT - spec.cy) / 0.82));
  return { ...spec, ry, jawT: Math.min(spec.jawT, spec.cy + 0.82 * ry) };
}

/** Fer à cheval : bord extérieur festonné (de bas droite à bas gauche en passant par le haut), puis bord intérieur (face) de bas gauche à bas droite. */
export function horseshoe(S: PuffSpec, k = 1, dy = 0): P2[] {
  const g = prng(S.seed * 31 + 5); const amp = Array.from({ length: S.scallops }, () => 0.7 + 0.6 * g()); const ph = g();
  const a0 = Math.asin(Math.max(-0.95, Math.min(0.95, (S.cy - S.jawT) / S.ry))); const N = 28 * S.scallops; const out: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N; const a = lerp(a0, Math.PI - a0, f); const k = f * S.scallops + ph; const idx = Math.floor(k) % S.scallops; const x = k - Math.floor(k);
    const arch = Math.sin(Math.PI * x) ** 0.6 - 0.62;                        // arche arrondie, creux pincé entre deux festons
    const m = 1 + S.scallopAmp * (amp[idx] as number) * arch;
    out.push([S.rx * Math.cos(a) * m, S.cy - S.ry * Math.sin(a) * m]);
  }
  // bandes de ton : seul le bord EXTÉRIEUR est réduit autour du centre (k) et décalé (dy) ; l'ouverture du visage ne bouge pas (sinon la bande recouvre le front)
  if (k !== 1 || dy !== 0) { const cyc = S.cy + 0.05; for (let i = 0; i < out.length; i++) { const p = out[i] as P2; out[i] = [p[0] * k, cyc + (p[1] - cyc) * k + dy]; } }
  const inner = openingRing(S); const lo = out[out.length - 1] as P2; const ro = out[0] as P2; const il = inner[0] as P2; const ir = inner[inner.length - 1] as P2;
  // bas des flancs : arrondi vers le bas (un afro finit en lobe, pas en coupe plate) — renflement sin^0,8 entre le bord extérieur et l'ouverture
  const corner = (a: P2, b: P2, bulge: number): P2[] => Array.from({ length: 9 }, (_, i) => { const x = (i + 1) / 10; return [lerp(a[0], b[0], x), lerp(a[1], b[1], x) + bulge * Math.sin(Math.PI * x) ** 0.8] as P2; });
  return [...out, ...corner(lo, il, 0.035 + 0.05 * g()), ...inner, ...corner(ir, ro, 0.035 + 0.05 * g())];
}

/** Ouverture du visage (bord intérieur du fer à cheval) : mâchoire gauche → tempe → lisière → tempe → mâchoire droite. Fermée par le bas, elle sert aussi de `jawBacking` (fond sous le visage). */
export function openingRing(S: PuffSpec): P2[] {
  const jawIn = 0.24; const temple = 0.4; const tT = 0.38;
  const inner: P2[] = [[-jawIn, S.jawT], [-temple + 0.02, lerp(S.jawT, tT, 0.5)], [-temple, tT]];
  for (let i = -20; i <= 20; i++) { const s = (i / 20) * temple; inner.push([s, S.hairlineT + (tT - S.hairlineT) * Math.abs(s / temple) ** 2.2]); }
  inner.push([temple, tT], [temple - 0.02, lerp(S.jawT, tT, 0.5)], [jawIn, S.jawT]);
  return inner;
}
/** Demi-largeur MAXIMALE de la masse (bord extérieur) à l'ordonnée t, côté s>0 : plus grand |x| des croisements de l'anneau avec la droite y = t ; null si la droite ne coupe pas l'anneau. */
function outerHalfWidth(ring: readonly P2[], t: number): number | null {
  let m: number | null = null;
  for (let i = 0; i < ring.length; i++) { const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2; if ((a[1] - t) * (b[1] - t) > 0 || a[1] === b[1]) continue; const x = a[0] + ((t - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); m = Math.max(m ?? 0, Math.abs(x)); }
  return m;
}
/** `jawBacking` de la représentation : ouverture en (u, v) du profil, gonflée de 18 % en s pour recouvrir le filet de papier entre le contour du visage du moteur et la masse — SANS dépasser le bord extérieur de la masse (sinon une bande de fond sombre déborde sous la mâchoire quand la couronne est étroite : graines 4, 7, 13). */
export const jawBackingOf = (S: PuffSpec): (readonly [number, number])[] => {
  const ring = horseshoe(S);
  return openingRing(S).map((p) => { const t = p[1] + (p[1] >= S.jawT ? 0.02 : 0); const w = outerHalfWidth(ring, t); const s = p[0] * 1.18; const cap = w === null ? Math.abs(s) : Math.max(Math.abs(p[0]), w - 0.03); return toUV(Math.sign(s) * Math.min(Math.abs(s), cap), t); });
};

const inside = (ring: readonly P2[], p: P2): boolean => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i] as P2; const b = ring[j] as P2; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** Distance d'un point au bord d'un anneau (sert à garder les boucles dans la masse avec une marge). */
const edgeDist = (ring: readonly P2[], p: P2): number => { let d = Infinity; for (let i = 0; i < ring.length; i++) { const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2; const vx = b[0] - a[0]; const vy = b[1] - a[1]; const L = vx * vx + vy * vy || 1e-9; const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L)); d = Math.min(d, Math.hypot(p[0] - a[0] - u * vx, p[1] - a[1] - u * vy)); } return d; };

/** Boucles : spirales d'Archimède (rayon décroissant) à largeur décroissante ; rejet si une spirale sort de la masse ou chevauche une voisine. */
export function curlRibbons(S: PuffSpec, ring: readonly P2[]): Ribbon[] {
  const g = prng(S.seed * 17 + 3); const placed: { c: P2; r: number }[] = []; const out: Ribbon[] = [];
  const xs = ring.map((p) => p[0]); const ys = ring.map((p) => p[1]); const x0 = Math.min(...xs); const x1 = Math.max(...xs); const y0 = Math.min(...ys); const y1 = Math.max(...ys);
  for (let tries = 0; tries < S.curls * 40 && out.length < S.curls; tries++) {
    const c: P2 = [lerp(x0, x1, g()), lerp(y0, y1, g())]; const r = lerp(S.curlR[0], S.curlR[1], g() ** 1.5);
    if (!inside(ring, c) || edgeDist(ring, c) < r * 0.9) continue;
    if (placed.some((q) => Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < (q.r + r) * 0.85)) continue;
    const turns = lerp(S.turns[0], S.turns[1], g()); const dir = g() < 0.5 ? 1 : -1; const a0 = g() * Math.PI * 2; const n = Math.max(10, Math.round(turns * 18));
    const pts: [number, number, number][] = []; const gray: number[] = [];
    for (let i = 0; i <= n; i++) { const f = i / n; const rr = r * (1 - 0.82 * f); const a = a0 + dir * f * turns * Math.PI * 2; const [u, v] = toUV(c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)); pts.push([u, v, Math.max(0.005, 0.026 * (1 - 0.7 * f) * (r / 0.04) ** 0.5)]); gray.push(Math.round(lerp(55, 150, f))); }
    out.push({ id: out.length, role: 'hair', p: pts.map((q) => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4, Math.round(q[2] * 1e4) / 1e4] as const), g: gray });
    placed.push({ c, r });
  }
  return out;
}

export function puffProfile(S: PuffSpec): RibbonProfile {
  const ring = horseshoe(S); const uv = (r: readonly P2[]): (readonly [number, number])[] => r.map((p) => toUV(p[0], p[1]));
  const solids: SolidMass[] = [{ role: 'hair', ring: uv(ring) }];
  // Bandes de ton EMBOÎTÉES (lumière du haut : le cœur sombre est plus petit et plus bas que la masse) : bord extérieur réduit et décalé vers le bas, ouverture du visage inchangée.
  const tones: ToneMass[] = [{ level: 1, gray: 224, rings: [uv(ring)] }, { level: 2, gray: 190, rings: [uv(horseshoe(S, 0.93, 0.02))] }, { level: 3, gray: 154, rings: [uv(horseshoe(S, 0.82, 0.045))] }, { level: 4, gray: 122, rings: [uv(horseshoe(S, 0.68, 0.07))] }];
  const A = afro as unknown as RibbonProfile;
  return { frame: A.frame, landmarks: A.landmarks, protect: A.protect, limits: A.limits, styleLimits: A.styleLimits, countLimits: A.countLimits, isoLimits: A.isoLimits, ribbons: curlRibbons(S, ring), solids, tones } as RibbonProfile;
}
