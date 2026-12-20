import type { EyeSpec } from '../../schema';

/**
 * EYE-05 × EYE-04 — L'iris SUIT la pupille (passe 43, opt-in : `iris.pupilFollow`).
 * Anatomie : le stroma est un tissu élastique tendu entre le bord pupillaire (sphincter) et le limbe (ancré à la sclère). Quand la pupille se dilate ou se contracte, la collerette,
 * les cryptes et les anneaux de couleur glissent avec son bord, le limbe ne bouge pas : un point à la fraction u du chemin pupille → limbe y reste. `followRho` est cette
 * transformation (affine par morceaux : identité au limbe, image du bord de la pupille au repos = bord de la pupille effective).
 * Une seule fonction pour tous les atomes radiaux de l'iris (couches de couleur, collerette, vides, arcs, constellation, braises, arc-en-ciel, fentes) : aucun ne porte son propre réglage.
 * Les tailles des objets (étoiles, braises) ne sont PAS étirées : seules leurs positions radiales le sont (une étoile ne grossit pas parce que la pupille se dilate). Passe 44 : les LARGEURS radiales d'une bande
 * (largeur des arcs, écart des braises) suivent la pente locale (`followScale`).
 */

/** Rayon de la pupille en fraction du rayon d'iris, tel que le rendu du détail d'iris le lit (profils non ronds : plafonné à 0,2). Partagé avec `render/eye/iris-detail.ts`. */
export const irisPupilRho = (shape: string, size: number): number => (shape === 'round' ? size : Math.min(0.2, size));

/** Position radiale `rho` (0 = centre, 1 = limbe) après le déplacement du bord pupillaire de `rest` à `now` ; `k` = part du suivi (0 = rien, 1 = suivi complet). Résultat borné à [0, 1]. */
export function followRho(rho: number, rest: number, now: number, k: number): number {
  if (k <= 0 || rest === now) return rho;
  const room = 1 - rest;
  if (room <= 1e-6) return rho;
  const moved = now + ((rho - rest) / room) * (1 - now);
  return Math.min(1, Math.max(0, rho + k * (moved - rho)));
}

/**
 * Passe 44 — facteur d'étirement radial LOCAL de `followRho` (sa pente) : une bande de largeur `w` (en rayons d'iris) devient `w × followScale`. Entre la pupille et le limbe le tissu s'étire de (1 − now) / (1 − rest) :
 * pupille dilatée → bandes plus étroites, contractée → plus larges ; suivi partiel : 1 + k · (pente − 1) (dérivée de `followRho`). 1 sans suivi ou sans mouvement.
 * Seules les largeurs RADIALES d'une bande d'iris (largeur des arcs, écart des braises) suivent : une taille d'objet (étoile, braise) reste celle de l'objet, comme pour les positions.
 */
export function followScale(rest: number, now: number, k: number): number {
  if (k <= 0 || rest === now) return 1;
  const room = 1 - rest;
  if (room <= 1e-6) return 1;
  return Math.max(0, 1 + k * ((1 - now) / room - 1));
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
type Iris = EyeSpec['iris'];
type Detail = NonNullable<Iris['detail']>;

/** L'iris après suivi de la pupille (`rest` → `now`, rayons d'iris). Identité (même objet) si le suivi est nul ou si la pupille n'a pas bougé : octet pour octet avec le rendu historique. Les bornes du schéma sont respectées. */
export function followIris(iris: Iris, rest: number, now: number): Iris {
  const k = iris.pupilFollow ?? 0;
  if (k <= 0 || rest === now) return iris;
  const f = (r: number): number => followRho(r, rest, now, k);
  const sc = followScale(rest, now, k);   // passe 44 : largeurs radiales
  const layers = iris.layers.map((l) => {
    if (l.mask === 'full') return l;
    return { ...l, inner: f(l.inner), outer: f(l.outer) };
  });
  const d = iris.detail;
  if (!d) return { ...iris, layers };
  const out: Detail = { ...d };
  if (d.collarette) out.collarette = { ...d.collarette, radius: clamp(f(d.collarette.radius), 0.3, 0.85) };
  if (d.voids) out.voids = d.voids.map((v) => ({ ...v, inner: clamp(f(v.inner), 0, 0.95), outer: clamp(f(v.outer), 0.05, 1) }));
  if (d.arcs) out.arcs = { ...d.arcs, ringRho: clamp(f(d.arcs.ringRho), 0.15, 0.95), width: clamp(d.arcs.width * sc, 0.01, 0.2) };
  if (d.constellation) out.constellation = { ...d.constellation, ringRho: clamp(f(d.constellation.ringRho), 0.3, 0.95) };
  if (d.flower) out.flower = { ...d.flower, innerRho: clamp(f(d.flower.innerRho), 0.05, 0.5) };   // passe 48 : les pétales naissent au bord de la pupille
  if (d.embers) out.embers = { ...d.embers, ringRho: clamp(f(d.embers.ringRho), 0.1, 0.95), spread: clamp(d.embers.spread * sc, 0.02, 0.5) };
  if (d.rainbow) out.rainbow = { ...d.rainbow, inner: clamp(f(d.rainbow.inner), 0.1, 0.9), outer: clamp(f(d.rainbow.outer), 0.3, 0.99) };
  if (d.slits) out.slits = { ...d.slits, inner: clamp(f(d.slits.inner), 0.1, 0.9), outer: clamp(f(d.slits.outer), 0.3, 0.99) };
  return { ...iris, layers, detail: out };
}
