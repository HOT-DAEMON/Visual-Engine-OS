import { hexOf, labRgb, toLab } from '../../relief/oklab';
import { prng } from '../vec';
import { COLOR_MEASURE } from './color-data';
import { widenBounds, type Range, type Verdict } from './family';
import type { Tagged } from './material';

/**
 * DESCRIPTEURS DE COULEUR PAR RÉFÉRENCE (passe 26, docs/HAIR-COLOR-MEASURE.md, docs/HAIR-COLOR-RENDER.md). Les nombres viennent de `scripts/hair-grammar/measure-color.py` (`color-data.ts`, généré) : racine → pointe (distance au crâne
 * du moteur, `repr/restitute.ts#skullFieldOf`) et reflets locaux. Ils remplacent les `rootTip` / `highlights` jusqu'ici `unknown` de `material.ts` pour les références mesurées (les autres restent `unknown`, jamais devinés).
 * Une référence = UN échantillon ; les plages de famille s'élargissent avec `widenBounds` (règle unique de `family.ts`). Le plan de couleur (`samplePlan`) produit des champs EXISTANTS du schéma (`look.tipColor`, `look.tipReach`) :
 * le moteur principal les honore déjà (`hair-look.ts`) et la couche de rubans les lit (`gradientPalette`) — rien n'est recodé ici.
 */
export interface RootTip { readonly dL: number; readonly dC: number; readonly dHue: number; readonly d98: number; readonly visibleShare: number; readonly bins: number }
export interface Highlights { readonly absent: boolean; readonly share: number; readonly length?: number; readonly width?: number; readonly elong?: number; readonly hardness?: number; readonly dL?: number; readonly upperShare?: number }
export interface ColorDescriptor { readonly id: string; readonly style: string; readonly topology: string; readonly rootTip: Tagged<RootTip>; readonly highlights: Tagged<Highlights> }
interface Raw { style: string; topology: string; rootTip: { state: string; d98?: number; dL?: { value: number }; dC?: { value: number }; dHue?: { value: number }; visibleShare?: number; stops?: readonly unknown[] }; highlights: { absent?: boolean; share: number; length?: number; width?: number; elong?: number; hardness?: number; dL?: number; upperShare?: number } }
const RAW = COLOR_MEASURE as unknown as Record<string, Raw>;
export const COLOR_IDS: readonly string[] = Object.keys(RAW);

export function colorOf(id: string): ColorDescriptor | null {
  const r = RAW[id]; if (!r) return null; const t = r.rootTip; const h = r.highlights;
  const rootTip: Tagged<RootTip> = t.state === 'derived' && t.dL && t.dC && t.dHue ? { state: 'derived', value: { dL: t.dL.value, dC: t.dC.value, dHue: t.dHue.value, d98: t.d98 ?? NaN, visibleShare: t.visibleShare ?? NaN, bins: t.stops?.length ?? 0 } } : { state: 'unknown' };
  const hl: Tagged<Highlights> = { state: 'observed', value: { absent: !!h.absent, share: h.share, length: h.length, width: h.width, elong: h.elong, hardness: h.hardness, dL: h.dL, upperShare: h.upperShare } };
  return { id, style: r.style, topology: r.topology, rootTip, highlights: hl };
}

/** Plancher de largeur de chaque axe de la famille de dégradés (de l'ordre de l'erreur de mesure) : ΔL 0,05 ; Δchroma 0,02 ; Δteinte 8°. */
export const COLOR_AXES = { dL: 0.05, dC: 0.02, dHue: 8 } as const;
export type ColorAxis = keyof typeof COLOR_AXES;
export interface ColorFamily { readonly ids: readonly string[]; readonly ranges: Readonly<Record<ColorAxis, Range>> }
/** Famille « dégradé racine → pointe » : les références LIBRES (non attachées) dont le dégradé est dérivé ; `ids` filtre. n = 1 → plancher seul (pas d'étendue devinée). */
export function colorFamily(ids: readonly string[] = COLOR_IDS): ColorFamily {
  const ds = ids.map(colorOf).filter((d): d is ColorDescriptor => !!d && d.rootTip.state === 'derived'); const n = ds.length;
  const range = (k: ColorAxis): Range => { const v = ds.map((d) => d.rootTip.value![k]); const lo = n ? Math.min(...v) : 0; const hi = n ? Math.max(...v) : 0; return { ...widenBounds(lo, hi, n, COLOR_AXES[k], true), n }; };
  return { ids: ds.map((d) => d.id), ranges: { dL: range('dL'), dC: range('dC'), dHue: range('dHue') } };
}

export interface ColorPlan { readonly root: string; readonly tip: string; readonly reach: number; readonly delta: { readonly dL: number; readonly dC: number; readonly dHue: number } }
/** Marge intérieure du tirage (fraction de la plage de chaque côté) : la quantification en hex et l'écrêtage de gamut déplacent la teinte de ≈ 1° ; le plan reste dans la famille après l'aller-retour. */
export const INNER = 0.1;
const wrap = (d: number): number => ((d + 540) % 360) - 180;
/** Décale une couleur en OKLCH : L + dL, chroma + dC (≥ 0), teinte + dHue ; hors gamut → chroma réduite (la clarté et la teinte sont gardées). */
export function shiftColor(hex: string, dL: number, dC: number, dHue: number): string {
  const c = toLab(hex); const C0 = Math.hypot(c.a, c.b); const h0 = Math.atan2(c.b, c.a); const L = Math.min(0.98, Math.max(0.05, c.L + dL));
  for (let k = 0; k <= 10; k++) {
    const C = Math.max(0, C0 + dC) * (1 - k / 10); const h = h0 + (dHue * Math.PI) / 180; const rgb = labRgb({ L, a: C * Math.cos(h), b: C * Math.sin(h) });
    if (rgb.every((v) => v >= -0.5 && v <= 255.5) || k === 10) return hexOf(rgb.map((v) => Math.min(255, Math.max(0, v))));
  }
  return hex;
}
/** Mesure d'un plan existant dans l'espace des descripteurs (même définition que `RootTip`). */
export function deltaOf(root: string, tip: string): ColorPlan['delta'] {
  const a = toLab(root); const b = toLab(tip); return { dL: b.L - a.L, dC: Math.hypot(b.a, b.b) - Math.hypot(a.a, a.b), dHue: wrap(((Math.atan2(b.b, b.a) - Math.atan2(a.b, a.a)) * 180) / Math.PI) };
}
/** Plan déterministe DANS la famille : delta tiré dans les plages (graine) ; portée du dégradé (`look.tipReach`) 0,6-0,95. `opts.fixed` impose un axe (ex. `{ dL: 0.3 }`) — sorti de la plage il ne vérifie plus `checkPlan`. */
export function samplePlan(seed: number, root: string, fam: ColorFamily = colorFamily(), fixed: Partial<ColorPlan['delta']> = {}): ColorPlan {
  const r = prng(seed); const at = (k: ColorAxis): number => { const { lo, hi } = fam.ranges[k]; const m = (hi - lo) * INNER; return fixed[k] ?? lo + m + r() * (hi - lo - 2 * m); };
  const delta = { dL: at('dL'), dC: at('dC'), dHue: at('dHue') }; const reach = 0.6 + r() * 0.35;
  return { root, tip: shiftColor(root, delta.dL, delta.dC, delta.dHue), reach, delta };
}
/** Champs existants du schéma hair : à fusionner dans `hair.look` (le moteur principal et la couche de rubans les honorent déjà). */
export const planLook = (p: ColorPlan): { tipColor: string; tipReach: number } => ({ tipColor: p.tip, tipReach: Math.round(p.reach * 100) / 100 });

export interface ColorCheck { readonly axis: ColorAxis; readonly verdict: Verdict; readonly value: number; readonly range: Range }
/** Vérification EN ESPACE DE DESCRIPTEURS : le dégradé réel (racine, pointe) d'un rendu reste-t-il dans la famille mesurée ? Une couleur hors gamut réduite par `shiftColor` peut sortir sur dC : c'est signalé, pas masqué. */
export function checkColor(root: string, tip: string, fam: ColorFamily = colorFamily()): { readonly checks: readonly ColorCheck[]; readonly out: readonly ColorCheck[] } {
  const d = deltaOf(root, tip); const checks = (Object.keys(COLOR_AXES) as ColorAxis[]).map((axis): ColorCheck => {
    const range = fam.ranges[axis]; const value = d[axis]; const verdict: Verdict = range.n === 0 ? 'no-data' : value >= range.lo - 1e-9 && value <= range.hi + 1e-9 ? 'in' : 'out'; return { axis, verdict, value, range };
  });
  return { checks, out: checks.filter((c) => c.verdict === 'out') };
}
