import { crispPath, smoothPath } from './blade';
import type { EyeSlot } from './eye-slot';
import type { V2 } from './vec';

/**
 * RUBAN DE TRAIT — seconde primitive de la grammaire (avec la mèche 3D de `lock.ts`) : un trait d'encre à largeur variable.
 * Dans une illustration au trait, une mèche = une paire de rubans qui convergent en pointe + une masse de ton entre eux ;
 * les rubans portent donc la FORME (cap, courbure, ondulation, pointe effilée), les masses portent l'OMBRE.
 *
 * Tout est exprimé dans le REPÈRE DE TÊTE `HeadFrame` : origine = iris de l'œil proche, unité = hauteur de tête, axe y vers le bas.
 * Ainsi la taille d'une mèche se lit directement par rapport au visage (0,5 = une demi-hauteur de tête), jamais en pixels.
 */
export interface HeadFrame { readonly ox: number; readonly oy: number; readonly unit: number }
/** Point de ruban : position (u, v) en hauteurs de tête depuis l'iris proche, largeur w (même unité). */
export type RibbonPoint = readonly [number, number, number];
export type RibbonRole = 'hair' | 'face' | 'eye';
export interface Ribbon { readonly id: number; readonly role: RibbonRole; /** Gris de la référence (0–255) mesuré le long de la ligne médiane, un par point : racine sombre → pointe claire. */ readonly g?: readonly number[]; readonly p: readonly RibbonPoint[] }
/** Bande de ton : `level` 1 (la plus claire) → n (la plus sombre), `gray` mesuré sur la référence (0-255), `rings` = contours (évenodd : les trous sont des anneaux). */
export interface ToneMass { readonly level: number; readonly gray: number; readonly rings: readonly (readonly (readonly [number, number])[])[] }
/** Masse pleine (noir franc : racines, paquets sombres) : un contour fermé dans le repère de tête. */
export interface SolidMass { readonly role: RibbonRole; readonly ring: readonly (readonly [number, number])[] }
/** Repères du visage de la cellule, dans le repère de tête (v vers le bas, u vers la droite). Mesurés sur la grille de la référence (voir `cells/*.json`). */
export interface FaceLandmarks { readonly crownV: number; readonly faceContourU: number; readonly noseTipV: number; readonly mouthV: number; readonly chinV: number }
/** Bornes [min, max] des cinq contrôles anatomiques (garde-fous autour de la référence, pas une preuve de ressemblance). */
export interface AnatomyLimits { readonly crown: readonly [number, number]; readonly overhang: readonly [number, number]; readonly width: readonly [number, number]; readonly fringe: readonly [number, number]; readonly side: readonly [number, number] }
/** Bornes de style [min, max] : épaisseur médiane, épaisseur maximale d'un ruban fin (px cellule), rapport longueur/largeur moyen. */
export interface StyleLimits { readonly median: readonly [number, number]; readonly maxThin: readonly [number, number]; readonly ratio: readonly [number, number]; readonly tones?: readonly [number, number] }
/** Bande iso-ton PRÉCOMPILÉE : région « plus sombre que `level` » (0-255) remplie de `gray`, chemin SVG relatif en pixels de cellule (évenodd). Couche de rendu fidèle au pixel ; les rubans restent la couche de structure. */
export interface IsoBand { readonly level: number; readonly gray: number; readonly d: string }
/** Bornes PROPRES au profil pour la vérification des bandes iso-tons (part d'encre du rendu, mesurée sur la référence) : portées DANS le profil plutôt que dans chaque test. Absentes = bornes globales de `ISO_LIMITS`. */
export interface ProfileIsoLimits { readonly inkFraction: readonly [number, number] }
/** Zone du visage que les cheveux ne doivent pas recouvrir : boîte [u0, v0, u1, v1] dans le repère de tête. */
export interface ProtectBox { readonly name: string; readonly box: readonly [number, number, number, number] }
export interface RibbonProfile { readonly frame: HeadFrame & { readonly cell: number }; readonly bands?: readonly IsoBand[]; readonly protect?: readonly ProtectBox[]; readonly ribbons: readonly Ribbon[]; readonly solids: readonly SolidMass[]; readonly tones: readonly ToneMass[]; readonly landmarks?: FaceLandmarks; readonly limits?: AnatomyLimits; readonly styleLimits?: StyleLimits; readonly isoLimits?: ProfileIsoLimits; /** plage admise du NOMBRE de rubans de cheveux (défaut 40–400) : un dessin au crayon clair en compte peu, un afro bouclé beaucoup */ readonly countLimits?: readonly [number, number]; readonly eyeSlot?: EyeSlot; /** palette OBSERVÉE (gris d'extraction → couleur mesurée, `segment-hair.py`) : restitution fidèle seulement, option `hair.reference.colors = 'observed'` */ readonly observedPalette?: ObservedPalette; /** pièces COLORÉES indépendantes de la teinte des cheveux (liens, perles, bagues ; passe 28, `buns/ties.ts`) : peintes PAR-DESSUS les rubans : couleur propre (`fill`) ou gris de la palette (`gray`, reflets). Absent : rien ne change. */ readonly accessories?: readonly Accessory[] }
/** Pièce peinte par-dessus les rubans : un contour fermé (repère u, v du profil) ; `fill` = couleur PROPRE (lien : indépendante des cheveux) OU `gray` = gris 0-255 passé par la palette des cheveux (reflet : c'est de la LUMIÈRE, il suit la teinte) ; liseré facultatif (largeur en unité de tête). */
export interface Accessory { readonly kind: string; readonly ring: readonly (readonly [number, number])[]; readonly fill?: string; readonly gray?: number; readonly edge?: string; readonly edgeW?: number;
  // passe 34 — OMBRE PORTÉE : une pièce peut être découpée par un autre anneau (`clip`) et semi-transparente (`opacity` ∈ ]0, 1]). Absents = pièce opaque non découpée, mêmes octets qu'avant.
  readonly clip?: readonly (readonly [number, number])[]; readonly opacity?: number;
  // passe 42 — COINS VIFS : tracé `crispPath` (les coins de la coupe d'une tranche de mèche restent des coins). Absent = `smoothPath` d'avant, mêmes octets.
  readonly crisp?: boolean;
  // passe 48 — MODELÉ : dégradé linéaire PROPRE à la pièce (axe `a` → `b` en (u, v) du profil, stops [position 0-1, gris, opacité]) : les gris passent par la palette des cheveux, le modelé suit donc toute teinte.
  // `ink` : la pièce prend l'encre de la palette (trait posé PAR-DESSUS les masses : les rubans, eux, sont peints avant les pièces). Absents = aplat d'avant, mêmes octets.
  readonly grad?: PieceGradient; readonly ink?: boolean
  // passe 53 — clé de TEINTE `masse/rôle` (`repr/palette-tint.ts`) ; sans palette à groupes, elle est ignorée (mêmes octets).
  readonly group?: string }
export interface PieceGradient { readonly a: readonly [number, number]; readonly b: readonly [number, number]; readonly stops: readonly (readonly [number, number, number?])[] }
/** Couleur médiane observée par gris d'extraction (croissant) et couleur de l'encre. */
export interface ObservedPalette { readonly ink: string; readonly lut: readonly (readonly [number, string])[] }

/** Repère → pixels de cellule. */
export const toCell = (f: HeadFrame, u: number, v: number): V2 => ({ x: f.ox + u * f.unit, y: f.oy + v * f.unit });

/** Contour fermé d'un ruban (bord gauche aller, bord droit retour, capuchon arrondi aux deux bouts). `minW` : largeur plancher (px). */
export function ribbonOutline(r: Ribbon, f: HeadFrame, widthScale = 1, minW = 0.5): V2[] {
  const n = r.p.length;
  const c = r.p.map((q) => toCell(f, q[0], q[1]));
  const half = r.p.map((q) => Math.max(minW, q[2] * f.unit * widthScale) / 2);
  const L: V2[] = []; const R: V2[] = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)] as V2; const b = c[Math.min(n - 1, i + 1)] as V2;
    let tx = b.x - a.x; let ty = b.y - a.y; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    const p = c[i] as V2; const h = half[i] as number;
    L.push({ x: p.x - ty * h, y: p.y + tx * h }); R.push({ x: p.x + ty * h, y: p.y - tx * h });
  }
  const cap = (end: 'start' | 'end'): V2[] => {
    const i = end === 'start' ? 0 : n - 1; const p = c[i] as V2; const h = half[i] as number;
    const j = end === 'start' ? 1 : n - 2; const q = c[Math.min(n - 1, Math.max(0, j))] as V2;
    const dx = p.x - q.x; const dy = p.y - q.y; const m = Math.hypot(dx, dy) || 1;
    return [{ x: p.x + (dx / m) * h * 0.9, y: p.y + (dy / m) * h * 0.9 }];
  };
  return [...L, ...cap('end'), ...R.reverse(), ...cap('start')];
}

/** Polyligne fermée à 1 décimale. Les points d'un ruban sont déjà denses (~2,5 px) : l'écart avec une courbe de Bézier est < 0,1 px, pour un chemin ~3× plus court (moins à analyser, moins à rastériser). */
const polyPath = (pts: V2[]): string => { const f = (v: number): string => (Math.round(v * 10) / 10).toString(); let d = `M${f((pts[0] as V2).x)} ${f((pts[0] as V2).y)}`; for (let i = 1; i < pts.length; i++) d += `L${f((pts[i] as V2).x)} ${f((pts[i] as V2).y)}`; return `${d}Z`; };
export const ribbonPath = (r: Ribbon, f: HeadFrame, widthScale = 1, minW = 0.5): string => (r.p.length < 2 ? '' : polyPath(ribbonOutline(r, f, widthScale, minW)));
export const ringPath = (ring: readonly (readonly [number, number])[], f: HeadFrame): string => smoothPath(ring.map(([u, v]) => toCell(f, u, v)), true);
/** Contour d'une tranche de mèche : lissé sur les bords longs, coins vifs aux coupes (`crispPath`). */
export const ringPathCrisp = (ring: readonly (readonly [number, number])[], f: HeadFrame): string => crispPath(ring.map(([u, v]) => toCell(f, u, v)), true);
export const tonePath = (t: ToneMass, f: HeadFrame): string => t.rings.map((r) => ringPath(r, f)).join(' ');
export const solidPath = (sm: SolidMass, f: HeadFrame): string => ringPath(sm.ring, f);

/** Longueur de la ligne moyenne d'un ruban, en hauteurs de tête. */
export function ribbonLength(r: Ribbon): number {
  let s = 0; for (let i = 1; i < r.p.length; i++) s += Math.hypot((r.p[i] as RibbonPoint)[0] - (r.p[i - 1] as RibbonPoint)[0], (r.p[i] as RibbonPoint)[1] - (r.p[i - 1] as RibbonPoint)[1]);
  return s;
}
