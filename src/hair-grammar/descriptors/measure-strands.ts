import { deduced, observed, unknown, type Prop } from '../structure/state';
import { arclen, curvature, inflections, type Pt } from '../structure/measure';

/**
 * STATISTIQUES DE MÈCHES (traits d'une référence ou mèches du moteur) dans le repère de tête normalisé (unité = hauteur de tête). Une « mèche » reçoit :
 * centre (s, t), largeur locale, extrémité racine (si connue), groupe, luminance le long du trait (0 noir, 1 papier). Tête / corps / queue = premier quart côté racine / moitié centrale / dernier quart côté pointe.
 * Sans sens racine → pointe connu, tête et queue sont `unknown` (on ne devine pas quel bout est la racine).
 */
export interface StrandIn { readonly pts: readonly Pt[]; readonly width: readonly number[]; readonly rootEnd: 0 | 1 | null; readonly rootConf: number; readonly group: string; readonly lum?: readonly number[] }
const median = (a: readonly number[]): number => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] as number; };
const mean = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const quant = (a: readonly number[], p: number): number => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[Math.min(s.length - 1, Math.floor(p * s.length))] as number) : NaN; };

/** Quart racine / moitié / quart pointe d'un tableau orienté racine → pointe. */
function thirds<T>(a: readonly T[]): { head: T[]; body: T[]; tail: T[] } { const n = a.length; const q = Math.max(1, Math.floor(n * 0.25)); return { head: a.slice(0, q), body: a.slice(q, Math.max(q + 1, n - q)), tail: a.slice(-q) }; }

export function strandAxes(items: readonly StrandIn[], kindLabel: string, exactRoot: boolean): Record<string, Prop<number>> {
  const out: Record<string, Prop<number>> = {};
  const U = (why: string): Prop<number> => unknown(why);
  const good = items.filter((s) => s.pts.length >= 3 && s.width.length === s.pts.length);
  if (!good.length) { for (const k of ['str.count', 'str.len', 'str.lenP90', 'str.wid', 'str.head', 'str.body', 'str.tail', 'str.curv', 'str.infl', 'str.flow', 'str.perGroup', 'tone.root', 'tone.mid', 'tone.tip']) out[k] = U('aucun trait / aucune mèche mesurable'); return out; }
  const len = good.map((s) => arclen(s.pts)[s.pts.length - 1] as number);
  const wid = good.map((s) => mean(s.width));
  const k = good.map((s) => curvature(s.pts)); const kAbs = k.map((v) => mean(v.map(Math.abs)));
  const infl = good.map((_s, i) => inflections(k[i] as number[]) / Math.max(1e-6, len[i] as number));
  // écoulement : angle doublé des cordes pondéré par la longueur (même formule que structure/regions.circMeanDeg)
  let cx = 0; let sx = 0; let wsum = 0; good.forEach((s, i) => { const a = s.pts[0] as Pt; const b = s.pts[s.pts.length - 1] as Pt; const th = 2 * Math.atan2(b[1] - a[1], b[0] - a[0]); const w = len[i] as number; cx += w * Math.cos(th); sx += w * Math.sin(th); wsum += w; });
  const groups = new Map<string, number>(); for (const s of good) groups.set(s.group, (groups.get(s.group) ?? 0) + 1);
  out['str.count'] = observed(good.length, `${kindLabel} mesurés (≥ 3 points)`);
  out['str.len'] = observed(median(len), `longueur médiane de la ligne médiane (${kindLabel})`);
  out['str.lenP90'] = observed(quant(len, 0.9), `90e centile de la longueur (${kindLabel})`);
  out['str.wid'] = observed(median(wid), 'largeur moyenne médiane');
  out['str.curv'] = observed(median(kAbs), 'courbure absolue moyenne (cercle par trois points), médiane');
  out['str.infl'] = observed(median(infl), 'inflexions par unité de longueur, médiane');
  out['str.flow'] = observed(wsum > 0 ? Math.hypot(cx, sx) / wsum : 0, 'longueur résultante moyenne des cordes (angle doublé : sens non orienté)');
  out['str.perGroup'] = observed(median([...groups.values()]), 'taille médiane des groupes de flux');
  // tête / corps / queue : seulement les traits dont le sens racine → pointe est nommé (confiance ≥ 0,5)
  const oriented = good.map((s, i) => ({ s, i })).filter((x) => x.s.rootEnd !== null && x.s.rootConf >= 0.5);
  if (oriented.length < Math.max(3, good.length * 0.3)) {
    for (const key of ['str.head', 'str.body', 'str.tail']) out[key] = U(`sens racine → pointe nommé pour ${oriented.length} / ${good.length} traits seulement (< 30 %) : tête et queue non distinguées`);
  } else {
    const H: number[] = []; const B: number[] = []; const T: number[] = [];
    for (const { s, i } of oriented) { const w = s.rootEnd === 0 ? [...s.width] : [...s.width].reverse(); const t3 = thirds(w); const m = wid[i] as number; if (m <= 1e-9) continue; H.push(mean(t3.head) / m); B.push(mean(t3.body) / m); T.push(mean(t3.tail) / m); }
    const conf = mean(oriented.map((x) => x.s.rootConf)) * Math.min(1, oriented.length / good.length + 0.3);
    const mk = (v: number, part: string): Prop<number> => (exactRoot ? observed(v, `largeur ${part} / largeur moyenne (racine connue)`) : deduced(v, conf, `largeur ${part} / largeur moyenne, ${oriented.length} / ${good.length} traits orientés`, ['sens racine → pointe déduit (effilement + gradient de gris)']));
    out['str.head'] = mk(median(H), 'du premier quart côté racine'); out['str.body'] = mk(median(B), 'de la moitié centrale'); out['str.tail'] = mk(median(T), 'du dernier quart côté pointe');
  }
  // luminance racine / milieu / pointe
  const withLum = good.map((s, i) => ({ s, i })).filter((x) => x.s.lum && x.s.lum.length === x.s.pts.length && x.s.rootEnd !== null);
  if (withLum.length < Math.max(3, good.length * 0.3)) { for (const key of ['tone.root', 'tone.mid', 'tone.tip']) out[key] = U('luminance racine / milieu / pointe non mesurable (gris absent ou sens inconnu)'); }
  else {
    const R: number[] = []; const M: number[] = []; const P: number[] = [];
    for (const { s } of withLum) { const l = s.rootEnd === 0 ? [...(s.lum as number[])] : [...(s.lum as number[])].reverse(); const t3 = thirds(l); R.push(mean(t3.head)); M.push(mean(t3.body)); P.push(mean(t3.tail)); }
    out['tone.root'] = deduced(median(R), 0.6, 'luminance du premier quart côté racine', ['sens racine → pointe déduit', 'luminance ÉCLAIRÉE (l\'albédo n\'est pas séparable)']);
    out['tone.mid'] = deduced(median(M), 0.6, 'luminance de la moitié centrale', ['luminance ÉCLAIRÉE (l\'albédo n\'est pas séparable)']);
    out['tone.tip'] = deduced(median(P), 0.6, 'luminance du dernier quart côté pointe', ['sens racine → pointe déduit', 'luminance ÉCLAIRÉE (l\'albédo n\'est pas séparable)']);
  }
  return out;
}
