import type { Accessory, RibbonProfile } from '../ribbon';
import { inside, type P2 } from '../puff/kit';
import { AXIS_U, CROWN_V } from '../puff/puff';
import { bunOpening, bunsRing, joinOf, rrOf, xcOf, type BunsSpec } from './buns';
import { HL_RANGES, hlMeasure } from './highlights';
import { lobeEdges } from './knot';
import { TIE_COLORS, mixHex } from './ties';
import { selfCrossings, type BunFit, type BunsIssue } from './verify';

/**
 * COUCHES DE VÉRIFICATION DE LA PASSE 28 (liens, touffes, reflets) : mêmes quatre couches que `verify.ts`, mêmes principes — on MESURE LA SORTIE (pièces peintes, contour), on ne relit pas la spécification.
 *  GÉOMÉTRIE : chaque pièce est un contour fini, simple, d'aire > 0 ; les creux du contour (touffes) ne le font pas se croiser.
 *  ANATOMIE  : un lien est SUR le chignon (centre de la pièce dans le disque ajusté × 1,25) et DANS la masse de cheveux, jamais sur l'ouverture du visage ; un reflet est entièrement dans la masse.
 *  STYLE     : un reflet est plus CLAIR que le ton qu'il recouvre (gris ≥ gris local) et ≤ 240 ; un lien garde une couleur de la famille observée (teinte ± 40°… voir `tieColorOk`) ; chaque lentille plus fine que 0,047 H comme tout ruban.
 *  FAMILLE   : (a) touffes MESURÉES EN RETOUR : profondeur du contour à chaque frontière de touffe contre le sommet des touffes voisines : `lobes − 1` creux de ≥ 0,4 × `lobeAmp` ; (b) reflets mesurés en retour (`hlMeasure`) dans les plages observées élargies par le biais de la mesure (`HL_BIAS`).
 */
const toST = (u: number, v: number): P2 => [u - AXIS_U, v - CROWN_V];
const cen = (a: Accessory): P2 => { const st = a.ring.map((p) => toST(p[0], p[1])); return [st.reduce((s, p) => s + p[0], 0) / st.length, st.reduce((s, p) => s + p[1], 0) / st.length]; };
const rgb = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Écart de teinte (degrés, 0-180) entre deux couleurs hex ; 0 si l'une est quasi grise. */
export function hueGap(a: string, b: string): number { const hue = (c: number[]): number => { const [r, g, bl] = c as [number, number, number]; const mx = Math.max(r, g, bl); const mn = Math.min(r, g, bl); if (mx - mn < 8) return NaN; const d = mx - mn; const h = mx === r ? ((g - bl) / d) % 6 : mx === g ? (bl - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; }; const x = hue(rgb(a)); const y = hue(rgb(b)); if (Number.isNaN(x) || Number.isNaN(y)) return 0; const d = Math.abs(x - y); return Math.min(d, 360 - d); }
/** Une couleur de lien est de la famille si sa teinte est à ≤ 40° d'une couleur OBSERVÉE (le jitter de clarté du générateur ne bouge pas la teinte). */
export const tieColorOk = (c: string): boolean => TIE_COLORS.some((o) => hueGap(c, o) <= 40);
/** Tolérance de la mesure en retour sur les plages observées : le tracé est déjà corrigé du biais de mesure (`LEN_K`, `WID_K` de highlights.ts) ; reste l'arrondi du nombre de lentilles (part) et le bruit des contours. */
export const HL_BIAS = { len: [0.8, 1.25], wid: [0.7, 1.35], share: [0.4, 2.2] } as const;

/** Rayon du contour extérieur dans la direction `a` (repère du côté `sg`, centre de la spécification) : intersection la plus lointaine du rayon avec le contour (segments, pas seulement les sommets). */
function rhoAt(outer: readonly P2[], S: BunsSpec, sg: 1 | -1, a: number): number {
  const c = xcOf(S, sg); const dx = Math.cos(a); const dy = Math.sin(a); let best = 0; const n = outer.length;
  for (let i = 0; i < n; i++) { const p = outer[i] as P2; const q = outer[(i + 1) % n] as P2; const x1 = sg * p[0] - c; const y1 = p[1] - S.cy; const x2 = sg * q[0] - c; const y2 = q[1] - S.cy; const ex = x2 - x1; const ey = y2 - y1; const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue; const t = (x1 * ey - y1 * ex) / den; const u = (x1 * dy - y1 * dx) / den; if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t); }
  return best;
}
/** Creux MESURÉS sur le contour de sortie, aux endroits où la spécification en place (frontières des touffes) : un creux compte si le contour y est au moins `0,4 × lobeAmp × r` plus près du centre qu'au sommet des deux touffes voisines. Rend le nombre de creux comptés (attendu : `lobes − 1`). */
export function creases(outer: readonly P2[], S: BunsSpec, sg: 1 | -1): number {
  const e = lobeEdges(S.lobes, S.seed + (sg > 0 ? 0 : 1000)); const j = joinOf(S, sg); const at = (f: number): number => j.aStart + (j.aJoin - j.aStart) * f; const r = rrOf(S, sg); let n = 0;
  for (let k = 1; k < e.length - 1; k++) { const top = Math.max(rhoAt(outer, S, sg, at(((e[k - 1] as number) + (e[k] as number)) / 2)), rhoAt(outer, S, sg, at(((e[k] as number) + (e[k + 1] as number)) / 2))); const cr = rhoAt(outer, S, sg, at(e[k] as number)); if (cr > 0 && top - cr >= 0.4 * S.lobeAmp * r) n++; }
  return n;
}

export function verifyExtras(S: BunsSpec, P: RibbonProfile, fits: { readonly left: BunFit | null; readonly right: BunFit | null }): BunsIssue[] {
  const out: BunsIssue[] = []; const add = (layer: BunsIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const acc = P.accessories ?? []; const ring = bunsRing(S); const opening = bunOpening(S);
  // — GÉOMÉTRIE —
  acc.forEach((a, i) => { if (!a.ring.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) add('geometry', `pièce ${i} (${a.kind}) : point non fini`); else if (a.ring.length >= 4 && selfCrossings(a.ring.map((p) => toST(p[0], p[1])))) add('geometry', `pièce ${i} (${a.kind}) : contour qui se croise`); });
  // — ANATOMIE —
  const tiesOnly = acc.filter((a) => !a.kind.startsWith('hl'));
  for (const a of tiesOnly) { const c = cen(a); const near = ([[1, fits.right], [-1, fits.left]] as const).some(([sg, f]) => f && Math.hypot(sg * c[0] - f.cx, c[1] - f.cy) <= 1.25 * f.r); if (!near) { add('anatomy', `lien (${a.kind}) hors de tout chignon`); break; } if (!inside(ring, c)) { add('anatomy', `lien (${a.kind}) hors de la masse de cheveux`); break; } if (inside(opening, c)) { add('anatomy', `lien (${a.kind}) sur l'ouverture du visage`); break; } }
  for (const a of acc.filter((x) => x.kind.startsWith('hl'))) if (!a.ring.every((p) => inside(ring, toST(p[0], p[1])))) { add('anatomy', 'reflet qui déborde de la masse'); break; }
  // — STYLE —
  for (const a of acc.filter((x) => x.kind === 'hl')) if ((a.gray ?? 0) > 240 || (a.gray ?? 0) < 120) { add('style', `reflet de gris ${a.gray} hors de [120, 240]`); break; }
  const cols = tiesOnly.map((a) => a.fill).filter((c): c is string => !!c); for (const c of cols) if (!tieColorOk(c) && c !== '#161616' && c !== mixHex(S.tieSpec.color, [0, 0, 0], 0.38) && c !== mixHex(S.tieSpec.color, [255, 255, 255], 0.5)) { add('style', `couleur de lien ${c} hors des teintes observées`); break; }
  if (S.tie && cols.length && !tieColorOk(S.tieSpec.color)) add('style', `couleur de lien ${S.tieSpec.color} hors des teintes observées (±40°)`);
  // — FAMILLE —
  if (S.hl) {
    const mass = Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length] as P2; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; const vMid = CROWN_V + (Math.min(...ring.map((p) => p[1])) + Math.max(...ring.map((p) => p[1]))) / 2;
    const M = hlMeasure(acc, mass, vMid); const B = HL_BIAS; const R = HL_RANGES;
    if (M.count === 0) add('family', 'reflets demandés mais aucune lentille produite');
    else {
      const bad = (n: string, v: number, lo: number, hi: number): void => { if (!(v >= lo && v <= hi)) add('family', `reflets : ${n} mesuré ${v.toFixed(4)} hors de [${lo.toFixed(4)}, ${hi.toFixed(4)}]`); };
      if (M.count >= 3) bad('part', M.share, R.share[0] * B.share[0], R.share[1] * B.share[1]);   // 1-2 lentilles : part quantifiée (une lentille ≈ 0,001), sans sens statistique
       bad('longueur', M.len, R.len[0] * B.len[0], R.len[1] * B.len[1]); bad('largeur', M.wid, R.wid[0] * B.wid[0], R.wid[1] * B.wid[1]);
      if (M.count >= 16 && M.upper < R.upper[0] - 0.3) add('family', `reflets : part en haut ${M.upper.toFixed(2)} sous la plage observée ${R.upper[0].toFixed(2)}`);
    }
  } else if (acc.some((a) => a.kind.startsWith('hl'))) add('family', 'reflets produits alors que la spécification n\'en demande pas');
  if (S.lobes > 0) {
    // le contour MESURÉ est celui de la SORTIE (masse pleine du profil), pas celui que la spécification redessinerait
    const contour = (P.solids?.[0]?.ring ?? []).map((p) => toST(p[0], p[1]));
    for (const [name, f, sg] of [['gauche', fits.left, -1], ['droit', fits.right, 1]] as const) { if (!f) continue; const c = creases(contour, S, sg); if (c !== S.lobes - 1) add('family', `chignon ${name} : ${c} creux mesurés pour ${S.lobes} touffes (attendu ${S.lobes - 1})`); }
  }
  return out;
}
