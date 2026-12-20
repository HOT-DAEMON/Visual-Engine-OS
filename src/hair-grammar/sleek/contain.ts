import type { P2 } from '../puff/kit';
import type { Clump } from '../hime/clump';
import type { Lock } from './outline';
import type { SleekSpec } from './spec';

/**
 * CONTENANCE DANS LE DÔME (passe 43). Constat chiffré (scripts/hair-grammar/calibrate-pass43.ts, 60 graines × 4 familles) : jusqu'à 11,6 % des sommets des pièces de la CALOTTE (`crown`) sortent de la masse d'encre de plus de 0,004 H, jusqu'à 0,065 H ; rideaux et franges sont contenus.
 * Cause : une mèche de calotte part presque à l'horizontale (`fanTop` ±62-78°) avec une largeur de 0,085-0,125 H ; son chemin central est posé sur le dôme, mais sa DEMI-LARGEUR dépasse alors du crâne (le bord extérieur sort jusqu'à une demi-largeur). Résultat au rendu : escalier de pointes plates à la raie,
 * silhouette crantée d'un côté et croissant d'encre sans structure de l'autre (l'anneau, lui, suit le dôme).
 * Correction À LA SOURCE (pas un découpage, qui laisserait un croissant mort des deux côtés) : le CHEMIN de la mèche est repoussé vers l'intérieur de l'ellipse du crâne (centre (0, tSide), demi-axes rD et tSide − domeTop) de ce qu'il faut pour que ses DEUX bords restent dedans, marge `MARGIN`.
 * Le décalage est dilaté (±`DIL` échantillons) puis lissé (±1) : il reste partout ≥ à la correction nécessaire et n'a pas d'angle. Largeur, longueur, nombre d'échantillons et ordre des tirages : inchangés (aucun tirage). Seule la partie AU-DESSUS de l'équateur du crâne (t < tSide) est contrainte.
 * STATUT : géométrie DÉDUITE (le dôme est celui de la famille, `domeAt`) ; `MARGIN` posée (0,004 H = tolérance de la vérification 43), non mesurée sur une référence.
 */
export const CONTAIN = { margin: 0.004, dil: 2 } as const;

const normalAt = (c: readonly P2[], i: number): P2 => { const a = c[Math.max(0, i - 1)] as P2; const b = c[Math.min(c.length - 1, i + 1)] as P2; let tx = b[0] - a[0]; let ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m; return [-ty, tx]; };

/** Excès (H) du point q hors du dôme (0 si dedans ou sous l'équateur) et direction radiale unitaire (du centre du crâne vers q). */
function excess(S: SleekSpec, q: P2, margin: number): { e: number; dir: P2 } {
  const ds = q[0]; const dt = q[1] - S.tSide; if (dt >= 0) return { e: 0, dir: [0, -1] };
  const a = S.rD; const b = S.tSide - S.domeTop; const rho = Math.hypot(ds, dt); if (rho < 1e-9) return { e: 0, dir: [0, -1] };
  const r = Math.hypot(ds / a, dt / b); const limit = rho / r - margin;   // distance du centre au bord de l'ellipse (moins la marge), le long du rayon de q
  return { e: Math.max(0, rho - limit), dir: [ds / rho, dt / rho] };
}

/** Mèche ramenée dans le dôme ; la même mèche (même objet) si rien ne dépasse. */
export function containClump(S: SleekSpec, cl: Clump, margin: number = CONTAIN.margin): Clump {
  const n = cl.c.length; const need: number[] = new Array(n).fill(0); const dir: P2[] = new Array(n).fill([0, -1]); let any = false;
  for (let i = 0; i < n; i++) {
    const c = cl.c[i] as P2; const nm = normalAt(cl.c, i); const h = (cl.w[i] as number) / 2; let best = 0; let d: P2 = [0, -1];
    for (const sgn of [-1, 1, 0]) { const q: P2 = [c[0] + sgn * nm[0] * h, c[1] + sgn * nm[1] * h]; const x = excess(S, q, margin); if (x.e > best) { best = x.e; d = x.dir; } }
    if (best > 0) { need[i] = best; dir[i] = d; any = true; }
  }
  if (!any) return cl;
  const dil = need.map((_, i) => { let m = 0; for (let k = -CONTAIN.dil; k <= CONTAIN.dil; k++) m = Math.max(m, need[Math.min(n - 1, Math.max(0, i + k))] as number); return m; });
  const sh = dil.map((_, i) => { let s = 0; for (let k = -1; k <= 1; k++) s += dil[Math.min(n - 1, Math.max(0, i + k))] as number; return s / 3; });
  const c = cl.c.map((p, i) => { const d = dir[i] as P2; const dd = sh[i] as number; if (dd <= 0) return p; // direction : celle du point lui-même si elle manque (échantillon voisin dilaté)
    const rs = p[0]; const rt = p[1] - S.tSide; const rho = Math.hypot(rs, rt); const u: P2 = rho > 1e-9 && rt < 0 ? [rs / rho, rt / rho] : d; return [p[0] - u[0] * dd, p[1] - u[1] * dd] as P2; });
  return { c, w: cl.w, len: cl.len };
}

/**
 * CALAGE DE LA MÈCHE EXTERNE (passe 43, 2ᵉ constat). Contenir vers l'intérieur seulement a fait CHUTER la couverture du bord du dôme (0,71 → 0,29 en moyenne sur 36 têtes, sonde sans rideaux ; étalonnage : `scripts/hair-grammar/calibrate-pass43.ts`) : le dépassement d'avant couvrait le bord par accident, et les mèches de calotte ne
 * longent le dôme que si on les y colle. La mèche la plus externe de chaque côté (plus grand |s| de pointe) a donc son BORD EXTÉRIEUR calé sur l'ellipse (− marge), vers l'intérieur COMME vers l'extérieur (rattrapage borné à `SNAP_MAX`) ; décalage lissé (±2 échantillons, 2 passes) ; la contenance vers l'intérieur est ensuite appliquée à toutes les mèches.
 * Seule la partie au-dessus de l'équateur (t < tSide) est calée ; sous l'équateur la mèche garde son chemin.
 */
export const SNAP_MAX = 0.07;
export function snapClump(S: SleekSpec, cl: Clump, margin: number = CONTAIN.margin): Clump {
  const n = cl.c.length; const sh: number[] = new Array(n).fill(0); const dir: P2[] = new Array(n).fill([0, -1]); let any = false;
  for (let i = 0; i < n; i++) {
    const c = cl.c[i] as P2; if (c[1] >= S.tSide) continue; const nm = normalAt(cl.c, i); const h = (cl.w[i] as number) / 2; if (h < 0.004) continue;   // pointe : rien à caler
    let far: P2 = [c[0] + nm[0] * h, c[1] + nm[1] * h]; const o: P2 = [c[0] - nm[0] * h, c[1] - nm[1] * h]; if (Math.hypot(o[0], o[1] - S.tSide) > Math.hypot(far[0], far[1] - S.tSide)) far = o;   // bord extérieur = le plus éloigné du centre du crâne
    const ds = far[0]; const dt = far[1] - S.tSide; const rho = Math.hypot(ds, dt); if (rho < 1e-9 || dt >= 0) continue;
    const r = Math.hypot(ds / S.rD, dt / (S.tSide - S.domeTop)); const gap = rho - (rho / r - margin);   // > 0 : le bord sort du dôme ; < 0 : il reste en deçà
    sh[i] = Math.max(-SNAP_MAX, gap); dir[i] = [ds / rho, dt / rho]; any = true;
  }
  if (!any) return cl;
  let d = sh; for (let pass = 0; pass < 2; pass++) d = d.map((_, i) => { let s = 0; let k = 0; for (let j = -2; j <= 2; j++) { s += d[Math.min(n - 1, Math.max(0, i + j))] as number; k++; } return s / k; });
  const c = cl.c.map((p, i) => { const dd = d[i] as number; if (Math.abs(dd) < 1e-9 || p[1] >= S.tSide) return p; const rs = p[0]; const rt = p[1] - S.tSide; const rho = Math.hypot(rs, rt); const u: P2 = rho > 1e-9 ? [rs / rho, rt / rho] : (dir[i] as P2); return [p[0] - u[0] * dd, p[1] - u[1] * dd] as P2; });
  return { c, w: cl.w, len: cl.len };
}

/** Les mèches de `locks` ramenées dans le dôme (même ordre, mêmes champs). Sans `S.contain` : le même tableau. `crown` : la mèche la plus externe de chaque côté est d'abord calée sur l'ellipse (`snapClump`). */
export function containLocks<T extends Lock>(S: SleekSpec, locks: readonly T[], crown = false): readonly T[] {
  if (!S.contain) return locks;
  const outer = new Map<number, T>();
  if (crown) for (const L of locks) { const tip = Math.abs((L.clump.c[L.clump.c.length - 1] as P2)[0]); const cur = outer.get(L.sg); if (!cur || tip > Math.abs((cur.clump.c[cur.clump.c.length - 1] as P2)[0])) outer.set(L.sg, L); }
  return locks.map((L) => { const base = crown && outer.get(L.sg) === L ? snapClump(S, L.clump, S.contain!.margin) : L.clump; const c = containClump(S, base, S.contain!.margin); return c === L.clump ? L : { ...L, clump: c }; });
}
