import { irisLoad, type IrisLoad } from '../geometry/eye/iris-load';

/**
 * JUGE ARTISTIQUE DES VARIANTES D'IRIS (passe 54). Jusqu'ici le tirage des axes ne regardait pas le résultat : la combinaison « nombre + taille + motifs ajoutés » pouvait recouvrir
 * plus d'un disque de plus que la famille et noyer son dessin. Le juge compare la variante à SA famille (variante 0) avec la mesure partagée `irisLoad`, et la ramène dans le budget
 * sans annuler les axes de couleur, de trajectoire, d'inclinaison, de bordure ni de continuité :
 *  1. les nombres et tailles des couches de la famille reviennent vers la référence (quart par quart) ;
 *  2. puis les motifs ajoutés rapetissent ; le second est retiré, le premier reste (l'axe `extras` garde un effet) ;
 *  3. trop de familles de teintes : les motifs ajoutés repassent en blanc et en clair de la teinte de l'iris.
 */
export const IRIS_BUDGET = { coverGain: 1.35, coverMargin: 0.12, centralMargin: 0.05, hueMargin: 2 } as const;

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const round = (v: number): number => Math.round(v * 1000) / 1000;

export function irisBudgetOf(canonical: IrisLoad): IrisLoad {
  return { cover: canonical.cover * IRIS_BUDGET.coverGain + IRIS_BUDGET.coverMargin, central: canonical.central + IRIS_BUDGET.centralMargin, hues: canonical.hues + IRIS_BUDGET.hueMargin };
}

export const withinBudget = (load: IrisLoad, budget: IrisLoad): boolean => load.cover <= budget.cover && load.central <= budget.central && load.hues <= budget.hues;

/** Champs qui font la charge d'un motif : interpolés vers la famille. */
const WEIGHT_KEYS = ['count', 'length', 'width', 'size', 'elong', 'strokeWidth', 'outer', 'petals'] as const;
const INTEGER = new Set(['count', 'petals']);
function toward(layer: Obj, canon: Obj | undefined, t: number): Obj {
  if (!canon) return layer;
  const out = { ...layer };
  for (const k of WEIGHT_KEYS) if (typeof layer[k] === 'number' && typeof canon[k] === 'number' && layer[k] > canon[k]) { const v = layer[k] + (canon[k] - layer[k]) * t; out[k] = INTEGER.has(k) ? Math.round(v) : round(v); }
  // Motif rapproché du centre par l'axe `path` : il repart vers sa place (la pupille doit rester dégagée).
  for (const k of ['radius', 'rho'] as const) if (typeof layer[k] === 'number' && typeof canon[k] === 'number' && layer[k] < canon[k]) out[k] = round(layer[k] + (canon[k] - layer[k]) * t);
  if (layer.path && canon.path && layer.path !== canon.path && t === 1) { out.path = canon.path; out.span = canon.span; }
  // Trait ajouté par l'axe `border` / `continuity` à un motif qui n'en avait pas : affiné plutôt que retiré.
  if (out.stroke && !canon.stroke && typeof out.strokeWidth === 'number') out.strokeWidth = round(Math.max(0.006, out.strokeWidth * (1 - 0.6 * t)));
  return out;
}

/** Variante jugée. `canonical` et `varied` sont les détails d'iris (mêmes couches, dans le même ordre ; les motifs ajoutés sont à la fin des ornements). */
export function judgeIrisDetail(canonical: Obj, varied: Obj, seed: number, tint: { readonly light: string; readonly pale: string }): Obj {
  const budget = irisBudgetOf(irisLoad(canonical, seed));
  if (withinBudget(irisLoad(varied, seed), budget)) return varied;
  const own = (canonical.ornaments ?? []).length as number;
  let out: Obj = varied;
  for (const t of [0.25, 0.5, 0.75, 1]) {
    out = { ...varied };
    for (const key of ['ornaments', 'motifs', 'grain', 'filaments'] as const) if (varied[key]) out[key] = (varied[key] as Obj[]).map((l, i) => (key === 'ornaments' && i >= own ? l : toward(l, canonical[key]?.[i], t)));
    if (withinBudget(irisLoad(out, seed), budget)) break;
  }
  const extrasOf = (d: Obj): Obj[] => ((d.ornaments ?? []) as Obj[]).slice(own);
  const withExtras = (d: Obj, extras: Obj[]): Obj => ({ ...d, ornaments: [...((d.ornaments ?? []) as Obj[]).slice(0, own), ...extras] });
  if (irisLoad(out, seed).hues > budget.hues && extrasOf(out).length) out = withExtras(out, extrasOf(out).map((o) => ({ ...o, color: tint.pale, color2: tint.light, stroke: o.stroke ? tint.pale : null })));
  for (let step = 0; step < 6 && extrasOf(out).length && !withinBudget(irisLoad(out, seed), budget); step++) {
    let extras = extrasOf(out);
    if (step === 2 && extras.length > 1) extras = extras.slice(0, 1);
    out = withExtras(out, extras.map((o) => ({ ...o, length: round(Math.max(0.012, o.length * 0.8)), width: round(Math.max(0.004, o.width * 0.8)), count: Math.max(1, Math.round(o.count * 0.85)) })));
  }
  return out;
}
