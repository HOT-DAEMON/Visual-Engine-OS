import { mulberry32 } from '../../../core/prng';

/**
 * PLAN CROISÉ PAR PAIRES (glouton, déterministe) : le produit cartésien compte des millions de cas, on couvre TOUTES LES PAIRES
 * de valeurs entre deux facteurs quelconques. Sert les campagnes des deux moteurs.
 */
export type Factors = Readonly<Record<string, readonly unknown[]>>;
export type Case<F extends Factors> = { [K in keyof F]: F[K][number] };

export function pairwise<F extends Factors>(factors: F, seed = 1): Case<F>[] {
  const names = Object.keys(factors), sizes = names.map((n) => factors[n]!.length), rnd = mulberry32(seed);
  const open = new Set<string>();
  for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) for (let i = 0; i < sizes[a]!; i++) for (let j = 0; j < sizes[b]!; j++) open.add(`${a}:${i},${b}:${j}`);
  const out: Case<F>[] = [];
  while (open.size) {
    let best: number[] = [], bestKeys: string[] = [];
    // La première paire non couverte est imposée (la boucle termine), le reste est choisi parmi des tirages.
    const [first, second] = (open.values().next().value as string).split(',').map((s) => s.split(':').map(Number));
    for (let trial = 0; trial < 40; trial++) {
      const c = sizes.map((s) => Math.floor(rnd() * s));
      c[first![0]!] = first![1]!; c[second![0]!] = second![1]!;
      const keys: string[] = [];
      for (let a = 0; a < c.length; a++) for (let b = a + 1; b < c.length; b++) { const k = `${a}:${c[a]},${b}:${c[b]}`; if (open.has(k)) keys.push(k); }
      if (keys.length > bestKeys.length) { best = c; bestKeys = keys; }
    }
    for (const k of bestKeys) open.delete(k);
    out.push(Object.fromEntries(names.map((n, i) => [n, factors[n]![best[i]!]])) as Case<F>);
  }
  return out;
}
export const pairCount = (factors: Factors): number => { const s = Object.values(factors).map((f) => f.length); return s.reduce((t, a, i) => t + s.slice(i + 1).reduce((u, b) => u + a * b, 0), 0); };
