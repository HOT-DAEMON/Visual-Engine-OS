import { rad } from '../../core/math';
import type { Lash } from './lashes';
import { cubicAt, pointInPolygon, type Vec } from './primitives';
import { LASH_MIN_WIDTH, lashOutlinePoints } from './lash-outline';

/**
 * DÉGAGEMENT DE L'OUVERTURE : un cil ne doit jamais retomber dans l'ouverture (sur l'iris ou la sclère). Deux causes réelles, mesurées sur la galerie : (1) les yeux très inclinés,
 * où la normale du bord pointe encore vers l'intérieur de l'ouverture à l'extrémité du cil ; (2) les mèches (`clump`) combinées à `bendDeg`, dont les pointes convergent vers une
 * moyenne qui peut tomber sur l'iris.
 * Règle : un cil dont un point échantillonné (après sa zone de racine) est dans l'ouverture pivote autour de sa racine, du plus petit angle qui le dégage (± 2° par pas, jusqu'à ± 50°,
 * côté qui éloigne le plus la pointe du centre de l'ouverture). Un cil déjà dégagé n'est PAS touché (octet pour octet) ; aucun tirage de PRNG.
 */
export const CLEARANCE = { stepDeg: 2, maxDeg: 50, rootSkip: 0.5, samples: 12 } as const;

/**
 * Passe 47 — RANGÉE : ce que le trait de paupière CACHE n'est pas pareil en haut et en bas. Le rendu (`render/eye/lids-fold.ts`) peint le bord supérieur à `th` d'épaisseur (il cache `th × 0,5` de part et
 * d'autre de l'arête) et le bord inférieur à `th × 0,35` (il ne cache que `th × 0,175`) : la tolérance unique `th × 0,5` laissait un cil du bas s'enfoncer de 0,5 th dans l'ouverture alors que sa paupière
 * n'en couvre que 0,175 — le cil se lisait « planté dans la sclère ». Mesuré avant correction (80 visages, mode `rich`) : 66 cils du bas sur 914 (12 yeux sur 160) dépassaient 0,5 th, jusqu'à 1,55 th.
 * Deuxième cause : la zone de racine (s < 0,5) n'était jamais testée alors que la base d'un cil du bas peut valoir deux épaisseurs de bord (mèches `clump`) : sa demi-largeur sort de la paupière.
 * `hide` = fraction de `lidPx` cachée par le trait ; `rootSkip` = début de la zone testée (0 = tout le corps du cil). Le HAUT garde exactement ses valeurs historiques (octet pour octet).
 */
export type LashRow = 'upper' | 'lower';
export const LASH_ROW = { upper: { hide: 0.5, rootSkip: CLEARANCE.rootSkip }, lower: { hide: 0.175, rootSkip: 0 } } as const satisfies Record<LashRow, { hide: number; rootSkip: number }>;

const rotAbout = (p: Vec, o: Vec, a: number): Vec => ({ x: o.x + (p.x - o.x) * Math.cos(a) - (p.y - o.y) * Math.sin(a), y: o.y + (p.x - o.x) * Math.sin(a) + (p.y - o.y) * Math.cos(a) });
const along = (l: Lash, s: number): Vec => {
  if (l.ctrl2) return cubicAt(l.base, l.ctrl, l.ctrl2, l.tip, s);
  const u = 1 - s;
  return { x: u * u * l.base.x + 2 * u * s * l.ctrl.x + s * s * l.tip.x, y: u * u * l.base.y + 2 * u * s * l.ctrl.y + s * s * l.tip.y };
};
const segDist = (p: Vec, a: Vec, b: Vec): number => {
  const dx = b.x - a.x; const dy = b.y - a.y; const L = dx * dx + dy * dy;
  const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};
/** Profondeur SIGNÉE d'un point par rapport au contour de l'ouverture : > 0 dedans (distance au contour), < 0 dehors, 0 sur le contour. */
export function signedDepth(p: Vec, poly: readonly Vec[]): number {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) d = Math.min(d, segDist(p, poly[i] as Vec, poly[j] as Vec));
  return pointInPolygon(p, poly) ? d : -d;
}
/** Profondeur d'un point DANS l'ouverture (distance au contour), 0 s'il est dehors. */
export function depthInOpening(p: Vec, poly: readonly Vec[]): number {
  return Math.max(0, signedDepth(p, poly));
}
/** Demi-largeur du cil à l'abscisse curviligne `s` (même profil que le rendu : `cubicLash`, (1 − s)^(0,7 + 0,5 · tipSharpness)). */
export const lashHalfWidth = (l: Lash, s: number): number => (l.baseWidth / 2) * (1 - s) ** (0.7 + 0.5 * l.tipSharpness);
/**
 * Vrai si le CORPS du cil (ligne médiane + demi-largeur) pénètre dans l'ouverture de plus que la demi-épaisseur du trait de paupière `lidPx` après la zone de racine. Le trait est centré sur le bord :
 * ce qui reste dans son épaisseur est fondu dans la paupière, pas dans l'œil (racines enfoncées par `rootFuse`) ; ce qui la dépasse recouvre l'iris ou la sclère.
 */
export function lashHitsOpening(l: Lash, poly: readonly Vec[], lidPx: number, row: LashRow = 'upper'): boolean {
  const limit = lidPx * LASH_ROW[row].hide;
  return lashIntrusion(l, poly, row, limit) > limit;
}
/**
 * Profondeur maximale (px) à laquelle le cil pénètre dans l'ouverture, sur la zone testée de sa rangée ; source unique du dégagement ET de la vérification.
 * HAUT : ligne médiane + demi-largeur dans toutes les directions (borne prudente historique, octet pour octet). BAS : le CONTOUR dessiné (`lash-outline.ts`), car la base d'une mèche du bas est jusqu'à deux fois
 * plus large que le bord et sa largeur court le long de la paupière : la borne prudente la jugeait « dans l'œil » alors que seul son flanc l'est.
 */
export function lashIntrusion(l: Lash, poly: readonly Vec[], row: LashRow = 'upper', stopAbove = Infinity): number {
  const from = LASH_ROW[row].rootSkip; let worst = -Infinity;
  // `stopAbove` : dès qu'un point dépasse cette profondeur le résultat ne sert plus qu'à dire « touche » : on s'arrête (le dégagement teste des dizaines de poses par cil). La valeur renvoyée reste un minorant exact du maximum.
  if (row === 'lower') { for (const p of lashOutlinePoints(l, CLEARANCE.samples, from)) { if (stopAbove !== Infinity && !pointInPolygon(p, poly)) continue; worst = Math.max(worst, signedDepth(p, poly)); if (worst > stopAbove) return worst; } return worst; }   // mode test (`stopAbove` fini) : un point hors de l'ouverture ne peut pas dépasser une profondeur positive, on évite sa distance au contour
  const n = CLEARANCE.samples;
  for (let i = 0; i <= n; i++) {
    const s = from + ((1 - from) * i) / n;
    worst = Math.max(worst, signedDepth(along(l, s), poly) + lashHalfWidth(l, s));
  }
  return worst;
}
const turn = (l: Lash, a: number): Lash => ({ ...l, ctrl: rotAbout(l.ctrl, l.base, a), tip: rotAbout(l.tip, l.base, a), ...(l.ctrl2 ? { ctrl2: rotAbout(l.ctrl2, l.base, a) } : {}) });

/** Rétrécit le cil vers sa racine (même courbe, longueur × f) : sa forme et son angle de départ sont conservés. */
const shrink = (l: Lash, f: number): Lash => {
  const k = (p: Vec): Vec => ({ x: l.base.x + (p.x - l.base.x) * f, y: l.base.y + (p.y - l.base.y) * f });
  return { ...l, ctrl: k(l.ctrl), tip: k(l.tip), ...(l.ctrl2 ? { ctrl2: k(l.ctrl2) } : {}) };
};
/**
 * Repli quand AUCUNE rotation ≤ `maxDeg` ne dégage le cil (audit des cils : 24 cas sur 19 021 laissés tels quels, donc dessinés sur l'iris) : on raccourcit le cil par paliers
 * (× 0,85 → 0,3), en retestant les rotations à chaque palier. Anatomiquement un cil implanté sur un canthus très aigu ou une paupière très inclinée est court ; un cil long qui traverse
 * l'œil est une erreur. Un cil dont la RACINE est elle-même dans l'ouverture (dessin dégénéré) n'est pas touché : le contrôle `verifyEye` le signale.
 */
export const CLEARANCE_SHRINK = [0.85, 0.7, 0.55, 0.4, 0.3] as const;
/**
 * 2ᵉ repli, mesuré sur la galerie : les 24 cils restants après rotation + raccourcissement sont tous des cils du BAS, des mèches plus LARGES que longues (largeur de base 18–28 px pour 4–13 px de
 * longueur) dont la demi-largeur, ajoutée à la racine déjà à ≈ 0,5 épaisseur dans l'ouverture, dépasse le seuil : seule une mèche plus fine les dégage. On amincit la base par paliers (× 0,75 → 0,3)
 * en conservant longueur et angle.
 */
export const CLEARANCE_NARROW = [0.75, 0.6, 0.45, 0.3, 0.2, 0.12, 0.08, 0.05] as const;

/** Dégage de l'ouverture les cils qui y retombent ; renvoie la liste (mêmes objets pour les cils déjà dégagés ; un cil impossible à dégager est omis, voir le dernier recours). */
export function clearLashesFromOpening(lashes: readonly Lash[], poly: readonly Vec[], center: Vec, lidPx: number, row: LashRow = 'upper'): Lash[] {
  const hits = (x: Lash): boolean => lashHitsOpening(x, poly, lidPx, row);
  return lashes.flatMap((l): Lash[] => {
    if (!hits(l)) return [l];
    const d = (x: Lash): number => Math.hypot(x.tip.x - center.x, x.tip.y - center.y);
    const rotate = (src: Lash): Lash | null => {
      for (let a = CLEARANCE.stepDeg; a <= CLEARANCE.maxDeg; a += CLEARANCE.stepDeg) {
        const p = turn(src, rad(a)); const m = turn(src, -rad(a));
        const first = d(p) >= d(m) ? p : m; const second = first === p ? m : p;
        if (!hits(first)) return first;
        if (!hits(second)) return second;
      }
      return null;
    };
    const cleared = rotate(l);
    if (cleared) return [cleared];
    for (const f of CLEARANCE_SHRINK) { const s = shrink(l, f); if (!hits(s)) return [s]; const r = rotate(s); if (r) return [r]; }
    for (const w of CLEARANCE_NARROW) { const n = { ...l, baseWidth: Math.max(LASH_MIN_WIDTH, l.baseWidth * w) }; if (!hits(n)) return [n]; }
    // Dernier recours (8 cils sur 19 021 : racine déjà dans la fente d'une paupière basse concave) : un cil qui ne peut s'implanter nulle part sans recouvrir l'œil n'est pas dessiné.
    return [];
  });
}
