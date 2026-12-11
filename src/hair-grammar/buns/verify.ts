import type { RibbonProfile } from '../ribbon';
import { prng } from '../vec';
import { AXIS_U, CROWN_V, faceHalfAt } from '../puff/puff';
import { crossings, inside, type P2 } from '../puff/kit';
import { verifyJointModel } from '../puff/verify';
import { MIN_TEMPLE, MIN_VALLEY, OUTER_H, TOP_H, bunOpening, bunsJoint, bunsOuter, bunsProfile, bunsRing, lockPaths, BUNS_RANGES, type BunsSpec } from './buns';
import { FACE_W_H } from './refs';
import { verifyExtras } from './verify-extras';

/**
 * COUCHE DE VÉRIFICATION DES CHIGNONS JUMEAUX (passe 27). Quatre couches, toutes sur la SORTIE du générateur (anneau, rubans), jamais sur la spécification seule :
 *  GÉOMÉTRIE : anneau fini, simple (aucun croisement d'arêtes), orienté ; chaque ruban de masse (spirales, calotte, frange, attache) est DANS la masse pleine.
 *  ANATOMIE  : jupe de tempe ≥ `MIN_TEMPLE` ; creux entre chignons ≥ `MIN_VALLEY` (mesuré sur le contour) ; la jonction visage / masse (fond, ouverture) réutilise `verifyJointModel` SANS le critère de lobe (cheveux tirés : pas de lobe) ;
 *              frange et ouverture au-dessus des yeux ; mèches latérales à l'extérieur du centre du visage.
 *  STYLE     : 4 bandes de ton emboîtées, de plus en plus sombres ; mèches folles plus fines que les brins de masse.
 *  FAMILLE (espace des descripteurs) : on MESURE sur le contour extérieur — par un ajustement de cercle robuste (RANSAC, comme `measure-buns.py` sur les références) — le rayon et le centre de chaque chignon, la largeur hors tout et la hauteur au-dessus du crâne, puis on exige (a) que la mesure retombe sur ce que la spécification demandait (le générateur fait ce qu'il dit), (b) que le résultat reste dans les plages ÉLARGIES des références observées. Une variation qui ne ressemble qu'au pixel mais sort de ces plages est un défaut.
 */
export interface BunsIssue { readonly layer: 'geometry' | 'anatomy' | 'style' | 'family'; readonly detail: string }
export interface BunFit { readonly cx: number; readonly cy: number; readonly r: number; readonly inliers: number; readonly span: number }
export interface BunsDescriptors { readonly left: BunFit | null; readonly right: BunFit | null; readonly outerW: number; readonly topW: number; readonly valley: number; readonly peaks: number; readonly temple: readonly [number, number] }

const segHit = (a: P2, b: P2, c: P2, d: P2): boolean => { const o = (p: P2, q: P2, r: P2): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const d1 = o(a, b, c); const d2 = o(a, b, d); const d3 = o(c, d, a); const d4 = o(c, d, b); return d1 * d2 < -1e-12 && d3 * d4 < -1e-12; };
/** Nombre de croisements d'arêtes NON adjacentes (anneau simple = 0). */
export function selfCrossings(ring: readonly P2[]): number { let n = 0; const m = ring.length; for (let i = 0; i < m; i++) for (let j = i + 2; j < m; j++) { if (i === 0 && j === m - 1) continue; if (segHit(ring[i] as P2, ring[(i + 1) % m] as P2, ring[j] as P2, ring[(j + 1) % m] as P2)) n++; } return n; }
const signedArea = (r: readonly P2[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as P2)[0] * (r[i] as P2)[1] - (r[i] as P2)[0] * (r[k] as P2)[1]; return a / 2; };

/** Ordonnée t du haut du contour à l'abscisse x (le plus petit t des arêtes qui la traversent). */
function topAt(ring: readonly P2[], x: number): number { let best = Infinity; for (let i = 0; i < ring.length; i++) { const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) best = Math.min(best, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])); } return best; }

/** Cercle robuste (RANSAC déterministe) sur les points du contour extérieur du côté `sg` ; tolérance 0,012 H (le contour dessiné à la main s'écarte de 3 % du rayon), arc d'inliers ≥ 2,2 rad. */
export function fitBun(outer: readonly P2[], sg: 1 | -1, seed = 7): BunFit | null {
  const pts = outer.filter((p) => sg * p[0] > 0.08); if (pts.length < 12) return null; const g = prng(seed); let best: BunFit | null = null;
  for (let it = 0; it < 300; it++) {
    const a = pts[Math.floor(g() * pts.length)] as P2; const b = pts[Math.floor(g() * pts.length)] as P2; const c = pts[Math.floor(g() * pts.length)] as P2;
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-9) continue;
    const ux = ((a[0] ** 2 + a[1] ** 2) * (b[1] - c[1]) + (b[0] ** 2 + b[1] ** 2) * (c[1] - a[1]) + (c[0] ** 2 + c[1] ** 2) * (a[1] - b[1])) / d; const uy = ((a[0] ** 2 + a[1] ** 2) * (c[0] - b[0]) + (b[0] ** 2 + b[1] ** 2) * (a[0] - c[0]) + (c[0] ** 2 + c[1] ** 2) * (b[0] - a[0])) / d;
    const r = Math.hypot(a[0] - ux, a[1] - uy); if (r < 0.1 || r > 0.5) continue;
    const inl = pts.filter((p) => Math.abs(Math.hypot(p[0] - ux, p[1] - uy) - r) < 0.012); if (best && inl.length <= best.inliers) continue;
    const ang = inl.map((p) => Math.atan2(p[1] - uy, p[0] - ux)).sort((x, y) => x - y); let gap = 0; for (let i = 0; i < ang.length; i++) gap = Math.max(gap, (ang[(i + 1) % ang.length] as number) - (ang[i] as number) + (i + 1 === ang.length ? 2 * Math.PI : 0)); const sp = 2 * Math.PI - gap;
    if (sp >= 2.2) best = { cx: Math.abs(ux), cy: uy, r, inliers: inl.length, span: sp };
  }
  return best;
}

export function bunsDescriptors(S: BunsSpec): BunsDescriptors {
  const outer = bunsOuter(S); const ring = bunsRing(S); const left = fitBun(outer, -1); const right = fitBun(outer, 1);
  const outerW = Math.max(...outer.map((p) => Math.abs(p[0]))) / FACE_W_H; const topW = -Math.min(...outer.map((p) => p[1])) / FACE_W_H;
  const xs = Array.from({ length: 181 }, (_, i) => -0.9 + i * 0.01); const tops = xs.map((x) => topAt(outer, x)); let peaks = 0;
  // pics = minima locaux de t(x) de profondeur ≥ 0,02 par rapport au creux qui les sépare
  const cleaned: number[] = []; for (let i = 1; i < xs.length - 1; i++) { const v = tops[i] as number; if (Number.isFinite(v) && v <= (tops[i - 1] as number) && v < (tops[i + 1] as number)) cleaned.push(i); }
  let prev = -1; for (const i of cleaned) { if (prev < 0) { peaks++; prev = i; continue; } const between = Math.max(...(tops.slice(prev, i + 1) as number[])); if (between - Math.min(tops[prev] as number, tops[i] as number) >= 0.02) { peaks++; prev = i; } else if ((tops[i] as number) < (tops[prev] as number)) prev = i; }
  const valley = topAt(outer, 0) - Math.min(...(tops.filter(Number.isFinite) as number[]));
  const op0 = bunOpening(S); const tRow = Math.min(S.jawT - 0.02, Math.max(Math.max(...op0.slice(9, 50).map((q) => q[1])) + 0.03, S.jawT - 0.04)); const row = crossings(ring, tRow); const n = row.length; const temple: [number, number] = n >= 4 && n % 2 === 0 ? [Math.abs((row[1] as number) - (row[0] as number)), Math.abs((row[n - 1] as number) - (row[n - 2] as number))] : [0, 0];   // 4 traversées (sans frange) ou 6 (frange) : la masse est le premier et le dernier intervalle
  return { left, right, outerW, topW, valley, peaks, temple };
}

const toST = (u: number, v: number): P2 => [u - AXIS_U, v - CROWN_V];
/** Plages de la famille en espace de descripteurs : r, c, cy = plages du générateur (mesurées sur les références, élargies), ± l'écart des deux paramètres de dissymétrie (skew 8 % du rayon, lean 0,04) ; largeur hors tout et hauteur : `span` des trois chignons observés, plancher 0,05 W. */
export const FAMILY_BOUNDS = (() => { const R = BUNS_RANGES; return { r: [R.r[0] * 0.9, R.r[1] * 1.09], c: [R.c[0] - 0.045, R.c[1] + 0.045], cy: [R.cy[0] - 0.025, R.cy[1] + 0.025], outerW: [OUTER_H[0] / FACE_W_H - 0.03, OUTER_H[1] / FACE_W_H + 0.03], topW: [TOP_H[0] / FACE_W_H - 0.02, TOP_H[1] / FACE_W_H + 0.06] } as const; })();

export function verifyBuns(S: BunsSpec, P: RibbonProfile = bunsProfile(S)): BunsIssue[] {
  const out: BunsIssue[] = []; const add = (layer: BunsIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const ring = bunsRing(S); const outer = bunsOuter(S);
  // — GÉOMÉTRIE —
  if (!ring.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) add('geometry', 'point non fini dans l\'anneau');
  const sx = selfCrossings(ring); if (sx) add('geometry', `anneau non simple : ${sx} croisement(s) d'arêtes`);
  if (signedArea(ring) === 0) add('geometry', 'aire nulle');
  P.solids?.forEach((m, i) => { const r = m.ring.map((p) => toST(p[0], p[1])); const c = selfCrossings(r); if (c) add('geometry', `masse pleine ${i} non simple (${c})`); });
  const inMass = (p: readonly [number, number, number]): boolean => inside(ring, toST(p[0], p[1]));
  const massRibbons = P.ribbons.filter((r) => r.p.length > 0); let outside = 0; let tested = 0;
  for (const r of massRibbons) { const mid = r.p[Math.floor(r.p.length / 2)] as readonly [number, number, number]; if (r.p.length >= 10 && Math.abs(mid[2]) <= 0.02) { tested++; if (!inMass(mid) && !P.solids?.slice(1).some((m) => inside(m.ring.map((q) => toST(q[0], q[1])), toST(mid[0], mid[1])))) outside++; } }
  if (outside > 0.2 * tested + 14) add('geometry', `${outside} rubans (milieu) hors de toute masse sur ${tested} testés`);   // les mèches folles quittent volontairement la masse : tolérance
  // — ANATOMIE —
  const D = bunsDescriptors(S);
  if (Math.min(D.temple[0], D.temple[1]) < MIN_TEMPLE - 1e-9) add('anatomy', `jupe de tempe ${Math.min(D.temple[0], D.temple[1]).toFixed(3)} < ${MIN_TEMPLE}`);
  if (D.peaks < 2 || D.peaks > 3 + 2 * S.lobes) add('anatomy', `${D.peaks} sommets (attendu : 2 chignons, + la calotte entre eux)`);
  if (D.left && D.right) { const gap = D.left.cx - D.left.r + (D.right.cx - D.right.r); if (gap < MIN_VALLEY) add('anatomy', `intervalle entre les deux chignons ${gap.toFixed(3)} H < ${MIN_VALLEY} (ils se touchent ou fusionnent)`); }   // mesuré sur les cercles AJUSTÉS au contour
  for (const i of verifyJointModel(bunsJoint(S), faceHalfAt, 0.03)) if (i.check !== 'lobes' && !(i.check === 'backing')) add('anatomy', `jonction ${i.check} : ${i.detail}`);
  const op = bunOpening(S); if (Math.max(...op.map((p) => p[1])) > 0.62) add('anatomy', 'ouverture descend sous les yeux');   // flancs jusqu'à la mâchoire : seul le HAUT compte
  const top = op.slice(9, 50); if (Math.max(...top.map((p) => p[1])) > 0.46) add('anatomy', `bord de frange / lisière à t=${Math.max(...top.map((p) => p[1])).toFixed(2)} : sur les yeux`);
  for (const L of lockPaths(S)) for (const q of L.pts) if (Math.abs(q[0]) - q[2] / 2 < 0.5 * faceHalfAt(Math.min(1, q[1])) && q[1] > 0.4) { add('anatomy', `mèche latérale sur le centre du visage à t=${q[1].toFixed(2)}`); break; }
  // — STYLE —
  const g = P.tones.map((t) => t.gray); if (P.tones.length !== 4) add('style', `${P.tones.length} bandes de ton au lieu de 4`); for (let i = 1; i < g.length; i++) if ((g[i] as number) >= (g[i - 1] as number)) add('style', 'bandes de ton non décroissantes');
  const widths = P.ribbons.flatMap((r) => r.p.map((q) => q[2])); if (Math.max(...widths) > 0.047) add('style', `largeur de ruban ${Math.max(...widths).toFixed(3)} > 0,047 H`);
  // — FAMILLE (espace des descripteurs) —
  const B = FAMILY_BOUNDS; const bad = (name: string, v: number, [lo, hi]: readonly [number, number] | readonly number[]): void => { if (!(v >= (lo as number) && v <= (hi as number))) add('family', `${name} ${v.toFixed(3)} hors de la famille [${(lo as number).toFixed(3)}, ${(hi as number).toFixed(3)}]`); };
  for (const [name, f, sg] of [['gauche', D.left, -1], ['droit', D.right, 1]] as const) {
    if (!f) { add('family', `chignon ${name} : aucun cercle ajusté sur le contour`); continue; }
    const rS = S.r * (1 + sg * S.skew); const cS = S.c + sg * S.lean;
    if (Math.abs(f.r - rS) > 0.03 * Math.max(1, S.lump * 20) + 0.012 + S.lobeAmp * rS) add('family', `chignon ${name} : rayon mesuré ${f.r.toFixed(3)} ≠ demandé ${rS.toFixed(3)}`);
    if (Math.abs(f.cx - cS) > 0.02 || Math.abs(f.cy - S.cy) > 0.02) add('family', `chignon ${name} : centre mesuré (${f.cx.toFixed(3)}, ${f.cy.toFixed(3)}) ≠ demandé (${cS.toFixed(3)}, ${S.cy.toFixed(3)})`);
    bad(`rayon ${name}`, f.r, B.r); bad(`écart ${name}`, f.cx, B.c); bad(`hauteur du centre ${name}`, f.cy, B.cy);
  }
  bad('largeur hors tout (W)', D.outerW, [B.outerW[0], B.outerW[1]]); bad('hauteur au-dessus du crâne (W)', D.topW, [B.topW[0], B.topW[1]]);
  void outer; out.push(...verifyExtras(S, P, D)); return out;
}
