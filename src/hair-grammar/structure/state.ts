/**
 * ÉTATS DE CERTITUDE d'une propriété extraite d'une référence (docs/HAIR-EXTRACTION-METHOD.md, règle 3). Le protocole en pose trois ; la définition est resserrée pour qu'elle soit VÉRIFIABLE par machine :
 *  - `observed` : fonction déterministe des mesures VISIBLES de la référence, sans hypothèse sur ce qui est caché (une courbure projetée, une largeur apparente, un ordre de parcours). Confiance 1 par définition.
 *  - `deduced`  : conclusion qui REPOSE sur au moins une hypothèse nommée (`assumptions`, jamais vide) et porte une confiance bornée par `CONFIDENCE_CAP`.
 *  - `unknown`  : non déterminable avec la référence ; porte la RAISON, jamais de valeur.
 * `space` dit dans quel espace vit la valeur : `image` (la projection de la référence, repère de tête (u, v)) ou `volume` (le crâne 3D). Une référence est une VUE UNIQUE : rien dans l'espace `volume` ne peut y être observé,
 * seulement déduit ou inconnu — c'est la règle que `verify.ts` fait respecter (« observed » + « volume » = défaut `observed-volume`).
 */
export type Certainty = 'observed' | 'deduced' | 'unknown';
export type Space = 'image' | 'volume';
export interface Known<T> { readonly state: 'observed' | 'deduced'; readonly space: Space; readonly value: T; readonly confidence: number; readonly basis: string; readonly assumptions: readonly string[] }
export interface Unknown { readonly state: 'unknown'; readonly space: Space; readonly why: string }
export type Prop<T> = Known<T> | Unknown;

/** Plafond d'une confiance DÉDUITE : aucune déduction depuis une seule image n'est une certitude. */
export const CONFIDENCE_CAP = 0.95;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export const observed = <T>(value: T, basis: string, space: Space = 'image'): Known<T> => ({ state: 'observed', space, value, confidence: 1, basis, assumptions: [] });
export const deduced = <T>(value: T, confidence: number, basis: string, assumptions: readonly string[], space: Space = 'image'): Known<T> => ({ state: 'deduced', space, value, confidence: clamp(Number.isFinite(confidence) ? confidence : 0, 0, CONFIDENCE_CAP), basis, assumptions });
export const unknown = (why: string, space: Space = 'image'): Unknown => ({ state: 'unknown', space, why });
export const isKnown = <T>(p: Prop<T>): p is Known<T> => p.state !== 'unknown';

const isProp = (o: unknown): o is Prop<unknown> => {
  if (o === null || typeof o !== 'object') return false;
  const s = (o as { state?: unknown }).state; const sp = (o as { space?: unknown }).space;
  return (s === 'observed' || s === 'deduced' || s === 'unknown') && (sp === 'image' || sp === 'volume');
};

/** Parcourt toutes les propriétés d'un objet (récursif, sans entrer dans leur valeur) : `path` = chemin lisible avec les index d'éléments remplacés par `[]` (agrégation par type de propriété). */
export function walkProps(root: unknown, visit: (path: string, p: Prop<unknown>) => void, path = ''): void {
  if (isProp(root)) { visit(path, root); return; }
  if (Array.isArray(root)) { for (const e of root) walkProps(e, visit, `${path}[]`); return; }
  if (root !== null && typeof root === 'object') for (const [k, v] of Object.entries(root)) walkProps(v, visit, path ? `${path}.${k}` : k);
}

export interface Tally { readonly observed: number; readonly deduced: number; readonly unknown: number }
export interface StateInventory { readonly total: Tally; readonly byProperty: Readonly<Record<string, Tally>> }
/** Inventaire des états : ce que la référence a donné (observé), ce qu'on en a conclu (déduit), ce qu'elle ne dit pas (inconnu) — par type de propriété et au total. */
export function tallyStates(root: unknown): StateInventory {
  const acc: Record<string, { observed: number; deduced: number; unknown: number }> = {}; const tot = { observed: 0, deduced: 0, unknown: 0 };
  walkProps(root, (path, p) => { const t = (acc[path] ??= { observed: 0, deduced: 0, unknown: 0 }); t[p.state]++; tot[p.state]++; });
  return { total: tot, byProperty: acc };
}
