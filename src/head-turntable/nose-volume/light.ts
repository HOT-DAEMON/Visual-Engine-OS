import { dirToCam, v3 } from '../math';
import { PART } from '../mesh';
import type { GBuf } from '../raster';
import type { LightModel } from '../../relief/model';
import type { HeadTurnSpec, V3, View } from '../types';
import { noseVolume } from './mesh';
import { sampledField } from './mesher';

/** LUMIÈRE du nez volumétrique (`docs/NOSE-VOLUME-LIGHT.md`) : normale lissée de toon, ombre propre et ombre portée marchées dans le champ de distance. La géométrie ne change pas. */
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Rayon de lissage (U) de la normale éclairée : au-dessus des micro-reliefs (rebords, congés), sous la taille d'une aile (≈ 0,025 U). */
export const SMOOTH_R = 0.0055;
/**
 * NORMALE LISSÉE (technique de dessin animé : la frontière lumière / ombre suit la FORME, pas chaque congé) : gradient du champ échantillonné, à grand pas.
 * La normale du maillage reste la géométrie (silhouette, profondeur) ; celle-ci ne sert qu'à décider des tons.
 */
export function noseSmoothNormal(spec: HeadTurnSpec, e = SMOOTH_R): (p: V3, n: V3) => V3 {
  const S = noseVolume(spec).sample;
  return (p, n) => {
    const x = S(p.x + e, p.y, p.z) - S(p.x - e, p.y, p.z), y = S(p.x, p.y + e, p.z) - S(p.x, p.y - e, p.z), z = S(p.x, p.y, p.z + e) - S(p.x, p.y, p.z - e), l = Math.hypot(x, y, z);
    return l > 1e-9 ? v3(x / l, y / l, z / l) : n;
  };
}

const BODY = new WeakMap<object, (x: number, y: number, z: number) => number>();
/** Résultat d'un rayon d'ombre : part occultée `s` (0 = éclairé) et `near` (0 … 1) = proximité du CONTACT (1 = l'occulteur touche le point, 0 = il est à `CONTACT_FAR` ou plus). Réutilisé d'un pixel à l'autre (aucune allocation). */
export interface CastHit { s: number; near: number }
/** Distances (U) du contact : ombre pleine à moins de `CONTACT_NEAR` de l'occulteur = cœur d'ombre complet ; à `CONTACT_FAR` ou plus, plus de cœur. Choix de style (voir `docs/NOSE-VOLUME-SHADOW.md`). */
export const CONTACT_NEAR = 0.012, CONTACT_FAR = 0.034;
/**
 * OMBRE PORTÉE du nez sur le visage, marchée dans le VOLUME PLEIN (pas dans la profondeur écran : elle y était crénelée, avec une pointe parasite à la racine et fausse sous fort tangage).
 * `keep` = `volume.shadow` : la hauteur du nez au-dessus de la peau est ramenée à cette part (même sens de choix de style qu'avant). Remplit `out` pour un point de la peau (repère tête) :
 * la part occultée et la proximité du contact (le cœur de l'ombre portée est plus profond près de ce qui la projette).
 */
export function noseFaceShadowHit(spec: HeadTurnSpec, view: View, L: Pick<LightModel, 'dir' | 'soft'>, keep: number): (p: V3, out: CastHit) => CastHit {
  if (keep <= 0.01) return (_p, out) => { out.s = 0; out.near = 0; return out; };
  const { field: F, mesh } = noseVolume(spec);
  let B = BODY.get(mesh);
  if (!B) { B = sampledField(F.body, F.box, 0.0036); BODY.set(mesh, B); }
  const body = B, l = lightInHead(view, L.dir), box = F.box, k = 40 - 26 * Math.min(1, L.soft), zMax = box.z1;
  return (p, out) => {
    out.s = 0; out.near = 0;
    // rejet rapide : le rayon ne peut pas revenir vers la boîte du nez
    if (p.x < box.x0 && l.x <= 0 || p.x > box.x1 && l.x >= 0 || p.y < box.y0 && l.y <= 0 || p.y > box.y1 && l.y >= 0) return out;
    if (Math.abs(p.x) > box.x1 + 0.09 || p.y < box.y0 - 0.06 || p.y > box.y1 + 0.09) return out;
    let res = 1;
    for (let t = 0.004, i = 0; i < 60 && t < 0.13; i++) {
      const x = p.x + l.x * t, y = p.y + l.y * t, zf = F.face(x, y), z = zf + (p.z + l.z * t - zf) / keep;
      if (x <= box.x0 || x >= box.x1 || y <= box.y0 || y >= box.y1 || z >= zMax) { t += 0.004; continue; }
      const d = body(x, y, z);
      res = Math.min(res, (k * d) / t);
      if (res <= 0) { out.s = 1; out.near = 1 - smooth(CONTACT_NEAR, CONTACT_FAR, t); return out; }
      t += Math.max(0.0015, d * keep * 0.7);
    }
    out.s = 1 - smooth(0, 0.3, res);
    return out;
  };
}
/** Part de la peau occultée par le nez (sans le contact) : voir `noseFaceShadowHit`. */
export function noseFaceShadow(spec: HeadTurnSpec, view: View, L: Pick<LightModel, 'dir' | 'soft'>, keep: number): (p: V3) => number {
  const hit = noseFaceShadowHit(spec, view, L, keep), out: CastHit = { s: 0, near: 0 };
  return (p) => hit(p, out).s;
}
/** Direction de la lumière (repère caméra) ramenée dans le repère de la tête. */
export function lightInHead(view: View, dir: V3): V3 {
  const ex = dirToCam(v3(1, 0, 0), view), ey = dirToCam(v3(0, 1, 0), view), ez = dirToCam(v3(0, 0, 1), view), dot = (a: V3): number => a.x * dir.x + a.y * dir.y + a.z * dir.z;
  return v3(dot(ex), dot(ey), dot(ez));
}

/**
 * OMBRE PROPRE du nez, marchée dans le champ de distance vers la lumière (pénombre = plus petit dégagement relatif le long du rayon). Sans l'« acné » de l'ombre en espace écran,
 * qui découpait la base en éclats. Retourne la part OCCULTÉE (0 = éclairé), à passer à `shadeAt` comme ombre portée.
 */
export function noseSelfShadow(spec: HeadTurnSpec, view: View, L: Pick<LightModel, 'dir' | 'soft'>): (p: V3, n: V3) => number {
  const S = noseVolume(spec).sample, l = lightInHead(view, L.dir), k = 14 - 9 * Math.min(1, L.soft);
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

/**
 * COUTURE : à la racine et au pied, la normale ÉCLAIRÉE rejoint celle de la peau à mesure que la saillie s'annule (`noseReliefWeight`) :
 * sans cela le pied de la pyramide posait des échardes d'ombre sur le nasion vu de dessous.
 */
export function noseSeamNormal(spec: HeadTurnSpec): (p: V3, n: V3) => V3 {
  const F = noseVolume(spec).field, e = 0.004;
  return (p, n) => {
    const t = smooth(0.004, 0.02, p.z - F.face(p.x, p.y));   // plus large que `noseReliefWeight` : les flancs rasants du nasion se fondent sans fragments
    if (t >= 1) return n;
    const dx = (F.face(p.x + e, p.y) - F.face(p.x - e, p.y)) / (2 * e), dy = (F.face(p.x, p.y + e) - F.face(p.x, p.y - e)) / (2 * e), m = Math.hypot(dx, dy, 1);
    const x = -dx / m + (n.x + dx / m) * t, y = -dy / m + (n.y + dy / m) * t, z = 1 / m + (n.z - 1 / m) * t, l = Math.hypot(x, y, z) || 1;
    return v3(x / l, y / l, z / l);
  };
}

/** Poids 0 … 1 « relief du nez » d'un point : 0 à la couture (mêmes ombre et occlusion que la joue voisine), 1 sur le nez franc. */
export function noseReliefWeight(spec: HeadTurnSpec): (p: V3) => number {
  const F = noseVolume(spec).field;
  return (p) => smooth(0.0015, 0.012, p.z - F.face(p.x, p.y));
}
