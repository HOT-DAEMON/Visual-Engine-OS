import { inside, type P2 } from '../puff/kit';

/** MESURES DE FORME (passe 51) : les défauts vus au rendu et que la géométrie « sans recoupement » ne signalait pas : reflet coupé net, raie en coin, fond en plaque sans vide entre les mèches. */

/** ANGLE (°) des deux BOUTS d'un reflet déchiré (`tornSheen` : premier sommet et sommet du milieu de l'anneau). Une pointe rend un angle aigu ; une coupe à la règle, un angle obtus. */
export function endAngles(ring: readonly P2[]): [number, number] {
  const at = (i: number): number => {
    const p = ring[i] as P2; const a = ring[(i - 1 + ring.length) % ring.length] as P2; const b = ring[(i + 1) % ring.length] as P2;
    const x = Math.atan2(a[1] - p[1], a[0] - p[0]) - Math.atan2(b[1] - p[1], b[0] - p[0]); const d = Math.abs((x * 180) / Math.PI) % 360; return d > 180 ? 360 - d : d;
  };
  return [at(0), at(ring.length / 2)];
}

/** ÉLANCEMENT : longueur d'une courbe en ruban (périmètre / 2) rapportée à sa largeur moyenne (aire / longueur). Un coin d'ombre rend < 10, un trait de raie > 14. */
export function slenderness(ring: readonly P2[]): { len: number; ratio: number } {
  let area = 0; let per = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2; area += a[0] * b[1] - b[0] * a[1]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const len = per / 2; return { len, ratio: (len * len) / (Math.abs(area) / 2 || 1e-9) };
}

/** VIDES entre les mèches : plus grand nombre de segments disjoints de matière sur une horizontale, entre les hauteurs `t0` et `t1`. 1 partout = une plaque pleine. */
export function openRuns(rings: readonly (readonly P2[])[], t0: number, t1: number): number {
  let best = 0;
  for (let t = t0; t <= t1; t += 0.025) {
    let runs = 0; let was = false;
    for (let s = -1.1; s <= 1.1; s += 0.004) { const is = rings.some((r) => inside(r, [s, t])); if (is && !was) runs++; was = is; }
    best = Math.max(best, runs);
  }
  return best;
}

/** CASSURE d'une courbe (passe 52) : plus grand changement de direction (°) entre deux pas successifs d'égale longueur `step`. Un arc de lisière rend quelques degrés ; un coin rend des dizaines. */
export function maxTurn(path: readonly P2[], step = 0.035): number {
  const pts: P2[] = [path[0] as P2];
  for (let i = 1; i < path.length; i++) {
    let a = pts[pts.length - 1] as P2; const b = path[i] as P2; let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (d >= step) { const k = step / d; a = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; pts.push(a); d = Math.hypot(b[0] - a[0], b[1] - a[1]); }
  }
  let worst = 0;
  for (let i = 2; i < pts.length; i++) {
    const [a, b, c] = [pts[i - 2] as P2, pts[i - 1] as P2, pts[i] as P2];
    const x = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); const d = Math.abs((x * 180) / Math.PI) % 360; worst = Math.max(worst, d > 180 ? 360 - d : d);
  }
  return worst;
}
/** Plus grand écart à l'axe atteint par une silhouette entre `t0` et `t1`, du côté `sn`. */
export function extentAt(ring: readonly P2[], sn: 1 | -1, t0: number, t1: number): number {
  let best = 0;
  for (let t = t0; t <= t1 + 1e-9; t += 0.02) for (let i = 0; i < ring.length; i++) {
    const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2;
    if ((a[1] - t) * (b[1] - t) < 0) best = Math.max(best, sn * (a[0] + ((b[0] - a[0]) * (t - a[1])) / (b[1] - a[1])));
  }
  return best;
}
