import { hex, mix, type RGB } from '../color';
import { dirToCam, v3 } from '../math';
import { PART } from '../mesh';
import type { GBuf } from '../raster';
import type { Pal } from '../face-tex';
import type { LightModel, Tones } from '../../relief/model';
import type { HeadTurnSpec, V3, View } from '../types';
import { parseHex } from '../../core/color';
import { noseVolume } from './mesh';

/** MATIÈRE ET LUMIÈRE du nez volumétrique : intérieur des narines, occlusion de contact, brillance par région. Tons à bord net (style cel). */
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * SILLON ALAIRE : intersection de la peau avec l'ellipsoïde de l'aile légèrement agrandi, sur son arc supérieur. C'est une courbe 3D : elle suit toutes les rotations.
 * `groove.depth` règle sa largeur et sa force, `groove.length` l'arc couvert (de l'extérieur de l'aile vers la pointe), la traîne est effilée. Retourne 0 … 1.
 */
export function alarGroove(spec: HeadTurnSpec, p: V3): number {
  const D = spec.nose.regions!.volume!, A = noseVolume(spec).field.anchors;
  if (D.groove <= 0) return 0;
  let out = 0;
  for (const g of A.wings) {
    const dx = (p.x - g.c.x) / (g.ex * 1.14), dy = (p.y - g.c.y) / (g.ey * 1.14), dz = (p.z - g.c.z) / (g.ez * 1.14), q = Math.hypot(dx, dy, dz);
    const w = (0.0017 + 0.0019 * D.groove) / Math.min(g.ex, g.ey), line = 1 - smooth(0.55 * w, w, Math.abs(q - 1));
    if (line <= 0) continue;
    // angle dans le plan de face : 0 = bord externe, 90° = sommet de l'aile, 180° = côté pointe
    const th = Math.atan2(-dy, dx * g.side), end = -0.15 + 2.5 * (0.35 + 0.65 * D.grooveLength), fade = smooth(-0.55, -0.1, th) * (1 - smooth(end - 0.55, end, th));
    const off = Math.abs(p.x - A.tip.x), medial = smooth(A.tipHalf * 0.85, A.tipHalf * 1.2, off) * smooth(0.3 * Math.abs(g.c.x), 0.6 * Math.abs(g.c.x), off);   // jamais sur le lobule ni en travers du flanc
    out = Math.max(out, line * fade * medial);
  }
  return out;
}

/**
 * TRAITS DE LA POINTE (loi des petites morphologies) : une petite pointe se lit par son CONTOUR (trait sous le lobule : V si pointue, U si ronde, plat si carrée ; sillon médian si fendue) ;
 * une grande pointe se lit par son RELIEF, le trait s'y efface. Retourne la force 0 … 1.
 */
export function tipStroke(spec: HeadTurnSpec, p: V3): number {
  const D = spec.nose.regions!.volume!, A = noseVolume(spec).field.anchors, rx = A.tipHalf, dx = p.x - A.tip.x, dy = p.y - A.tip.y;
  if (p.z < A.tip.z - 1.1 * rx) return 0;
  const small = 0.35 + 0.65 * Math.min(1, (D.smallTip - 1) / 0.45), e = A.tipExp, k = (Math.abs(dx / (rx * 0.95)) ** e + Math.abs(dy / (A.tipRy * 0.9)) ** e) ** (1 / e);
  const under = (1 - smooth(0.08, 0.17, Math.abs(k - 1))) * smooth(0.25, 0.6, dy / A.tipRy);
  const cleft = A.cleft * (1 - smooth(0.0009, 0.002, Math.abs(dx))) * (1 - smooth(0.55, 0.95, Math.abs(dy - 0.25 * A.tipRy) / A.tipRy));
  return Math.max(under * small, cleft);
}

export function shadeNose(spec: HeadTurnSpec, col: RGB, p: V3, view: View, cav: number, open: number, pal: Pal, lit: { L: LightModel; tones: Tones; sh: number } | null): RGB {
  const D = spec.nose.regions!.volume!, F = noseVolume(spec).field, shadow = lit ? hex(lit.tones.shadow) : pal.shade;
  let c = col;
  // occlusion de contact : sillons alaires, raccord columelle, joue (deux paliers nets)
  const occ = 0.45 * smooth(0.26, 0.34, 1 - open) + 0.35 * smooth(0.45, 0.53, 1 - open);
  if (occ > 0) c = mix(c, mix(shadow, pal.ink, 0.12), occ * 0.7);
  const point = cav > 0.02 ? 0 : tipStroke(spec, p);
  if (point > 0) c = mix(c, mix(shadow, pal.ink, 0.3), point * 0.75);
  // sillon alaire : LE trait qui fait lire l'aile au dessin
  const stroke = cav > 0.02 ? 0 : alarGroove(spec, p);
  if (stroke > 0) c = mix(c, mix(c, pal.ink, 0.55), stroke * (0.45 + 0.55 * D.groove));   // assombrit la teinte en place : lisible aussi dans l'ombre
  // ACCENT NARINAIRE (convention de dessin) : la lèvre de l'ouverture est soulignée sur la peau qui la borde ; de face, c'est elle qui fait lire la narine
  if (cav <= 0.02) {
    const q = F.cavity(p.x, p.y, p.z), w = 0.004 + 0.006 * D.visibility, n = F.nostrils[q.side < 0 ? 0 : 1], front = smooth(-0.4 * n.long, 0.5 * n.long, p.z - n.c.z);
    if (q.t < 0.45 && q.d < w) c = mix(c, mix(shadow, pal.ink, 0.6), (1 - smooth(0.6 * w, w, q.d)) * front * (0.6 + 0.4 * D.visibility));
  }
  // intérieur des narines : paroi chaude au bord, sombre au fond
  if (cav > 0) {
    const wall = mix(shadow, pal.lip, 0.45), deep = mix(pal.ink, pal.lip, 0.15);
    c = mix(c, mix(wall, deep, smooth(0.3, 0.75, cav)), smooth(0.02, 0.3, cav));
    return c;
  }
  // brillance sébacée par région : pointe (large), arête (trait suivant la courbure), ailes (faible)
  if (!lit || D.v.gloss <= 0) return c;
  // Un SEUL reflet par région, sur des normales de substitution (sphère à la pointe, cylindre sur l'arête) : les petits reliefs ne le morcellent pas. Sa taille grandit avec `gloss`.
  const A = F.anchors, L = lit.L.dir, hl = Math.hypot(L.x, L.y, L.z + 1), H = v3(L.x / hl, L.y / hl, (L.z + 1) / hl);
  const ndh = (nx: number, ny: number, nz: number): number => { const m = Math.hypot(nx, ny, nz) || 1, q = dirToCam(v3(nx / m, ny / m, nz / m), view); return q.x * H.x + q.y * H.y + q.z * H.z; };
  const R = 0.026, dx = p.x - A.tip.x, dy = p.y - A.tip.y, tipW = 1 - smooth(0.9, 1.15, Math.hypot(dx / R, dy / R, (p.z - A.tip.z) / R));
  const tipK = tipW * smooth(0, 0.006, ndh(dx, dy, p.z - (A.tip.z - R)) - (1 - 0.075 * D.v.gloss));
  const rx = A.ridgeX(p.y), rh = Math.max(0.005, 0.6 * A.ridgeHalf(p.y)), along = smooth(F.box.y0 + 0.05, F.box.y0 + 0.09, p.y) * (1 - smooth(A.tip.y - 0.055, A.tip.y - 0.03, p.y));
  const bridgeK = along * (1 - smooth(0.9, 1.1, Math.abs(p.x - rx) / rh)) * smooth(0, 0.01, ndh((p.x - rx) / rh, -0.1, 1) - (1 - 0.11 * D.v.gloss));
  const k = Math.max(tipK, 0.75 * bridgeK) * lit.sh;   // jamais de reflet dans l'ombre
  if (k > 0) c = mix(c, mix(parseHex(lit.L.color) as RGB, [255, 255, 255], 0.5), k * (0.25 + 0.5 * D.v.gloss));
  return c;
}

/**
 * OMBRE PROPRE du nez, marchée dans le champ de distance vers la lumière (pénombre = plus petit dégagement relatif le long du rayon). Sans l'« acné » de l'ombre en espace écran,
 * qui découpait la base en éclats. Retourne la part OCCULTÉE (0 = éclairé), à passer à `shadeAt` comme ombre portée.
 */
export function noseSelfShadow(spec: HeadTurnSpec, view: View, L: Pick<LightModel, 'dir' | 'soft'>): (p: V3, n: V3) => number {
  const S = noseVolume(spec).sample, ex = dirToCam(v3(1, 0, 0), view), ey = dirToCam(v3(0, 1, 0), view), ez = dirToCam(v3(0, 0, 1), view);
  const dot = (a: V3): number => a.x * L.dir.x + a.y * L.dir.y + a.z * L.dir.z, l = v3(dot(ex), dot(ey), dot(ez)), k = 14 - 9 * Math.min(1, L.soft);   // lumière ramenée dans le repère de la tête
  return (p, n) => {
    let res = 1;
    for (let t = 0.007, i = 0; i < 24 && t < 0.07; i++) {
      const d = S(p.x + n.x * 0.004 + l.x * t, p.y + n.y * 0.004 + l.y * t, p.z + n.z * 0.004 + l.z * t);
      res = Math.min(res, (k * d) / t); if (res <= 0) return 1;
      t += Math.max(0.0025, d * 0.8);
    }
    return 1 - smooth(0.15, 0.75, Math.max(0, res));   // les occlusions faibles (rasantes) ne posent pas de points
  };
}

/** Profondeur vue par l'occlusion ÉCRAN : sans le nez. Il y traçait un anneau sombre sur la joue ; son occlusion (sillons, jonctions) est lue sur son champ. */
export function noseOccluderless(g: GBuf, depth: Float32Array): Float32Array {
  const d = Float32Array.from(depth);
  for (let k = 0; k < d.length; k++) if (g.id[k] === PART.nose) d[k] = -Infinity;
  return d;
}

/** Profondeur vue par l'ombre portée : la saillie du nez est ramenée à la part `keep` (`volume.shadow`, choix de style). */
export function noseCastDepth(spec: HeadTurnSpec, g: GBuf, depth: Float32Array, view: View, keep: number): Float32Array {
  if (!spec.nose.regions?.volume) return depth;
  const d = Float32Array.from(depth), F = noseVolume(spec).field, cz = dirToCam(v3(0, 0, 1), view).z;
  for (let k = 0; k < d.length; k++) if (g.id[k] === PART.nose) d[k] = d[k]! - (1 - keep) * Math.max(0, g.P[3 * k + 2]! - F.face(g.P[3 * k]!, g.P[3 * k + 1]!)) * cz;
  return d;
}

/**
 * TRANSFERT DE NORMALES (rendu non photoréaliste) : les petits reliefs cassaient la frontière lumière / ombre du style cel en éclats. La normale ÉCLAIRÉE est ramenée vers une forme simple :
 * le PLAN DE BASE sous le nez (avec UNE seule décision lumière / ombre, `shade` : éclairé de biais, il basculait pixel par pixel autour du seuil), une SPHÈRE à la pointe, et, près du PROFIL, la normale du VISAGE sur le flanc (sinon le flanc restait clair sur une joue dans l'ombre). Géométrie, silhouette et cavités ne changent pas. `w` (0 … 0,8) = part ramenée (l'ombre propre est atténuée d'autant).
 */
export function noseProxy(spec: HeadTurnSpec, view: View, light: V3): (p: V3, n: V3, cav: number) => { n: V3; w: number; shade: number } {
  const F = noseVolume(spec).field, A = F.anchors, z = A.tip.z - 0.03, slope = (F.floor(z - 0.01) - F.floor(z + 0.01)) / 0.02, l = Math.hypot(1, slope), base = v3(0, 1 / l, slope / l), R = 1.15 * A.tipHalf;
  const toward = (n: V3, t: V3, w: number): V3 => { const x = n.x + (t.x - n.x) * w, y = n.y + (t.y - n.y) * w, q = n.z + (t.z - n.z) * w, m = Math.hypot(x, y, q) || 1; return v3(x / m, y / m, q / m); };
  const side = smooth(0.93, 0.995, Math.abs(Math.sin((view.yaw * Math.PI) / 180))), e = 0.004, below = smooth(12, 30, view.pitch);
  const faceN = (p: V3): V3 => { const dx = (F.face(p.x + e, p.y) - F.face(p.x - e, p.y)) / (2 * e), dy = (F.face(p.x, p.y + e) - F.face(p.x, p.y - e)) / (2 * e), m = Math.hypot(dx, dy, 1); return v3(-dx / m, -dy / m, 1 / m); };
  const bc = dirToCam(base, view), dim = 1 - smooth(0.2, 0.34, bc.x * light.x + bc.y * light.y + bc.z * light.z);   // plan de base mal éclairé → tout entier en ombre
  return (p, n, cav) => {
    if (cav > 0.02) return { n, w: 0, shade: 0 };
    const dx = p.x - A.tip.x, dy = p.y - A.tip.y, dz = p.z - (A.tip.z - R), m = Math.hypot(dx, dy, dz) || 1;
    // VUE DE DESSOUS : toute la zone de la base (parois de columelle comprises) est traitée en UN plan, sinon leurs ombres propres la morcelaient en taches
    const zone = below * smooth(-0.022, -0.012, p.y - F.floor(p.z));
    const tip = 0.55 * (1 - smooth(1, 1.5, Math.hypot(dx, dy, p.z - A.tip.z) / R)) * (1 - zone), under = Math.max(0.8 * smooth(0.3, 0.75, n.x * base.x + n.y * base.y + n.z * base.z), 0.95 * zone);
    const flank = 0.92 * side * (1 - Math.min(1, tip / 0.55)) * (1 - Math.min(1, under / 0.8));
    if (flank > under && flank > tip) return { n: toward(n, faceN(p), flank), w: flank, shade: 0 };
    if (under >= tip) return under > 0 ? { n: toward(n, base, under), w: under, shade: dim * smooth(0.3, 0.6, under) } : { n, w: 0, shade: 0 };
    // la forme simple garde le CARACTÈRE de la pointe : exposant du lobule (pointue / ronde / carrée) et deux bosses si elle est fendue
    const e = A.tipExp, half = A.cleft > 0 ? Math.min(Math.abs(dx), 0.3 * R) * Math.sign(dx) * A.cleft : 0, ux = (dx - half) / m, uy = dy / m;
    const sx = Math.sign(ux) * Math.abs(ux) ** (e - 1), sy = Math.sign(uy) * Math.abs(uy) ** (e - 1), sz = dz / m, len = Math.hypot(sx, sy, sz) || 1;
    return { n: toward(n, v3(sx / len, sy / len, sz / len), tip), w: tip, shade: 0 };
  };
}

/** Poids 0 … 1 « relief du nez » d'un point : 0 à la couture (mêmes ombre et occlusion que la joue voisine), 1 sur le nez franc. */
export function noseReliefWeight(spec: HeadTurnSpec): (p: V3) => number {
  const F = noseVolume(spec).field;
  return (p) => smooth(0.0015, 0.012, p.z - F.face(p.x, p.y));
}
