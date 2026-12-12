import { clamp, lerp, type P2 } from '../puff/kit';
import { at, makeClump, widthAt, type Clump } from '../hime/clump';

/**
 * MÈCHE FUSELÉE (passe 30) : la primitive de géométrie de la matière par mèche (`material.ts`). Ce n'est PAS un trait ni un « paquet » à bout arrondi : une mèche a trois parties lisibles, héritées de TODO-HAIR-REFERENCE-EXTRACTION.md
 *   TÊTE (racine → `uPeak`) : naît plus étroite (`rootK` × largeur max) et s'évase ; CORPS (jusqu'au début de la queue) : largeur max ; QUEUE (`tail` H avant la pointe) : effilement jusqu'à une pointe FRANCHE (largeur 0).
 * Mesuré (référence 60, 6 mèches fines isolées, docs/HAIR-SLEEK-FAMILY.md) : pointe de 1 px, largeur max 0,027-0,053 W atteinte à 0,14-0,29 W de la pointe. La queue est donc fixée en LONGUEUR ABSOLUE (H), pas en fraction de la mèche : une mèche longue
 * garde un corps plein et la même pointe fine qu'une courte. `hook` : léger crochet de la pointe (la mèche se relève ou se recourbe), 0 = droite.
 * Même contrat que `Clump` (`c`, `w`, `len`) : `slice`, `at`, `widthAt` de `hime/clump.ts` s'appliquent tels quels, donc contour, dégradé, reflet et ombre d'une mèche sont des tranches de la MÊME géométrie.
 */
export interface LockOpts {
  readonly root: P2; readonly tip: P2; readonly fanTop: number; readonly fanTip: number;   // ° à la verticale (+ : vers la droite de l'image)
  readonly peakW: number;      // largeur maximale (H)
  readonly tail: number;       // longueur de la queue effilée (H, absolue)
  readonly uPeak?: number;     // fraction de la longueur où la largeur max est atteinte (défaut 0,3)
  readonly rootK?: number;     // largeur à la racine / largeur max (défaut 0,62 : mesuré 0,34-1,0, médiane 0,74 à 0,28 W de la pointe)
  readonly taperExp?: number; readonly wave?: number; readonly wavePhase?: number; readonly hook?: number; readonly n?: number;
}
export function makeLock(o: LockOpts): Clump {
  const L = Math.hypot(o.tip[0] - o.root[0], o.tip[1] - o.root[1]); const uT = clamp(1 - o.tail / Math.max(L, 1e-6), 0.3, 0.92);
  const base = makeClump({ root: o.root, tip: o.tip, fanTop: o.fanTop, fanTip: o.fanTip, w0: o.peakW, wave: o.wave, wavePhase: o.wavePhase, uTaper: uT, taperExp: o.taperExp ?? 1.05, rootRamp: Math.min(o.uPeak ?? 0.3, uT - 0.05), rootK: o.rootK ?? 0.62, n: o.n ?? 28 });
  if (!o.hook) return base;
  const n = base.c.length - 1; const c = base.c.map((p, i) => { const u = i / n; if (u < 0.74) return p; const nm = normalAt(base, i); const k = o.hook! * ((u - 0.74) / 0.26) ** 2; return [p[0] + nm[0] * k, p[1] + nm[1] * k] as P2; });
  return { c, w: base.w, len: base.len };
}

/** Normale unitaire (tangente tournée de +90°, comme `slice`) au point i. */
export function normalAt(cl: Clump, i: number): P2 {
  const a = cl.c[Math.max(0, i - 1)] as P2; const b = cl.c[Math.min(cl.c.length - 1, i + 1)] as P2; let tx = b[0] - a[0]; let ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m; return [-ty, tx];
}
export interface Frame { readonly p: P2; readonly t: P2; readonly n: P2; readonly w: number }
/** Repère local de la mèche à la fraction u : point central, tangente, normale (+90°), largeur totale. */
export function frameAt(cl: Clump, u: number): Frame {
  const e = 1 / (cl.c.length - 1); const p = at(cl, u); const a = at(cl, Math.max(0, u - e)); const b = at(cl, Math.min(1, u + e)); let tx = b[0] - a[0]; let ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
  return { p, t: [tx, ty], n: [-ty, tx], w: widthAt(cl, u) };
}
/** Source de lumière commune : haut-gauche (observé sur 04 et 60 ; repère image, y vers le bas). */
export const LIGHT: P2 = [-0.6, -0.8];
/** Côté éclairé d'une mèche (+1 : le côté de la +normale), d'après la normale au milieu de la mèche. */
export function litSign(cl: Clump, light: P2 = LIGHT): 1 | -1 { const nm = frameAt(cl, 0.5).n; return nm[0] * light[0] + nm[1] * light[1] >= 0 ? 1 : -1; }
export const lockLength = (cl: Clump): number => { let s = 0; for (let i = 1; i < cl.c.length; i++) s += Math.hypot((cl.c[i] as P2)[0] - (cl.c[i - 1] as P2)[0], (cl.c[i] as P2)[1] - (cl.c[i - 1] as P2)[1]); return s; };
export { lerp };
