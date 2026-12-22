import { mulberry32 } from '../../core/prng';
import type { EyeSpec } from '../../schema';
import type { Frame, OpeningGeometry } from './opening';
import type { Vec } from './primitives';

/**
 * PARURE DES PAUPIÈRES (passe 50, EYE-01) : marge de la paupière inférieure (`lids.margin`), fard (`lids.shadow`) et pli supérieur renforcé (`lids.crease.weight` / `echo`).
 * Géométrie PURE, source UNIQUE du rendu (`render/eye/lid-dressing.ts`), des cils du bas (`eyeLashSet` : les racines suivent le bord externe de la marge) et de la vérification (`verify/eye-dressing50.ts`).
 * Repère : `Frame` = (pos, T, N) du bord libre, `t` = 0 au canthus interne, 1 à l'externe ; N pointe vers l'extérieur de l'ouverture (vers le haut pour le bord supérieur, vers le bas pour l'inférieur).
 */
type Margin = NonNullable<EyeSpec['lids']['margin']>;
type Shadow = NonNullable<EyeSpec['lids']['shadow']>;
type Fr = (t: number) => Frame;
export const DRESSING_STEPS = 32;
const prof = (u: number, k: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** k;

/** Demi-épaisseur du trait du bord inférieur (`th × 0,35 / 2`) : la marge commence là où ce trait s'arrête. */
export const lowerStrokeHalf = (th: number): number => (th * 0.35) / 2;
/** Épaisseur de la marge au point u : `th × width × profil` (profil en sin^0,8 : nul aux canthi, large au milieu). */
export const marginWidthAt = (th: number, o: Margin, u: number): number => th * o.width * prof(u, 0.8);

/** Bande de la marge : bord interne (contre le trait du bord libre) puis bord externe, du canthus interne vers l'externe. */
export function marginBand(lower: Fr, th: number, o: Margin, n = DRESSING_STEPS): { readonly inner: Vec[]; readonly outer: Vec[] } {
  const inner: Vec[] = []; const outer: Vec[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n; const f = lower(u); const a = lowerStrokeHalf(th); inner.push({ x: f.pos.x + f.N.x * a, y: f.pos.y + f.N.y * a }); const b = a + marginWidthAt(th, o, u); outer.push({ x: f.pos.x + f.N.x * b, y: f.pos.y + f.N.y * b }); }
  return { inner, outer };
}

/** Repère du bord inférieur DÉCALÉ de la marge : les racines des cils du bas s'accrochent au bord externe de la bande (anatomie : les cils naissent du bord antérieur de la marge). Identité sans marge. */
export function marginShiftedFrame(lower: Fr, th: number, o: Margin | null): Fr {
  if (!o) return lower;
  return (t: number): Frame => { const f = lower(t); const d = marginWidthAt(th, o, t); return d <= 0 ? f : { pos: { x: f.pos.x + f.N.x * d, y: f.pos.y + f.N.y * d }, T: f.T, N: f.N }; };
}

/** Hauteur du fard (unités locales) au point u : `h × height × profil`, plus haut vers l'externe quand `spread` > 0 (la bande s'évase vers la queue de l'œil). */
export const shadowHeightAt = (g: Pick<OpeningGeometry, 'h'>, o: Shadow, u: number): number => g.h * o.height * prof(u, 0.7) * (1 + 0.6 * o.spread * u);
/** Longueur de l'aile qui prolonge le fard au-delà du canthus externe (fraction de la largeur de l'œil × `spread`). */
export const SHADOW_WING = 0.22;

/** Contour fermé d'une couche du fard (`k` = part de la hauteur, 1 = bande entière) : bord libre (interne → externe), aile, puis bord extérieur retour. Le premier tiers du bord extérieur reste collé au canthus interne (hauteur nulle). */
export function shadowOutline(upper: Fr, g: Pick<OpeningGeometry, 'h' | 'w'>, o: Shadow, k = 1, n = DRESSING_STEPS): Vec[] {
  const base: Vec[] = []; const top: Vec[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n; const f = upper(u); base.push(f.pos); const h = shadowHeightAt(g, o, u) * k; top.push({ x: f.pos.x + f.N.x * h, y: f.pos.y + f.N.y * h }); }
  const fe = upper(1); const wing = g.w * SHADOW_WING * o.spread;
  const tip: Vec = { x: fe.pos.x + fe.T.x * wing + fe.N.x * shadowHeightAt(g, o, 1) * k * 0.3, y: fe.pos.y + fe.T.y * wing + fe.N.y * shadowHeightAt(g, o, 1) * k * 0.3 };
  return wing > 0.5 ? [...base, tip, ...top.reverse()] : [...base, ...top.reverse()];
}

/** Bande sous le bord inférieur (fard du bas) : épaisseur `h × 0,3 × lower × profil` ; contour fermé du canthus interne vers l'externe puis retour. */
export function shadowLowerOutline(lower: Fr, g: Pick<OpeningGeometry, 'h'>, th: number, o: Shadow, n = DRESSING_STEPS): Vec[] {
  const a: Vec[] = []; const b: Vec[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n; const f = lower(u); a.push(f.pos); const d = g.h * 0.3 * o.lower * prof(u, 0.8) + lowerStrokeHalf(th) * 0; b.push({ x: f.pos.x + f.N.x * d, y: f.pos.y + f.N.y * d }); }
  return [...a, ...b.reverse()];
}

/** Points de pigment (graine dédiée) le long de la bordure du fard : au-delà de la hauteur de la bande (1,1 à 1,9 ×), de plus en plus nombreux vers l'externe ; rayon 0,010–0,022 h. */
export const SHADOW_DOTS_SALT = 0x50d07d5f;
export function shadowDots(upper: Fr, g: Pick<OpeningGeometry, 'h' | 'w'>, o: Shadow, seed: number): { readonly c: Vec; readonly r: number }[] {
  if (o.dots <= 0) return [];
  const rnd = mulberry32((seed ^ SHADOW_DOTS_SALT) >>> 0); const out: { c: Vec; r: number }[] = [];
  for (let i = 0; i < o.dots; i++) { const u = 0.25 + 0.8 * Math.sqrt(rnd()); const uu = Math.min(1.06, u); const f = upper(Math.min(1, uu)); const h = shadowHeightAt(g, o, Math.min(1, uu)) * (1.12 + 0.8 * rnd()); const extra = uu > 1 ? (uu - 1) * g.w : 0; out.push({ c: { x: f.pos.x + f.N.x * h + f.T.x * extra, y: f.pos.y + f.N.y * h + f.T.y * extra }, r: g.h * (0.01 + 0.012 * rnd()) }); }
  return out;
}

/** Ruban effilé du pli supérieur (`crease.weight`) : demi-largeur `g.h × 0,011 × (0,5 + 2,2 × weight) × sin^0,9(πu)` de part et d'autre de la ligne du pli (`pts`, du canthus interne vers l'externe) ; contour fermé. */
export function creaseRibbon(pts: readonly Vec[], g: Pick<OpeningGeometry, 'h'>, weight: number): Vec[] {
  const L: Vec[] = []; const R: Vec[] = []; const n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)]!; const b = pts[Math.min(n - 1, i + 1)]!; const len = Math.hypot(b.x - a.x, b.y - a.y) || 1; const T = { x: (b.x - a.x) / len, y: (b.y - a.y) / len }; const half = g.h * 0.011 * (0.5 + 2.2 * weight) * prof(i / (n - 1), 0.9) / 2; const p = pts[i]!; L.push({ x: p.x - T.y * half, y: p.y + T.x * half }); R.push({ x: p.x + T.y * half, y: p.y - T.x * half }); }
  return [...L, ...R.reverse()];
}
/** Décalage (unités locales, vers le haut = −y) de la seconde ligne de pli : `g.h × (0,05 + 0,04 × echo)`. */
export const creaseEchoOffset = (g: Pick<OpeningGeometry, 'h'>, echo: number): number => g.h * (0.05 + 0.04 * echo);
