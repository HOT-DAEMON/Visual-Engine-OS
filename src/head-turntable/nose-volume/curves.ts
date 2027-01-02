/**
 * COURBES DE DESSIN du nez volumétrique (`docs/NOSE-P2-RELATIONS.md`) : une ombre d'animateur est faite de quelques courbes tendues, pas d'une ligne brisée.
 * Les points de passage restent ceux de `cel.ts` (anatomie) ; ces fonctions ne font que les RELIER proprement.
 */
export type Pt = readonly [number, number];

/** Pas d'échantillonnage par segment de contour. */
const SUB = 8;

/**
 * Contour FERMÉ lissé : Catmull-Rom centripète (ni boucle ni débord sur des points inégalement espacés) passant par tous les points.
 * `corners` = indices des points qui restent des ANGLES (la pointe effilée du coin, les fermetures hors du nez).
 */
export function smoothClosed(pts: readonly Pt[], corners: ReadonlySet<number>): Pt[] {
  const n = pts.length, out: Pt[] = [];
  const at = (i: number): Pt => pts[((i % n) + n) % n]!;
  for (let i = 0; i < n; i++) {
    const p1 = at(i), p2 = at(i + 1);
    // à un angle, le voisin est remplacé par le symétrique du segment courant : la tangente suit le segment
    const p0: Pt = corners.has(i) ? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]] : at(i - 1);
    const p3: Pt = corners.has((i + 1) % n) ? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]] : at(i + 2);
    const knot = (a: Pt, b: Pt): number => Math.max(1e-6, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const d1 = knot(p0, p1), d2 = knot(p1, p2), d3 = knot(p2, p3);
    const m1: [number, number] = [0, 0], m2: [number, number] = [0, 0];
    for (const k of [0, 1] as const) {
      m1[k] = d2 * ((p1[k] - p0[k]) / d1 - (p2[k] - p0[k]) / (d1 + d2) + (p2[k] - p1[k]) / d2);
      m2[k] = d2 * ((p2[k] - p1[k]) / d2 - (p3[k] - p1[k]) / (d2 + d3) + (p3[k] - p2[k]) / d3);
    }
    for (let s = 0; s < SUB; s++) {
      const t = s / SUB, t2 = t * t, t3 = t2 * t;
      const h = (k: 0 | 1): number => (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1[k] + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2[k];
      out.push([h(0), h(1)]);
    }
  }
  return out;
}

/** Virage maximal (degrés) entre deux cordes successives, hors des angles déclarés : une ligne brisée vire de 40 à 90° d'un coup, une courbe peu à peu. */
export function maxTurnDeg(poly: readonly Pt[], isCorner: (p: Pt) => boolean): number {
  const n = poly.length;
  let worst = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n]!, b = poly[i]!, c = poly[(i + 1) % n]!;
    const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
    if (Math.hypot(ux, uy) < 4e-4 || Math.hypot(vx, vy) < 4e-4 || isCorner(b)) continue;   // corde plus courte qu'un pixel de 1800 px : virage invisible
    worst = Math.max(worst, Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * (180 / Math.PI));
  }
  return worst;
}

/**
 * Courbe y(x) MONOTONE par morceaux (Fritsch-Carlson) : passe par les points, sans dépassement et sans les paliers à pente nulle
 * d'un enchaînement de `smoothstep` (qui faisaient onduler le bord du plan de base). `pts` triés par x ; constante au-delà des bouts.
 * `sharp` : indices des points qui restent des ANGLES (chaque segment y arrive avec sa propre pente).
 */
export function monotoneCurve(pts: readonly Pt[], sharp: ReadonlySet<number> = new Set()): (x: number) => number {
  const n = pts.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i + 1 < n; i++) d.push((pts[i + 1]![1] - pts[i]![1]) / Math.max(1e-6, pts[i + 1]![0] - pts[i]![0]));
  m[0] = d[0] ?? 0; m[n - 1] = d[n - 2] ?? 0;
  for (let i = 1; i + 1 < n; i++) {
    if (d[i - 1]! * d[i]! <= 0) continue;   // extremum : tangente horizontale
    const h0 = pts[i]![0] - pts[i - 1]![0], h1 = pts[i + 1]![0] - pts[i]![0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    m[i] = (w1 + w2) / (w1 / d[i - 1]! + w2 / d[i]!);
  }
  return (x) => {
    if (x <= pts[0]![0]) return pts[0]![1];
    if (x >= pts[n - 1]![0]) return pts[n - 1]![1];
    let i = 0;
    while (i < n - 2 && x > pts[i + 1]![0]) i++;
    const [x0, y0] = pts[i]!, [x1, y1] = pts[i + 1]!, h = Math.max(1e-6, x1 - x0), t = (x - x0) / h, t2 = t * t, t3 = t2 * t;
    const m0 = sharp.has(i) ? d[i]! : m[i]!, m1 = sharp.has(i + 1) ? d[i]! : m[i + 1]!;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1;
  };
}
