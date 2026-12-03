import type { Vec } from '../../geometry/eye/primitives';
import type { HairStyle } from '../../schema';
import type { SkullSurface } from './boundary/skull-surface';

/**
 * ÉPAISSEUR DES CHEVEUX AU-DESSUS DU CRÂNE, par coiffure (fractions de W) — borne anatomique de la coque (`scalp.ts`) et de la longueur des mèches.
 *  - `cap`  : épaisseur maximale de la coque. Cheveux tirés en arrière (queue, chignon, tresses) = presque plaqués au crâne ; coupes courtes = 1 à 2 cm
 *    sur un crâne de ≈ 23 cm ; longs lisses = poids qui tasse ; bouclé et crépu = vrai volume.
 *  - `puff` : part du gonflement `silhouette.puff` que la coiffure admet (0 = aucune). Le gonflement épaissit la coque ET allonge les mèches
 *    (`flow.ts`) : sans cette part, une queue de cheval tirée recevait le volume d'un afro (dôme de 0,05–0,07 H mesuré, max 0,11 H).
 * Le plafond est un GENOU DOUX : identité jusqu'à 70 % de `cap`, saturation exponentielle au-delà. Les valeurs du moteur classique (≤ 0,9 `cap`) bougent
 * donc de moins de 3 % ; seuls les tirages gonflés du moteur v2 sont ramenés dans la plage anatomique.
 */
export const THICKNESS: Record<Exclude<HairStyle, 'bald'>, { readonly cap: number; readonly puff: number }> = {
  buzz: { cap: 0.01, puff: 0 },
  short: { cap: 0.045, puff: 0.4 },
  spiky: { cap: 0.05, puff: 0.5 },
  curly: { cap: 0.16, puff: 1 },
  afro: { cap: 0.32, puff: 1 },
  bob: { cap: 0.06, puff: 0.35 },
  long: { cap: 0.06, puff: 0.3 },
  ponytail: { cap: 0.035, puff: 0.12 },
  bun: { cap: 0.035, puff: 0.12 },
  braids: { cap: 0.035, puff: 0.12 },
};

const KNEE = 0.7;

/** Épaisseur de coque effective (fraction de W) pour une demande `raw` : identité sous le genou, saturation vers `cap` au-dessus. */
export function shellThickness(style: Exclude<HairStyle, 'bald'>, raw: number): number {
  const { cap } = THICKNESS[style];
  const k = KNEE * cap;
  if (raw <= k) return raw;
  const room = cap - k;
  return k + room * (1 - Math.exp(-(raw - k) / room));
}

/**
 * Épaisseur maximale APRÈS gain d'asymétrie (fraction de `cap`) : un balayage peut gonfler un côté de 35 %, pas le doubler. Le gain de silhouette
 * monte jusqu'à ×2,1 (`makeGain`) : sans cette borne, une coque d'afro ou de bouclé était deux fois plus épaisse d'un seul côté.
 */
export const GAIN_LIMIT = 1.35;

/**
 * ÉCART MAXIMAL du gain d'asymétrie à 1 (`docs/HAIR-ROUND.md`), par coiffure. Afro et bouclé sont des MASSES RONDES centrées sur le crâne : un gain de 0,35 à 2,1
 * (balayage de silhouette) faisait un dôme penché, épais d'un côté et mince de l'autre (mesuré : écart de demi-largeur de la coque 11 % en médiane, 22,5 % au p90 sur
 * 40 afros ; part nue des deux moitiés différente jusqu'à 0,30). Ces deux coiffures ne gardent qu'un souffle d'asymétrie ; les autres coiffures sont inchangées.
 */
export const GAIN_SPAN: Partial<Record<Exclude<HairStyle, 'bald'>, number>> = { afro: 0.06, curly: 0.1 };

/** Gain d'asymétrie borné par la coiffure (identité pour les coiffures sans entrée dans `GAIN_SPAN`). */
export function boundGain(gain: (s: number) => number, style: Exclude<HairStyle, 'bald'>): (s: number) => number {
  const span = GAIN_SPAN[style];
  if (span === undefined) return gain;
  return (s) => Math.min(1 + span, Math.max(1 - span, gain(s)));
}

/** Épaisseur maximale absolue de la coque (px) d'une coiffure, gain compris. */
export const maxShell = (style: Exclude<HairStyle, 'bald'>, W: number): number => THICKNESS[style].cap * GAIN_LIMIT * W;

/** Ramène un point dans le volume admis autour du crâne : largeur ≤ a(y) + épaisseur maximale, hauteur ≤ sommet + épaisseur maximale. */
export function withinShell(style: Exclude<HairStyle, 'bald'>, S: SkullSurface, W: number, q: Vec): Vec {
  const m = maxShell(style, W);
  const lim = S.a(q.y) + m;
  return { x: Math.sign(q.x) * Math.min(Math.abs(q.x), lim), y: Math.max(q.y, S.topY - m) };
}

/**
 * Distance d'un point à l'EXTÉRIEUR du crâne (0 s'il est dedans) : plus courte distance au contour du crâne (demi-largeur `a(y)` de chaque côté, de
 * sommet à menton), échantillonné finement. C'est la vraie épaisseur normale des cheveux ; l'écart horizontal à `a(y)` ne l'est pas : près du
 * sommet, le contour est presque horizontal et une coque normale paraît « large » de plusieurs centimètres.
 */
export function distanceOutsideSkull(S: SkullSurface, q: Vec, samples = 260): number {
  if (q.y >= S.topY && Math.abs(q.x) <= S.a(q.y)) return 0;
  const { xs, ys, vx, vy, L2 } = contourOf(S, samples);
  const px = Math.abs(q.x), qy = q.y;
  // Les `ys` croissent avec l'indice : on part du segment le plus proche en hauteur (dichotomie) et on s'écarte des deux côtés ; un côté s'arrête dès que l'écart en y seul dépasse la meilleure distance (borne basse exacte).
  let lo = 1, hi = samples; while (lo < hi) { const mid = (lo + hi) >> 1; if (ys[mid]! < qy) lo = mid + 1; else hi = mid; }
  let best2 = Infinity, bi = 1;
  const seg = (i: number): void => {
    const ax = xs[i - 1]!, ay = ys[i - 1]!, t = Math.max(0, Math.min(1, ((px - ax) * vx[i]! + (qy - ay) * vy[i]!) / L2[i]!));
    const ex = px - (ax + t * vx[i]!), ey = qy - (ay + t * vy[i]!), d2 = ex * ex + ey * ey;
    if (d2 < best2) { best2 = d2; bi = i; }
  };
  for (let i = lo; i <= samples; i++) { const g = ys[i - 1]! - qy; if (g > 0 && g * g >= best2) break; seg(i); }
  for (let i = lo - 1; i >= 1; i--) { const g = qy - ys[i]!; if (g > 0 && g * g >= best2) break; seg(i); }
  const ax = xs[bi - 1]!, ay = ys[bi - 1]!, t = Math.max(0, Math.min(1, ((px - ax) * vx[bi]! + (qy - ay) * vy[bi]!) / L2[bi]!));
  return Math.hypot(px - (ax + t * vx[bi]!), qy - (ay + t * vy[bi]!));
}

/**
 * Contour du crâne ÉCHANTILLONNÉ (demi-largeur `a(y)` de sommet à menton, pas en u² : dense au sommet où a(y) croît en racine et où le contour est presque horizontal — un pas uniforme en y le sauterait).
 * Il ne dépend que de la surface et du nombre d'échantillons : calculé UNE fois par surface (WeakMap) au lieu de `samples` évaluations de `a(y)` à CHAQUE appel (≈ 11 % du temps du sous-ensemble hair, mesuré au profil CPU).
 * Mêmes points, même ordre, mêmes opérations : résultat identique au bit près.
 */
type Contour = { xs: Float64Array; ys: Float64Array; vx: Float64Array; vy: Float64Array; L2: Float64Array };
const CONTOURS = new WeakMap<SkullSurface, Map<number, Contour>>();
function contourOf(S: SkullSurface, samples: number): Contour {
  let m = CONTOURS.get(S); if (!m) { m = new Map(); CONTOURS.set(S, m); }
  let c = m.get(samples);
  if (!c) {
    const span = S.chinY - S.topY; const xs = new Float64Array(samples + 1), ys = new Float64Array(samples + 1); xs[0] = 0; ys[0] = S.topY;
    for (let i = 1; i <= samples; i++) { const u = i / samples, y = S.topY + span * u * u; xs[i] = S.a(y); ys[i] = y; }
    const vx = new Float64Array(samples + 1), vy = new Float64Array(samples + 1), L2 = new Float64Array(samples + 1);
    for (let i = 1; i <= samples; i++) { vx[i] = xs[i]! - xs[i - 1]!; vy[i] = ys[i]! - ys[i - 1]!; L2[i] = vx[i]! * vx[i]! + vy[i]! * vy[i]! || 1e-12; }
    c = { xs, ys, vx, vy, L2 }; m.set(samples, c);
  }
  return c;
}
