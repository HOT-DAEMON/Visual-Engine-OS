import { mulberry32 } from '../../../core/prng';
import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import type { Poly } from '../../poly';
import type { MouthGeo } from '../types';

/** Un reflet : polygone (déjà positionné sur la lèvre), lèvre portante, poids de zone (0–1) et famille (sert aux contrôles anatomiques). */
export interface Glint { readonly kind: 'crest' | 'window' | 'arc' | 'sparkle' | 'rim'; readonly lip: 'upper' | 'lower'; readonly poly: Poly; readonly weight: number; readonly c: Vec }
export interface SculptGeo {
  readonly glints: readonly Glint[];
  /** Bandes de noyau (ligne de fermeture) : au-dessus (lèvre supérieure) et au-dessous (lèvre inférieure). */
  readonly core: { readonly upper: Poly; readonly lower: Poly } | null;
  readonly lipH: number;
  readonly upperH: number;
}

/** Ruban autour d'une ligne médiane : `w(s)` = demi-épaisseur à l'abscisse curviligne s ∈ [0,1]. Aucune pointe : le profil est un sinus^0,7. */
export function ribbon(pts: readonly Vec[], w: (s: number) => number): Poly {
  const n = pts.length, top: Vec[] = [], bot: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)] as Vec, b = pts[Math.min(n - 1, i + 1)] as Vec, p = pts[i] as Vec;
    const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, h = w(i / (n - 1));
    top.push({ x: p.x + nx * h, y: p.y + ny * h });
    bot.push({ x: p.x - nx * h, y: p.y - ny * h });
  }
  return [...top, ...bot.reverse()];
}
const taper = (s: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.7;
const quad = (c: Vec, w: number, h: number, tiltRad: number): Poly => {
  // superellipse (n = 2,6) à 14 sommets : capsule douce, ni rectangle ni ellipse (les fenêtres de reflet des références sont des fentes à bouts ronds)
  const cs = Math.cos(tiltRad), sn = Math.sin(tiltRad), n = 2 / 2.6;
  return Array.from({ length: 14 }, (_, i) => {
    const t = (2 * Math.PI * i) / 14, ct = Math.cos(t), st = Math.sin(t), x = 0.5 * w * Math.sign(ct) * Math.abs(ct) ** n, y = 0.5 * h * Math.sign(st) * Math.abs(st) ** n;
    return { x: c.x + x * cs - y * sn, y: c.y + x * sn + y * cs };
  });
};
const at = (a: readonly Vec[], f: number): Vec => { const x = Math.min(a.length - 1, Math.max(0, f * (a.length - 1))), i = Math.floor(x), t = x - i, p = a[i] as Vec, q = a[Math.min(a.length - 1, i + 1)] as Vec; return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; };

/**
 * Géométrie des reflets sculptés. `lightX` ∈ [−1, 1] (direction de la lumière dans l'image) décale les reflets vers la lumière. Les polygones sont
 * calculés sur la géométrie de base (`mouthGeometry`) puis ROGNÉS par la forme finale des lèvres au rendu : ils ne dépassent jamais.
 */
export function sculptGeo(p: FaceParams, m: MouthGeo, lightX: number): SculptGeo | null {
  const S = p.mouth.finish.sculpt;
  if (S.mode !== 'on' || m.closure.length < 5) return null;
  const N = m.closure.length, hm = m.halfWidth, rnd = mulberry32(S.specular.seed >>> 0);
  const upperTop = m.upperLip.slice(0, N), upperEdge = [...m.upperLip.slice(N)].reverse(), lowerTop = m.lowerLip.slice(0, N), lowerBot = [...m.lowerLip.slice(N)].reverse();
  const mid = (N - 1) / 2, lipH = Math.max(1, (lowerBot[mid] as Vec).y - (lowerTop[mid] as Vec).y), upperH = Math.max(1, (upperEdge[mid] as Vec).y - (upperTop[mid] as Vec).y);
  const zone = (u: number, lip: 'upper' | 'lower'): number => (lip === 'upper' ? S.zones.upper : S.zones.lower) * (S.zones.edges + (S.zones.center - S.zones.edges) * Math.max(0, 1 - Math.abs(u)));
  const shift = 0.1 * lightX * hm;
  const line = (a: readonly Vec[], b: readonly Vec[], f: number, u0: number, u1: number, k = 14): Vec[] => Array.from({ length: k }, (_, i) => { const u = u0 + ((u1 - u0) * i) / (k - 1), f2 = (u + 1) / 2, pa = at(a, f2), pb = at(b, f2); return { x: pa.x + shift, y: pa.y + (pb.y - pa.y) * f }; });
  const glints: Glint[] = [];
  const push = (kind: Glint['kind'], lip: Glint['lip'], poly: Poly, u: number, c: Vec, scale = 1): void => { const w = zone(u, lip) * scale; if (w > 0.04) glints.push({ kind, lip, poly, weight: Math.min(1, w), c }); };
  const kind = S.specular.kind, sp = S.specular.spread;
  const crestU0 = -0.55 + 0.15 * lightX, crestU1 = 0.42 + 0.15 * lightX;
  // Crête de la lèvre inférieure : traînée qui suit la courbure (ligne à 34 % de l'épaisseur sous la fermeture).
  if (kind === 'soft' || kind === 'streak' || kind === 'multi') {
    // La crête est INTERROMPUE (références 08-p4, 18 : la traînée se casse aux frontières des lobes) : 1 à 3 segments séparés par de petits intervalles.
    const nSeg = kind === 'soft' ? 1 : 2 + Math.round(2 * sp), span = (crestU1 - crestU0) / nSeg, gapU = nSeg > 1 ? 0.07 : 0;
    for (let q = 0; q < nSeg; q++) {
      const a0 = crestU0 + q * span + (q > 0 ? gapU / 2 : 0), a1 = crestU0 + (q + 1) * span - (q < nSeg - 1 ? gapU / 2 : 0), c = line(lowerTop, lowerBot, kind === 'soft' ? 0.4 : 0.34, a0, a1, 10);
      push('crest', 'lower', ribbon(c, (s2) => (kind === 'soft' ? 0.2 : 0.05 + 0.025 * sp) * lipH * taper(s2)), (a0 + a1) / 2, at(c, 0.5), q === 0 ? 1 : 0.85);
    }
    if (kind !== 'soft') { const c2 = line(lowerTop, lowerBot, 0.5, 0.3 + 0.1 * lightX, 0.62 + 0.1 * lightX, 8); push('crest', 'lower', ribbon(c2, (s) => 0.045 * lipH * taper(s)), 0.45, at(c2, 0.5), 0.7); }
  }
  // Fenêtres : 2 à 4 fentes verticales (reflets de sources étendues) réparties sur le lobe, inclinées selon la pente locale de la lèvre.
  if (kind === 'window' || kind === 'multi') {
    const k = kind === 'multi' ? 3 : Math.round(2 + 2 * sp);
    for (let i = 0; i < k; i++) {
      const u = -0.5 + (1.0 * (i + 0.5)) / k + (rnd() - 0.5) * 0.12 + 0.12 * lightX, f = kind === 'multi' ? 0.62 + 0.08 * rnd() : 0.4 + 0.1 * rnd(), a = at(lowerTop, (u + 0.97) / 2 - 0.0), b = at(lowerBot, (u + 1) / 2), pc = { x: a.x + shift, y: a.y + (b.y - a.y) * f };
      const nb = at(lowerTop, Math.min(1, (u + 1) / 2 + 0.05)), slope = Math.atan2(nb.y - a.y, nb.x - a.x);
      push('window', 'lower', quad(pc, (0.05 + 0.04 * rnd() + (i === Math.floor(k / 2) ? 0.025 : 0)) * hm, ((kind === 'multi' ? 0.16 : 0.26) + (kind === 'multi' ? 0.14 : 0.24) * rnd()) * lipH, slope * 0.6 + (rnd() - 0.5) * 0.35), u, pc, 1);
    }
  }
  // Étincelles : petits points très brillants (reflets secondaires), uniquement en `multi`.
  if (kind === 'multi') for (let i = 0; i < Math.round(2 + 4 * sp); i++) { const u = (rnd() - 0.5) * 1.5, lip = rnd() < 0.7 ? 'lower' : 'upper', a = lip === 'lower' ? lowerTop : upperTop, b = lip === 'lower' ? lowerBot : upperEdge, pa = at(a, (u + 1) / 2), pb = at(b, (u + 1) / 2), pc = { x: pa.x, y: pa.y + (pb.y - pa.y) * (0.3 + 0.4 * rnd()) }; push('sparkle', lip, quad(pc, 0.02 * hm * (0.7 + rnd()), 0.02 * hm * (0.7 + rnd()), 0), u, pc, 0.9); }
  // Arcs de la lèvre supérieure : un croissant par lobe (de part et d'autre de l'arc de Cupidon), plus faible que la lèvre inférieure.
  if (kind !== 'window') for (const s of [-1, 1]) {
    const u0 = s < 0 ? -0.62 : 0.12, u1 = s < 0 ? -0.12 : 0.62, c = line(upperTop, upperEdge, 0.3, u0, u1, 10);
    push('arc', 'upper', ribbon(c, (t) => 0.1 * upperH * taper(t)), (u0 + u1) / 2, at(c, 0.5), 0.8);
  }
  // Liseré bas : lumière réfléchie par le bord inférieur de la lèvre inférieure (ligne fine à 88 % de l'épaisseur).
  if (S.rim > 0.03) { const c = line(lowerTop, lowerBot, 0.88, -0.55, 0.55, 12); glints.push({ kind: 'rim', lip: 'lower', poly: ribbon(c, (t) => 0.03 * lipH * taper(t)), weight: S.rim, c: at(c, 0.5) }); }
  // Noyau : bandes de part et d'autre de la ligne de fermeture (épaisseur 16 % de la lèvre), nulles aux commissures.
  const band = (side: -1 | 1): Poly => ribbon(m.closure.map((q) => ({ x: q.x, y: q.y + side * 0.1 * lipH })), (t) => 0.1 * lipH * taper(t));
  return { glints, core: S.core > 0.02 ? { upper: band(-1), lower: band(1) } : null, lipH, upperH };
}
