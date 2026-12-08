import { AXES, AXIS, type AxisDef, type AxisId, type Descriptor, type SourceKind } from './axes';

/** Valeur telle qu'elle est comparée : en magnitude pour un axe `mirror` (balance), brute sinon. */
const cmp = (def: AxisDef, v: number): number => ((def as AxisDef).mirror ? Math.abs(v) : v);

/**
 * MODÈLE DE FAMILLE dans l'espace des descripteurs (docs/HAIR-DESCRIPTORS.md). Le générateur paramétrique existe déjà (`HairProfile` : plages `range()` par famille de mèches) ; ce module ajoute
 * ce qui manquait : une plage MESURÉE par axe, élargie par chaque membre. Un membre est un échantillon : une référence extraite (nature `stroke`) ou une graine du générateur (nature `lock`).
 *   plage(axe) = [min − tol, max + tol] sur les membres dont l'axe est connu ; `tol` (axes.ts) est la demi-largeur minimale : un seul membre donne une plage de largeur 2·tol, N membres l'élargissent.
 * Un axe `same-kind` n'est évalué qu'entre membres de MÊME nature que le candidat (les traits d'une illustration ne sont pas les mèches du moteur) ; un axe `any` pool toutes les natures.
 * Un axe inconnu pour le candidat n'est ni réussi ni échoué : il est listé `unknown` (le verdict d'ensemble le dit).
 */
export interface Member { readonly id: string; readonly kind: SourceKind; readonly origin: 'reference' | 'seed'; readonly d: Descriptor }
export interface Range { readonly lo: number; readonly hi: number; readonly n: number }
/**
 * Comment la plage est tirée des membres (docs/HAIR-FAMILY-VALIDATION.md) :
 *  - `origins: 'all'` (défaut, rejeu et non-régression) : références ET graines ; `'reference'` : les seules références. Les graines sortent du générateur : les compter comme membres rend toute graine « dans la famille » par construction
 *    (mesuré : 37 graines de réserve sur 40 dedans avec les graines, 0 sur 40 avec les seules références).
 *  - `bounds: 'envelope'` (défaut) : [min − tol, max + tol]. `'unbiased'` : estimateur sans biais des bornes d'une loi uniforme, [min − e, max + e] avec e = max(tol, (max − min) / (n − 1)) : avec n échantillons, l'étendue observée
 *    n'en couvre en moyenne que (n − 1)/(n + 1) (50 % pour n = 3) ; la plage s'élargit donc d'elle-même quand les références sont peu nombreuses et se resserre quand elles s'ajoutent. `tol` reste le plancher de mesure.
 */
export interface RangeOpts { readonly origins?: 'all' | 'reference'; readonly bounds?: 'envelope' | 'unbiased' }
export interface FamilyModel { readonly id: string; readonly members: readonly Member[] }

export const makeFamily = (id: string, members: readonly Member[]): FamilyModel => ({ id, members });
export const addMember = (f: FamilyModel, m: Member): FamilyModel => ({ id: f.id, members: [...f.members, m] });

/** Plage d'un axe pour un candidat de nature `kind` ; `null` si aucun membre éligible ne connaît l'axe. */
export function rangeOf(f: FamilyModel, axis: AxisId, kind: SourceKind, o: RangeOpts = {}): Range | null {
  const def = AXIS[axis] as (typeof AXES)[number]; let lo = Infinity; let hi = -Infinity; let n = 0;
  for (const m of f.members) {
    if (o.origins === 'reference' && m.origin !== 'reference') continue;
    if (def.comparable === 'same-kind' && m.kind !== kind) continue;
    const p = m.d.axes[axis]; if (p.state === 'unknown') continue;
    const v = cmp(def, p.value); lo = Math.min(lo, v); hi = Math.max(hi, v); n++;
  }
  if (!n) return null;
  return { ...widenBounds(lo, hi, n, def.tol, o.bounds === 'unbiased'), n };
}

/** Règle UNIQUE des bornes de famille (aussi utilisée par `braid/refs.ts`) : `unbiased` → demi-marge max(floor, (hi − lo)/(n − 1)), sinon le plancher seul. */
export function widenBounds(lo: number, hi: number, n: number, floor: number, unbiased: boolean): { readonly lo: number; readonly hi: number } {
  const e = unbiased && n > 1 ? Math.max(floor, (hi - lo) / (n - 1)) : floor;
  return { lo: lo - e, hi: hi + e };
}

export type Verdict = 'in' | 'out' | 'unknown' | 'no-data';
export interface AxisCheck { readonly axis: AxisId; readonly verdict: Verdict; readonly value?: number; readonly range?: Range; /** écart hors plage en unités de `tol` (0 dedans) */ readonly excess: number }
export interface FamilyCheck { readonly family: string; readonly checks: readonly AxisCheck[]; readonly out: readonly AxisCheck[]; readonly unknown: readonly AxisCheck[]; readonly noData: readonly AxisCheck[]; readonly inShare: number; /** part des axes demandés dont la valeur est connue ET comparable */ readonly knownShare: number; readonly pass: boolean; /** vrai si trop peu d'axes sont connus pour certifier (pass est alors faux) */ readonly inconclusive: boolean }

/** `axes` = sous-ensemble contrôlé (défaut : tous). `maxOut` = nombre d'axes hors plage toléré (défaut 0) ; `minKnown` = part minimale d'axes connus pour certifier (défaut 0,8 : une image dont trop d'axes sont `unknown` n'est ni validée ni refusée, elle est `inconclusive`). */
export function checkInFamily(f: FamilyModel, d: Descriptor, opts: RangeOpts & { axes?: readonly AxisId[]; maxOut?: number; minKnown?: number } = {}): FamilyCheck {
  const ids = opts.axes ?? AXES.map((a) => a.id as AxisId); const checks: AxisCheck[] = [];
  for (const axis of ids) {
    const p = d.axes[axis]; const def = AXIS[axis] as (typeof AXES)[number];
    if (p.state === 'unknown') { checks.push({ axis, verdict: 'unknown', excess: 0 }); continue; }
    const r = rangeOf(f, axis, d.kind, opts);
    if (!r) { checks.push({ axis, verdict: 'no-data', value: p.value, excess: 0 }); continue; }
    const v = cmp(def, p.value); const ex = v < r.lo ? (r.lo - v) / def.tol : v > r.hi ? (v - r.hi) / def.tol : 0;
    checks.push({ axis, verdict: ex > 0 ? 'out' : 'in', value: p.value, range: r, excess: ex });
  }
  const out = checks.filter((c) => c.verdict === 'out'); const known = checks.filter((c) => c.verdict === 'in' || c.verdict === 'out');
  const knownShare = ids.length ? known.length / ids.length : 0; const inconclusive = knownShare < (opts.minKnown ?? 0.8);
  return { family: f.id, checks, out, unknown: checks.filter((c) => c.verdict === 'unknown'), noData: checks.filter((c) => c.verdict === 'no-data'), inShare: known.length ? (known.length - out.length) / known.length : 0, knownShare, inconclusive, pass: !inconclusive && out.length <= (opts.maxOut ?? 0) };
}

/** Distance d'un descripteur à une famille : moyenne des dépassements (unités de `tol`) sur les axes connus des deux côtés — 0 = dedans partout. Sert à classer et à repérer les trous. */
export function distanceToFamily(f: FamilyModel, d: Descriptor, axes?: readonly AxisId[], o: RangeOpts = {}): { dist: number; used: number; worst?: AxisCheck } {
  const c = checkInFamily(f, d, { axes, ...o }); const known = c.checks.filter((x) => x.verdict === 'in' || x.verdict === 'out');
  if (!known.length) return { dist: Infinity, used: 0 };
  const worst = [...known].sort((a, b) => b.excess - a.excess)[0];
  return { dist: known.reduce((s, x) => s + Math.min(x.excess, 20), 0) / known.length, used: known.length, worst };
}
