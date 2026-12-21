import { prng } from '../vec';

/**
 * OURLET DE NUQUE EN GRANDS LOBES IRRÉGULIERS (passe 46). Constat sur le rendu (`artefacts/hair-pass46/avant`) : l'ourlet de nuque des ondulés et du carré est une RANGÉE DE DENTS de même largeur — `napeHemOffset` découpe la nuque en K cellules ÉGALES (largeur 1/K)
 * et pose une pointe presque centrée dans chacune ; le lissage de la passe 38 (`napeHemSmooth`) n'agit qu'avec `finish.smooth`, que `wavyToSleek` retire : les ondulés gardent les triangles bruts (« rideau plissé »).
 * Ce que disent les références (lecture à l'œil, aucune mesure de contour de nuque : les références montrent des cheveux DEVANT le corps, jamais une nuque) :
 *   05  les longueurs finissent en « quelques grandes extrémités », pas en une frange de filaments uniformes (atlas/05.md : « Les pointes sont regroupées en quelques grandes extrémités ») ;
 *   19  « bords effilés, mais pas toutes les pointes identiques » (atlas/19.md) ; bouts longs, courbes, de longueurs différentes.
 * Descripteurs (DÉDUITS de ces lectures — aucune valeur n'est mesurée sur pixels) : un petit nombre de lobes `n`, de largeurs inégales (log-normales, cv `wCv`), chacun avec sa position de pointe `skew` (PAS centrée), sa longueur `lift`,
 * deux exposants de flanc `qL` / `qR` (flanc = 1 − (1 − s)^q : q = 1 triangle, q = 2 bout arrondi ; deux exposants différents = lobe en nageoire, orienté) et un creux `valley` à sa gauche : profondeur variable, parfois quasi nulle
 * (deux lobes qui se lisent comme UN seul grand bout, comme sur la 05). Une inclinaison d'ensemble `tilt` (H) retire la symétrie. Le décalage rendu reste ≤ 0 (la nuque ne descend jamais sous l'ourlet lisse : invariant du carré) et vaut 0 aux deux extrémités.
 * Flux aléatoire PROPRE (`seed × 4663 + 811`) : aucun tirage existant ne se déplace. Absent (`SleekSpec.nape46`) ⇒ passe 45 octet pour octet.
 */
export interface NapeTip { readonly w: number; readonly skew: number; readonly lift: number; readonly qL: number; readonly qR: number; readonly valley: number }
export interface Nape46Spec { readonly tips: readonly NapeTip[]; readonly endValley: number; readonly tilt: number }
export const NAPE46_RANGES = {
  n: [4, 7] as const,               // DÉDUIT (05 : « quelques grandes extrémités » ; 3-6 donnait 2,8 pointes marquées en moyenne : une courbe sans relief)
  wCv: [0.35, 0.7] as const,        // DÉDUIT : largeurs franchement inégales (l'ancien tirage : cv = 0, cellules égales)
  wMin: 0.09,                       // plancher de largeur d'un lobe (fraction de la nuque) : plus étroit = une dent
  skew: [0.28, 0.72] as const,      // DÉDUIT : position de la pointe dans sa cellule (0,5 = centrée = l'ancien défaut)
  lift: [0, 0.04] as const,         // H, retrait de la pointe sous l'ourlet lisse (ancien : 0-0,03)
  tilt: [-0.025, 0.025] as const,   // H : pente d'ensemble de la ligne des pointes
  valley: [0.02, 0.07] as const,    // H : creux entre deux lobes (log-uniforme ; ancien : 0,03-0,07)
  shallowP: 0.2, shallow: [0.005, 0.013] as const,   // un creux sur cinq est quasi nul : deux lobes = un grand bout
  q: [1.2, 2.7] as const,           // exposant de flanc : 1,2 = pointe presque aiguë, 2,7 = bout très arrondi
  edge: 0.07,                       // fraction de nuque sur laquelle l'ourlet rejoint les panneaux (décalage → 0 sans marche)
  maxLift: 0.045,
} as const;
type R = readonly [number, number];
/** Pointes lisibles minimales de l'ourlet produit (05 : « quelques grandes extrémités ») et essais de retirage. */
export const MIN_TIPS = 3; const MAX_REDRAW = 40;
const smooth01 = (x: number): number => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };

export function sampleNape46(seed: number): Nape46Spec {
  const g = prng(seed * 4663 + 811); const K = NAPE46_RANGES; const u = (r: R): number => r[0] + g() * (r[1] - r[0]);
  const n = Math.round(u(K.n)); const sig = Math.sqrt(Math.log(1 + u(K.wCv) ** 2));
  const gauss = (): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, g()))) * Math.cos(2 * Math.PI * g());
  const raw = Array.from({ length: n }, () => Math.exp(sig * gauss()));
  let w = raw.map((x) => x / raw.reduce((a, b) => a + b, 0)); w = w.map((x) => Math.max(K.wMin, x)); const sw = w.reduce((a, b) => a + b, 0); w = w.map((x) => x / sw);
  const valley = (): number => (g() < K.shallowP ? u(K.shallow) : Math.exp(Math.log(K.valley[0]) + g() * (Math.log(K.valley[1]) - Math.log(K.valley[0]))));
  let tips: NapeTip[] = w.map((wi) => ({ w: wi, skew: u(K.skew), lift: u(K.lift), qL: u(K.q), qR: u(K.q), valley: valley() }));
  const endValley0 = valley(); const tilt = u(K.tilt);
  // GARDE-FOU DE LECTURE, mesuré sur la SORTIE : deux lobes larges à creux faibles fondent en un plateau (graine 17 : une seule pointe lisible ; 47 graines sur 400 sous 3 pointes), et aucun seuil sur un paramètre ne l'attrape.
  // On mesure donc l'ourlet produit (`napeStyle`) et on retire creux et retraits tant qu'il a moins de `MIN_TIPS` pointes. Tirages pris EN FIN de flux (aucun tirage ci-dessus ne bouge) ; au plus `MAX_REDRAW` essais, déterministes.
  let endValley = endValley0; for (let k = 0; k < MAX_REDRAW && napeStyle(napeHem46({ tips, endValley, tilt })).n < MIN_TIPS; k++) { tips = tips.map((t) => ({ ...t, valley: u(K.valley), lift: u(K.lift) })); endValley = u(K.valley); }
  return { tips, endValley, tilt };
}

/** Décalage vertical (H, ≤ 0) à AJOUTER à l'arc de l'ourlet, `a` ∈ [0, 1] de la gauche à la droite de la nuque. Même contrat que `napeHemOffset`. */
export function napeHem46(S: Nape46Spec): (a: number) => number {
  const K = NAPE46_RANGES; const n = S.tips.length; const X: number[] = [0]; for (const t of S.tips) X.push((X[X.length - 1] as number) + t.w);
  const lift = S.tips.map((t, i) => Math.max(0, Math.min(K.maxLift, t.lift + S.tilt * (((X[i] as number) + (X[i + 1] as number)) / 2 - 0.5))));
  // creux j (0 = bord gauche, n = bord droit) : plus haut que les deux pointes voisines (décalage négatif)
  const V = Array.from({ length: n + 1 }, (_, j) => { const nb = Math.max(j > 0 ? (lift[j - 1] as number) : 0, j < n ? (lift[j] as number) : 0); return nb + (j < n ? (S.tips[j] as NapeTip).valley : S.endValley); });
  return (a: number): number => {
    const x = Math.max(0, Math.min(1 - 1e-9, a)); let i = 0; while (i < n - 1 && x >= (X[i + 1] as number)) i++;
    const t = S.tips[i] as NapeTip; const x0 = X[i] as number; const x1 = X[i + 1] as number; const p = x0 + t.skew * (x1 - x0);
    const left = x < p; const s = left ? (x - x0) / Math.max(1e-9, p - x0) : (x1 - x) / Math.max(1e-9, x1 - p); const q = left ? t.qL : t.qR; const top = 1 - Math.pow(1 - Math.max(0, Math.min(1, s)), q);
    const vOff = -(left ? (V[i] as number) : (V[i + 1] as number)); const aOff = -(lift[i] as number);
    const edge = smooth01(Math.min(1, a / K.edge, (1 - a) / K.edge));
    return (vOff + (aOff - vOff) * top) * edge;
  };
}

/**
 * ESTIMATEUR DE PÉRIODICITÉ d'un ourlet (le MÊME pour l'ancien et le nouveau, c'est ce qui rend l'avant / après comparable). Échantillonne le décalage sur [0, 1], retient les pointes (maxima locaux du décalage, hors 0,06 de chaque bord : jonction avec les panneaux)
 * dont la proéminence (hauteur au-dessus du creux le plus haut des deux côtés) vaut au moins `minProm` H, et rend : nombre de pointes, cv des écarts entre pointes, cv des proéminences, plus petit écart (fraction de la nuque), part de pointes « aiguës » (largeur à mi-proéminence < 0,05 de la nuque),
 * et la PÉRIODICITÉ (pic d'autocorrélation normalisée du décalage entre les écarts 0,08 et 0,5 de la nuque). Le cv des écarts, seul, ne vaut rien avec 2-3 pointes (un seul écart : cv = 0 par construction) ; l'autocorrélation distingue une scie (≈ 0,8-1) d'un ourlet irrégulier.
 */
export interface NapeStyle { readonly n: number; readonly gapCv: number; readonly promCv: number; readonly minGap: number; readonly sharp: number; /** pic d'autocorrélation du signal (écart 0,08-0,5 de la nuque) : ≈ 1 = motif qui se répète (scie), valable quelle que soit la quantité de pointes (le cv des écarts ne l'est pas avec 2-3 pointes) */ readonly periodicity: number }
export function napeStyle(f: (a: number) => number, minProm = 0.008): NapeStyle {
  const M = 600; const v: number[] = []; for (let i = 0; i <= M; i++) { const r = f(Math.min(1 - 1e-6, Math.max(1e-6, i / M))); v.push(Number.isFinite(r) ? r : 0); }
  const lo = Math.round(0.06 * M); const hi = Math.round(0.94 * M); const peaks: { i: number; prom: number; fw: number }[] = [];
  for (let i = lo; i <= hi; i++) {
    if (!((v[i] as number) > (v[i - 1] as number) - 1e-12 && (v[i] as number) > (v[i + 1] as number) + 1e-12 && (v[i] as number) >= (v[i - 1] as number))) continue;
    let l = i; let lm = v[i] as number; while (l > 0 && (v[l - 1] as number) <= (v[i] as number) + 1e-12) { l--; lm = Math.min(lm, v[l] as number); }
    let r = i; let rm = v[i] as number; while (r < M && (v[r + 1] as number) <= (v[i] as number) + 1e-12) { r++; rm = Math.min(rm, v[r] as number); }
    const prom = (v[i] as number) - Math.max(lm, rm); if (prom < minProm) continue;
    const half = (v[i] as number) - prom / 2; let a = i; while (a > 0 && (v[a] as number) > half) a--; let b = i; while (b < M && (v[b] as number) > half) b++;
    peaks.push({ i, prom, fw: (b - a) / M });
  }
  const gaps = peaks.slice(1).map((p, k) => (p.i - (peaks[k] as { i: number }).i) / M); const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const cv = (a: number[]): number => { const m = mean(a); return m > 1e-9 ? Math.sqrt(mean(a.map((x) => (x - m) ** 2))) / m : 0; };
  // corrélation de PEARSON entre le signal et lui-même décalé (toujours dans [-1, 1]) : chaque moitié est recentrée et normalisée sur SON recouvrement
  const w0 = Math.round(0.06 * M); const w1 = Math.round(0.94 * M); const seg = v.slice(w0, w1 + 1); let per = 0;
  for (let lag = Math.round(0.08 * M); lag <= Math.round(0.5 * M); lag++) {
    const A = seg.slice(0, seg.length - lag); const B = seg.slice(lag); const ma = mean(A); const mb = mean(B); let ab = 0; let aa = 0; let bb = 0;
    for (let k = 0; k < A.length; k++) { const x = (A[k] as number) - ma; const y = (B[k] as number) - mb; ab += x * y; aa += x * x; bb += y * y; }
    if (aa > 1e-12 && bb > 1e-12) per = Math.max(per, ab / Math.sqrt(aa * bb));
  }
  return { n: peaks.length, gapCv: cv(gaps), promCv: cv(peaks.map((p) => p.prom)), minGap: gaps.length ? Math.min(...gaps) : 1, sharp: peaks.length ? peaks.filter((p) => p.fw < 0.05).length / peaks.length : 0, periodicity: per };
}
