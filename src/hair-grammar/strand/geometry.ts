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
  readonly tipShape?: number;  // passe 41 : bout ARRONDI (exposant de super-ellipse, voir `ClumpOpts.tipShape`) ; absent = effilement d'avant, mêmes octets
  readonly tipW?: number;      // passe 40 : bout COUPÉ — largeur conservée à la pointe (fraction de `peakW`, défaut 0 = pointe franche, mêmes octets que les passes 30-39)
  readonly swing?: SwingOpts;  // passe 33 : ondulation de GRANDE amplitude (absente = mèche des passes 30-32, mêmes octets)
}
/**
 * ONDULATION D'UNE MÈCHE (passe 33). `wave` (`makeClump`) est UNE période amortie aux deux bouts, amplitude ≤ 0,05 H : elle ne sait pas faire les ondes de la référence 06 (carré ondulé : écart type du bord 0,024 H, longueur d'onde 0,37 H, mesurés) ni les boucles ouvertes des pointes.
 * Ici la mèche est déplacée le long de sa NORMALE : d(u) = amp · env(u) · sin(2π · cycles · (u − from) + phase) + flick · sm((u − 0,78) / 0,22)². L'enveloppe `env` monte de 0 (en `from`) à 1 sur 0,3 de la mèche : la racine reste accrochée au crâne, l'onde s'installe vers le corps ;
 * `flick` (H, signé le long de la normale) relève ou rentre la pointe sans rien couper (c'est le retournement des pointes de 06).
 * BORNE : une onde de courbure trop forte fait recouper le contour de la mèche (rayon de courbure < demi-largeur) et la pièce est alors ÉCARTÉE par `acc` : trou dans la matière. `maxSwingAmp` donne l'amplitude maximale telle que le rayon de courbure de l'onde reste ≥ 1,3 demi-largeur ; `makeLock` l'applique.
 */
export interface SwingOpts { readonly amp: number; readonly cycles: number; readonly phase: number; readonly from?: number; readonly flick?: number }
export const maxSwingAmp = (len: number, cycles: number, halfW: number): number => { const k = (2 * Math.PI * Math.max(0.3, cycles)) / Math.max(len, 1e-6); return 1 / (k * k * 1.3 * Math.max(halfW, 1e-4)); };
const smooth01 = (x: number): number => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
export function makeLock(o: LockOpts): Clump {
  const L = Math.hypot(o.tip[0] - o.root[0], o.tip[1] - o.root[1]); const uT = clamp(1 - o.tail / Math.max(L, 1e-6), 0.3, 0.92);
  const base = makeClump({ root: o.root, tip: o.tip, fanTop: o.fanTop, fanTip: o.fanTip, w0: o.peakW, wave: o.wave, wavePhase: o.wavePhase, uTaper: uT, taperExp: o.taperExp ?? 1.05, tipW: o.tipW, tipShape: o.tipShape, rootRamp: Math.min(o.uPeak ?? 0.3, uT - 0.05), rootK: o.rootK ?? 0.62, n: o.n ?? 28 });
  if (!o.hook && !o.swing) return base;
  const n = base.c.length - 1; const sw = o.swing; const from = sw?.from ?? 0.1;
  const A = sw ? Math.min(Math.abs(sw.amp), maxSwingAmp(L, sw.cycles, o.peakW / 2)) * Math.sign(sw.amp || 1) : 0;   // amplitude bornée par la courbure
  const c = base.c.map((p, i) => {
    const u = i / n; let d = 0;
    if (o.hook && u >= 0.74) d += o.hook * ((u - 0.74) / 0.26) ** 2;
    if (sw) d += A * smooth01((u - from) / 0.3) * Math.sin(2 * Math.PI * sw.cycles * (u - from) + sw.phase) + (sw.flick ?? 0) * smooth01((u - 0.78) / 0.22) ** 2;
    if (d === 0) return p; const nm = normalAt(base, i); return [p[0] + nm[0] * d, p[1] + nm[1] * d] as P2;
  });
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
