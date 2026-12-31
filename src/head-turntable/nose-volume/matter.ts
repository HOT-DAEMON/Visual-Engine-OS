import { hex, mix, type RGB } from '../color';
import { dirToCam, v3 } from '../math';
import type { LightModel, Tones } from '../../relief/model';
import type { HeadTurnSpec, V3, View } from '../types';
import { parseHex } from '../../core/color';
import { noseVolume } from './mesh';
import { lightInHead } from './light';
import { dorsumRead } from './dorsum-read';

/**
 * MATIÈRE du nez volumétrique (`docs/NOSE-VOLUME-LIGHT.md`) : ce que la peau fait de la lumière, région par région.
 *  · dans l'OMBRE : lumière renvoyée par la lèvre et le menton sur les formes convexes tournées vers le bas (lisière de columelle, rebords, sous-pointe) ;
 *  · dans la LUMIÈRE : reflets par région (pointe, ailes), dont la taille et la netteté suivent la rugosité, et la forme suit la courbure (pointe pointue / carrée / fendue).
 * La géométrie et la silhouette ne changent pas. Les constantes sont des choix de style, non mesurés sur des sujets réels.
 */
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export interface LitNose { readonly L: LightModel; readonly tones: Tones; readonly sh: number; /** Ombre DESSINÉE (`cel.ts`) : ni assombrissement d'occlusion, ni rebond, ni dégradé de narine. */ readonly drawn?: boolean }

/** Pas de la courbure (U). */
export const CURV_H = 0.0095;

/** Courbure moyenne (≈ 2 / rayon, 1/U) du champ au point `p` : > 0 bombé, < 0 creux, 0 plan. */
export function noseCurvature(spec: HeadTurnSpec, p: V3): number {
  const S = noseVolume(spec).field.sdf, h = CURV_H;   // champ EXACT : la grille trilinéaire posait des facettes dans les seuils
  return (S(p.x + h, p.y, p.z) + S(p.x - h, p.y, p.z) + S(p.x, p.y + h, p.z) + S(p.x, p.y - h, p.z) + S(p.x, p.y, p.z + h) + S(p.x, p.y, p.z - h) - 6 * S(p.x, p.y, p.z)) / (h * h);
}
/** Direction (repère tête) d'où revient la lumière renvoyée : d'en bas, du côté opposé à la clé. */
export function bounceInHead(view: View, L: Pick<LightModel, 'dir'>): V3 {
  const x = -0.5 * L.dir.x, y = 0.8, z = 0.35, m = Math.hypot(x, y, z);
  return lightInHead(view, v3(x / m, y / m, z / m));
}

/** Ton d'une zone à l'OMBRE : lumière renvoyée sur les bombés tournés vers le bas, SOUS le centre de la pointe (sous-pointe, columelle, rebords). `n` = normale lissée (repère tête). */
export function shadowMatter(spec: HeadTurnSpec, c: RGB, p: V3, n: V3, view: View, lit: LitNose): RGB {
  const bounce = spec.nose.regions!.volume!.v.material.bounce, soft = lit.L.style === 'soft', A = noseVolume(spec).field.anchors;
  const below = smooth(-0.004, 0.006, p.y - A.tip.y);
  if (bounce <= 0 || below <= 0) return c;
  const b = bounceInHead(view, lit.L), facing = n.x * b.x + n.y * b.y + n.z * b.z;
  const band = below * smooth(soft ? 0.3 : 0.56, soft ? 0.95 : 0.66, facing) * smooth(soft ? 20 : 55, soft ? 160 : 80, noseCurvature(spec, p));
  const k = soft ? band : smooth(0.4, 0.6, band);   // dessin à aplats : UN ton de rebond à bord net (pas un dégradé qui multiplie les plages)
  return k > 0 ? mix(c, hex(lit.tones.lit), k * 0.62 * bounce) : c;
}

/** Écart de dômes au-delà duquel la pointe porte deux reflets (le courant est 0,32 ; la famille bifide 0,85) ; montée du reflet par unité de `domes.height`, en demi-hauteurs. */
const SPLIT_FROM = 0.62, GLINT_RISE = 0.38;
/** Demi-largeur de boule du nez courant (U) et bornes du facteur de taille du reflet de pointe. */
const TIP_REF = 0.016, GLINT_MIN = 0.65, GLINT_MAX = 1.55;
/** Demi-longueur maximale du reflet de crête (U), demi-largeur minimale, et relief de bosse sous lequel il n'est pas posé. */
const GLINT_LONG = 0.024, GLINT_WIDE = 0.0026, GLINT_FROM = 0.35;
/** Reflet de crête (0 … 1), bord net : amande effilée aux deux bouts, décalée vers la lumière. Sa longueur suit celle de la bosse, sa largeur celle de l'arête. */
export function ridgeGlint(spec: HeadTurnSpec, p: V3, n: V3, side: -1 | 1, gloss: number): number {
  const D = dorsumRead(spec), A = noseVolume(spec).field.anchors;
  const bump = D.height > 0 ? D.weight : 0, straight = bump > 0 ? 0 : D.straight;
  if (Math.max(bump, straight) < GLINT_FROM || n.z <= 0) return 0;
  const rootY = spec.nose.rootY, span = A.tip.y - rootY;
  const y = bump > 0 ? D.y : rootY + 0.42 * span, long = bump > 0 ? Math.min(GLINT_LONG, D.half) : 0.3 * span;
  const v = (p.y - y) / long;
  if (Math.abs(v) >= 1) return 0;
  const wide = Math.max(GLINT_WIDE, (bump > 0 ? 0.36 : 0.14) * A.ridgeHalf(y)) * (1 - v * v);
  const u = (p.x - A.ridgeX(p.y)) * side - 0.3 * A.ridgeHalf(y);
  return (1 - smooth(wide - 0.0006, wide + 0.0006, Math.abs(u))) * (0.45 + 0.5 * gloss) * Math.max(bump, straight);
}

/** Reflets par région : un seul par région, sur des normales de substitution (les petits reliefs ne le morcellent pas). Jamais dans l'ombre. */
export function noseHighlights(spec: HeadTurnSpec, c: RGB, p: V3, n: V3, view: View, lit: LitNose): RGB {
  const D = spec.nose.regions!.volume!, gloss = D.v.gloss;
  if (gloss <= 0 || lit.sh <= 0) return c;
  const F = noseVolume(spec).field, A = F.anchors, L = lit.L.dir, hl = Math.hypot(L.x, L.y, L.z + 1), H = v3(L.x / hl, L.y / hl, (L.z + 1) / hl), R = D.v.material.roughness, soft = lit.L.style === 'soft';
  const ndh = (nx: number, ny: number, nz: number): number => { const m = Math.hypot(nx, ny, nz) || 1, q = dirToCam(v3(nx / m, ny / m, nz / m), view); return q.x * H.x + q.y * H.y + q.z * H.z; };
  /** Lobe d'un reflet : `rough` élargit la tache (`width`), adoucit son bord et l'éteint. */
  const lobe = (d: number, width: number, edge: number, rough: number): number => {
    const w = width * gloss * (0.3 + 2 * rough), e = edge * (soft ? 4 : 1) * (0.4 + 1.7 * rough);
    return smooth(0, e, d - (1 - w)) * (0.25 + 0.5 * gloss) * Math.max(0, 1.35 - rough);
  };
  // POINTE : tache centrée sur la direction miroir, FORME réglée par `morph.tip.point` (exposant du lobule) : pointue = losange étroit et haut, carrée = rectangle large ; fendue = un reflet par dôme.
  const r = 0.026, e = A.tipExp, sharp = Math.min(1, Math.max(0, 2 - e) / 0.5), square = Math.min(1, Math.max(0, e - 2) / 1.5);
  // Deux reflets dès que les dômes sont fendus OU nettement écartés ; leur hauteur suit `domes.height` et le dôme inégal (`domeSkew`).
  const apart = D.separation > SPLIT_FROM, domes = A.cleft > 0.15 || apart ? [-1, 1] : [0];
  const reach = A.cleft > 0.15 ? 0.5 : 0.28 + 0.55 * D.separation;
  const inv = lightInHead(view, H), q = 2 - 0.95 * sharp + 3 * square;
  // La TAILLE du reflet suit celle de la boule : à taille fixe, petite et grande pointes se lisaient pareil de face.
  // Deux dômes : deux reflets VOISINS, qui ne grossissent pas (agrandis, ils fusionnaient en un rectangle sur une grande pointe bifide).
  const size = Math.min(domes.length > 1 ? 1 : GLINT_MAX, Math.max(GLINT_MIN, (A.tipHalf / TIP_REF) ** 0.75));
  let k = 0;
  for (const s of domes) {
    const rise = -A.tipRy * (GLINT_RISE * D.domeHeight + 0.11 * D.v.domeSkew * s);
    const dx = p.x - A.tip.x - s * reach * A.tipHalf, dy = p.y - A.tip.y - rise, dz = p.z - (A.tip.z - r), rr = s === 0 ? r : 0.6 * r;
    const near = 1 - smooth(0.9, 1.15, Math.hypot(dx / (rr * size), dy / (r * size), (p.z - A.tip.z) / (r * size * (1 + 0.6 * Math.abs(D.domeHeight)))));
    if (near <= 0) continue;
    const m = Math.hypot(dx, dy, dz) || 1, o = dirToCam(v3(dx / m - inv.x, dy / m - inv.y, dz / m - inv.z), view);
    const w = (s === 0 ? 0.075 : 0.05) * gloss * (0.3 + 2 * R.tip), rad = Math.sqrt(2 * w) * size, a = rad * (1 - 0.3 * sharp + 0.55 * square), b = rad * (1 + 0.45 * sharp - 0.3 * square);
    const shape = (Math.abs(o.x / a) ** q + Math.abs(o.y / b) ** q) ** (1 / q), edge = (soft ? 0.5 : 0.09) * (0.4 + 1.7 * R.tip);
    // `tip.highlight` : force du reflet de pointe, 0 = éteint, 0,5 = neutre, 1 = double (plafonné).
    k = Math.max(k, near * (1 - smooth(1 - edge, 1 + edge, shape)) * Math.min(1, (0.25 + 0.5 * gloss) * Math.max(0, 1.35 - R.tip) * D.links.shine));
  }
  // CRÊTE : UN reflet en amande sur le relief du dos (bosse) ou une longue ligne sur une arête continue (grecque). De face, c'est lui qui dit le profil.
  k = Math.max(k, ridgeGlint(spec, p, n, L.x >= 0 ? 1 : -1, gloss));
  // AILES : une tache large et faible sur le bombé externe.
  for (const g of A.wings) {
    const x = (p.x - g.c.x) / g.ex, y = (p.y - g.c.y) / g.ey, z = (p.z - g.c.z) / g.ez, q = Math.hypot(x, y, z);
    let near = (1 - smooth(1.15, 1.5, q)) * smooth(0.5, 0.9, q) * smooth(0, 0.3, x * g.side);   // bombé EXTERNE seulement
    if (near <= 0) continue;
    const ux = x / g.ex, uy = y / g.ey, uz = z / g.ez, m = Math.hypot(ux, uy, uz) || 1;
    near *= smooth(0.55, 0.8, (n.x * ux + n.y * uy + n.z * uz) / m);   // la peau doit être celle de l'aile (pas le plan de base voisin)
    if (near <= 0) continue;
    // dessin à aplats : sur l'aile, un reflet n'existe que si la peau y est nettement plus brillante que mate, et il est à bord NET (un voile pâle se lisait comme une salissure)
    const wide = 0.16 * gloss * Math.max(0, 0.7 - R.alae);
    k = Math.max(k, lit.drawn ? (wide > 0 ? near * smooth(0, 0.004, ndh(ux, uy, uz) - (1 - wide)) * (0.35 + 0.4 * gloss) : 0) : near * lobe(ndh(ux, uy, uz), 0.07, 0.008, R.alae));
  }
  k = Math.min(1, k * lit.sh);
  return k > 0 ? mix(c, mix(parseHex(lit.L.color) as RGB, [255, 255, 255], 0.5), k) : c;
}
