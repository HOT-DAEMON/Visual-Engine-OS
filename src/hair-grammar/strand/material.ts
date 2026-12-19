import type { Accessory } from '../ribbon';
import { clamp, type P2 } from '../puff/kit';
import { slice, type Clump } from '../hime/clump';
import { selfCrossings } from '../buns/verify';
import { frameAt, litSign } from './geometry';

/**
 * MATIÈRE D'UNE MÈCHE (passe 30) : ce que la lumière fait à UNE mèche, indépendamment de la coupe. Données de départ = le tutoriel « reflet selon le sens des mèches » (référence 60, docs/HAIR-SLEEK-FAMILY.md), mesurées sur pixels :
 *   - le REFLET est une bande ÉTROITE (≈ 0,06 de la longueur) PERPENDICULAIRE au sens de la mèche, à bord en PEIGNE (2-4 dents par largeur de mèche, amplitude ≈ 0,3 de la largeur de la bande) ; il est plus clair et désaturé, sans changement de teinte ;
 *   - juste DERRIÈRE le reflet, une OMBRE (−35 % de luminance) à 0,10-0,15 de la longueur, qui se résorbe sur 0,27-0,33 ; avant le reflet la mèche garde son ton de base ;
 *   - la racine est plus sombre (ombre d'implantation), la pointe un peu plus sombre aussi (−0,12 L mesuré sur 04 / 47) ; le long de la mèche le ton dérive de `drift` (dégradé racine → pointe) ;
 *   - en travers, le modelé est CYLINDRIQUE : un côté éclairé (la source est en haut à gauche), un liseré d'ombre de l'autre côté.
 * Chaque effet est une TRANCHE (`slice`) de la géométrie de la mèche : changer la courbe ou la largeur de la mèche déplace tout ensemble. Le rendu est POSTÉRISÉ (cel-shading, comme les références) : les dégradés sont des bandes de 6 niveaux de gris.
 * Les gris sont ceux de la palette de l'hôte (`gray` → couleur des cheveux) ; le gain du reflet est une RÈGLE POSÉE puis étalonnée sur le rendu (boucle fermée : scripts/hair-grammar/swatch-closed-loop.ts), pas une constante physique.
 */
export interface StrandMaterial {
  readonly base: number; readonly drift: number; readonly rootAO: number; readonly tipShade: number; readonly tint: number;   // gris du corps ; dérive racine → pointe ; assombrissement racine (0-0,5) ; delta de gris en pointe ; décalage propre à la mèche
  readonly hl: boolean; readonly hlU: number; readonly hlW: number; readonly hlGain: number; readonly hlOff: number; readonly teeth: number; readonly amp: number;   // reflet : présence, position / largeur (fractions), gain de gris, décalage latéral, dents, amplitude du peigne
  readonly trough: number; readonly troughAfter: number; readonly recovery: number;   // ombre derrière le reflet : profondeur relative, distance, résorption (fractions de la mèche)
  readonly cyl: number; readonly fibres: number; readonly fibreContrast: number;   // modelé cylindrique (gris) ; nombre de brins visibles ; contraste des brins (gris)
  readonly cgrow?: number;   // passe 33 : croissance du contraste racine → pointe (absent = 1 = comportement des passes 30-32)
  readonly hlLen?: number;   // passe 33 : allongement du reflet le long de la mèche (× ; absent = 1) : sur des mèches ondulées, un reflet en pastille est un autocollant, il faut un filet qui court
}
/** Facteur de contraste à la fraction u : 1 à la racine, `cgrow` à la pointe (mesuré sur 06 : ×1,7). Absent : 1 partout. */
export const contrastAt = (M: { readonly cgrow?: number }, u: number): number => 1 + ((M.cgrow ?? 1) - 1) * clamp(u, 0, 1);
export interface PaintCtx { readonly toUV: (s: number, t: number) => readonly [number, number]; /** passe 42 : tranches à COINS VIFS (`crispPath`) ; absent = contour lissé d'avant, mêmes octets */ readonly crisp?: boolean }
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
export const sm = (x: number): number => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const STEP = 6;   // niveaux de gris par marche de la postérisation
export const quant = (g: number): number => Math.round(g / STEP) * STEP;
/** Une pièce dont le contour se recoupe (courbure forte d'une mèche : ~1 pièce sur 10⁵, graine 85 de la passe 30) est ÉCARTÉE : un polygone non simple se remplit de travers (règle pair-impair), pire qu'un trou de 0,012 de mèche (les bandes se recouvrent et les masses pleines sont dessous). */
export const acc = (ctx: PaintCtx, kind: string, ring: readonly P2[], gray: number): Accessory[] => { if (ring.length < 3) return []; const uv = ring.map((p) => ctx.toUV(p[0], p[1])).map(([u, v]) => [r4(u), r4(v)] as const); return selfCrossings(uv as unknown as P2[]) > 0 ? [] : [{ kind, ring: uv, gray: Math.round(clamp(gray, 25, 235)), ...(ctx.crisp ? { crisp: true } : {}) }]; };

/**
 * BOUCLE FERMÉE gris → luminance (passe 30). Les rapports mesurés sur la référence 60 (creux derrière le reflet = 0,62-0,70 de la LUMINANCE du corps) sont des rapports de luminance ; la palette de l'hôte (`hairPalette`) n'est pas linéaire en gris. Sur les cheveux foncés (#2a1d18 : 50 → 30, 74 → 40, 120 → 58, 200 → 86, 235 → 97) elle est
 * presque affine : luminance ≈ 12 + 0,362 × gris (écart max 2 mesuré, tests/hair-sleek.test.ts le revérifie sur la vraie palette). Le creux est donc appliqué en LUMINANCE puis reconverti en gris. LIMITE CONNUE : sur les cheveux clairs la palette est plus plate (rouge : 61 → 118, blond : 119 → 180),
 * le même gris y donne un creux et un reflet moins contrastés ; la mesure de 60 (cheveux rouges, contraste 3,08) n'y est pas atteignable : docs/HAIR-PASS30-REMAINING.md.
 */
export const PAL_FIT = { a: 12, b: 0.362 } as const;
export const GRAY_MIN = 25;
export const lumOf = (g: number): number => PAL_FIT.a + PAL_FIT.b * g;
export const grayOf = (l: number): number => (l - PAL_FIT.a) / PAL_FIT.b;

/** Gris du CORPS à la fraction u (sans le reflet) : dérive, ombre de racine, creux derrière le reflet, ombre de pointe. */
export function tonal(M: StrandMaterial, u: number, withTrough = true): number {
  let g = M.base + M.tint + M.drift * (u - 0.5);
  g *= 1 - M.rootAO * Math.exp(-((u / 0.16) ** 2));
  // passe 38 : `withTrough = false` pour une mèche dont le reflet SUIT la mèche (rubans) : le creux derrière le reflet a été mesuré sur un reflet TRANSVERSAL (réf. 60) ; derrière un ruban il n'a pas lieu d'être et fait une coupe horizontale franche à mi-hauteur du rideau (carré, graine 7)
  if (M.hl && withTrough) { const u0 = M.hlU + M.hlW / 2; const u1 = M.hlU + M.troughAfter; const u2 = u1 + M.recovery; const d = u < u0 ? 0 : u < u1 ? sm((u - u0) / (u1 - u0)) : u < u2 ? 1 - sm((u - u1) / (u2 - u1)) : 0; g = Math.max(GRAY_MIN, grayOf((1 - Math.min(0.95, M.trough * contrastAt(M, u)) * d) * lumOf(g))); }
  return g + M.tipShade * sm((u - 0.68) / 0.32);
}

/** Tranches successives de gris constant (posterisation de `tonal` + `delta`) : une bande par marche, légèrement recouvertes pour qu'aucun fil de fond ne passe entre deux bandes. */
function bands(cl: Clump, M: StrandMaterial, ctx: PaintCtx, kind: string, u0: number, u1: number, kw: number, off: number, delta: number, inset: number): Accessory[] {
  const N = 40; const out: Accessory[] = []; let a = u0; let ga = quant(tonal(M, u0) + delta);
  for (let i = 1; i <= N; i++) {
    const u = u0 + ((u1 - u0) * i) / N; const gu = quant(tonal(M, u) + delta);
    if (gu !== ga || i === N) { out.push(...acc(ctx, kind, slice(cl, a, Math.min(1, u + 0.012), kw, off, inset), ga)); a = u; ga = gu; }
  }
  return out;
}

/** Reflet : bande entre `uh ± hw/2`, sur la largeur `off ± kw`, dont les DEUX bords sont en peigne (abscisse de chaque dent tirée une fois). La bande ne se croise jamais : bord haut ≤ uh − 0,15 hw, bord bas ≥ uh + 0,15 hw. */
function comb(cl: Clump, g: () => number, uh: number, hw: number, off: number, kw: number, teeth: number, amp: number): P2[] {
  const J = Math.max(5, Math.round(teeth * 3) + 2); const top: P2[] = []; const bot: P2[] = []; const a0 = clamp(off - kw, -0.92, 0.92); const a1 = clamp(off + kw, -0.92, 0.92);
  for (let j = 0; j <= J; j++) {
    const a = a0 + ((a1 - a0) * j) / J; const ut = clamp(uh - hw / 2 + (g() - 0.5) * 2 * amp * hw, 0.01, uh - 0.15 * hw); const ub = clamp(uh + hw / 2 + (g() - 0.5) * 2 * amp * hw, uh + 0.15 * hw, 0.99);
    const ft = frameAt(cl, ut); const fb = frameAt(cl, ub); top.push([ft.p[0] + (ft.n[0] * a * ft.w) / 2, ft.p[1] + (ft.n[1] * a * ft.w) / 2]); bot.push([fb.p[0] + (fb.n[0] * a * fb.w) / 2, fb.p[1] + (fb.n[1] * a * fb.w) / 2]);
  }
  return [...top, ...bot.reverse()];
}

/**
 * Pièces d'une mèche, de l'ombre vers la lumière : corps en bandes → côté éclairé (deux marches) → liseré d'ombre → brins → reflet en peigne → cœur du reflet. `g` : tirage propre à la mèche (déterministe).
 * Une mèche trop fine (< 0,012 H de large au point du reflet) n'a pas de reflet : il ne tiendrait pas dans la largeur.
 */
export function lockLayers(cl: Clump, M: StrandMaterial, g: () => number, ctx: PaintCtx, kind: string, inset = 0.006, hlSpan = 0.55): Accessory[] {
  const lit = litSign(cl); const out: Accessory[] = [];
  out.push(...bands(cl, M, ctx, `${kind}-band`, 0.0, 1, 1, 0, 0, inset));
  out.push(...bands(cl, M, ctx, `${kind}-lit`, 0.05, 0.9, 0.5, lit * 0.5, M.cyl, 0), ...bands(cl, M, ctx, `${kind}-lit2`, 0.1, 0.8, 0.2, lit * 0.76, M.cyl * 1.7, 0));
  out.push(...bands(cl, M, ctx, `${kind}-rim`, 0.06, 0.92, 0.26, -lit * 0.72, -M.cyl * 0.9, 0));
  for (let i = 0; i < M.fibres; i++) {   // brins : filets plus clairs ou plus sombres, répartis sur la largeur, qui courent sur une partie de la mèche
    const off = (i + 0.5) / M.fibres * 1.6 - 0.8 + (g() - 0.5) * 0.12; const a = 0.04 + g() * 0.25; const b = clamp(a + 0.35 + g() * 0.5, a + 0.2, 0.97); const dark = g() < 0.4;
    out.push(...acc(ctx, `${kind}-fibre`, slice(cl, a, b, 0.045, off, 0), quant(tonal(M, (a + b) / 2) + (dark ? -1 : 1) * M.fibreContrast * (0.6 + 0.8 * g()))));
  }
  if (M.hl) {
    const f = frameAt(cl, M.hlU); if (f.w >= 0.012) {
      const base = tonal(M, M.hlU); const off = M.hlOff * lit;
      out.push(...acc(ctx, `${kind}-hl`, comb(cl, g, M.hlU, M.hlW, off, hlSpan, M.teeth, M.amp), base + M.hlGain));
      out.push(...acc(ctx, `${kind}-core`, comb(cl, g, M.hlU, M.hlW * 0.45, off, hlSpan * 0.55, Math.max(1, M.teeth - 1), M.amp * 0.8), base + M.hlGain * 1.3));
    }
  }
  return out;
}
