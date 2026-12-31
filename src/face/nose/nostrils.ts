import { clamp, clamp01 } from '../../core/math';
import { rotate } from '../curve';
import type { Vec } from '../../geometry/eye/primitives';
import type { FaceParams } from '../../schema';
import type { NoseFrame } from './frame';
import { inPoly } from '../poly';
import { bipolar } from './morph';
import { flareK, hasSides, SIDE_GAIN, sideOf } from './sides';
import type { NoseAlaGeo, NostrilGeo } from './types';

/** Nombre de sommets du contour d'une narine. */
const N_POINTS = 28;

/**
 * Part de la MARGE LIBRE du couloir (entre la columelle et 78 % de la crête alaire, une fois la narine posée) dont la narine s'éloigne de la columelle.
 * 0 = narine collée à la columelle (ancienne loi : séparation 0,300 pour le nez par défaut) ; 1 = collée au flanc de l'aile. AJUSTÉE (pas choisie à l'œil) pour que le nez par défaut
 * retrouve la MÉDIANE mesurée sur la réf. 03 (séparation / largeur du nez = 0,431, `refs.generated.ts`) : 0,42. Validée contre une plage non utilisée à l'ajustement (réf. 05 : 0,26–0,55) et sur
 * les axes largeur, évasement, columelle, taille, forme, inclinaison (tests/nose-nostril-placement.test.ts). docs/NOSE-NOSTRIL-PLACEMENT.md.
 */
export const NOSTRIL_PLACEMENT = 0.42;

/**
 * Contour d'une narine : une GOUTTE (large en bas, effilée vers le haut) dans son repère propre (u le long de l'axe, de bas en haut ;
 * v perpendiculaire), puis tournée de `tilt`. Pour la narine droite, le haut converge vers la ligne médiane (rotation vers x < 0).
 */
export function dropPoly(c: Vec, a: number, b: number, tiltDeg: number, side: -1 | 1): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < N_POINTS; i++) {
    const th = (2 * Math.PI * i) / N_POINTS;
    const u = a * Math.cos(th);
    // Demi-largeur en u : ellipse, élargie vers le bas (u < 0) de 35 % — c'est ce qui fait la goutte.
    const v = b * Math.sin(th) * (1 - 0.35 * (u / a));
    // Repère local → hôte : l'axe « vers le haut » est -y ; la rotation incline le haut vers l'intérieur.
    const r = rotate({ x: v, y: -u }, -side * tiltDeg);
    out.push({ x: c.x + r.x, y: c.y + r.y });
  }
  return out;
}

/**
 * Narines. Elles ont leur propre forme (`shape` : ronde → fente), leur orientation (`tiltDeg`), leur visibilité (dérivée de
 * l'orientation de la pointe : relevée → ouvertes, abaissée → cachées) et leur asymétrie. Elles sont bornées à la bande
 * pointe → base du nez : jamais deux points noirs posés n'importe où, toujours une ouverture située SOUS la pointe, dans l'aile.
 */
export function nostrilGeometry(p: FaceParams, F: NoseFrame, alae?: { left: NoseAlaGeo; right: NoseAlaGeo }): { left: NostrilGeo; right: NostrilGeo } {
  const n = p.nose;
  const o = n.nostrils;
  const band = F.baseY - F.alarY;
  const m = n.morph;
  const sizeK = bipolar(m.nostril.size, 0.5, 1.75);
  // Une aile rétractée découvre la narine (plus haute) ; une aile qui descend la couvre.
  const archK = 1 + 0.22 * m.alae.arch;
  const lift = Math.max(0, m.alae.arch) * 0.3 * band;
  const splay = m.nostril.splay > 0 ? 22 * m.nostril.splay : 38 * m.nostril.splay;
  // Contenance dans l'aile : vérifiée seulement quand un axe de forme déforme l'aile ou la narine (la loi historique la garantit sinon).
  const shaped = m.nostril.size !== 0 || m.nostril.splay !== 0 || m.alae.arch !== 0 || m.alae.size !== 0 || m.alae.asymmetry !== 0 || m.alae.spread !== 0 || hasSides(n);
  // Visibilité : imposée, ou dérivée de la rotation de la pointe (-1 → 0,1 ; 0 → 0,55 ; +1 → 1).
  const vis = o.visibility ?? clamp01(0.55 + 0.45 * n.tip.rotation);
  const scale = 0.35 + 0.65 * vis;
  const make = (side: -1 | 1): NostrilGeo => {
    // Asymétrie : la narine du côté positif grandit, l'autre rétrécit (±25 %) et s'incline de ±6°.
    const k = (1 + 0.25 * o.asymmetry * side) * (1 + 0.22 * m.alae.asymmetry * side);
    const s = sideOf(n, side), own = 1 + SIDE_GAIN.nostrilSize * s.nostrilSize, shape = clamp01(o.shape + SIDE_GAIN.nostrilShape * s.nostrilShape);
    const turn = SIDE_GAIN.nostrilTilt * s.nostrilTilt;
    const grow = Math.max(1, sizeK * own);
    const a = Math.min(F.nw * (0.07 + 0.07 * n.nostril) * scale * k * sizeK * own * archK, (0.42 * band + 0.002 * F.H) * grow);
    // Demi-axe court borné à 0,1 × la largeur des ailes : une grande narine reste dans son aile.
    const b = Math.min(a * (1 - 0.62 * shape), 0.1 * F.nw * grow);
    const tilt = splay === 0 && turn === 0 ? clamp(o.tiltDeg + 6 * o.asymmetry * side, 0, 55) : clamp(o.tiltDeg + 6 * o.asymmetry * side + splay + turn, -35, 55);
    const t = (tilt * Math.PI) / 180;
    // Emprise d'une ellipse de demi-axes (a, b) tournée de `tilt` : demi-largeur et demi-hauteur du rectangle qui la contient.
    const extX = (aa: number, bb: number): number => Math.hypot(aa * Math.sin(t), bb * Math.cos(t));
    const extY = (aa: number, bb: number): number => Math.hypot(aa * Math.cos(t), bb * Math.sin(t));
    // Couloir disponible dans l'aile : de la columelle (+ marge) à 78 % de la crête alaire. Une narine trop grande est RÉDUITE pour y tenir :
    // elle ne sort jamais de son aile, quelles que soient la taille, l'inclinaison et l'écartement des ailes. Elle est ensuite posée à NOSTRIL_PLACEMENT de la marge restante.
    const lo = F.colHalf + 0.03 * F.nw;
    const hi = F.alarX * 0.78 * (1 + 0.22 * m.alae.asymmetry * side) * flareK(s.flare);
    const fit = Math.min(1, (hi - lo) / Math.max(1e-6, 2 * extX(a, b)));
    const a2 = a * fit;
    const b2 = b * fit;
    // Marge libre une fois la narine posée contre la columelle ; la narine s'en éloigne de NOSTRIL_PLACEMENT (toujours dans le couloir : jamais au-delà de `hi`).
    const slack = Math.max(0, hi - lo - 2 * extX(a2, b2));
    let c: Vec = { x: side * (lo + extX(a2, b2) + NOSTRIL_PLACEMENT * slack), y: F.baseY - 0.001 * F.H - extY(a2, b2) - lift - SIDE_GAIN.lift * s.lift * F.H };   // la narine suit l'insertion de son aile
    // Un centre de narine ne passe jamais au-dessus du centre du lobule (règle `nostrils-below-tip`) : une aile rétractée ou une grande narine la relèverait sinon.
    if (shaped) c = { x: c.x, y: Math.max(c.y, F.tipY + 0.001 * F.H) };
    let a3 = a2, b3 = b2, poly = dropPoly(c, a3, b3, tilt, side);
    const ala = side === 1 ? alae?.right : alae?.left;
    if (shaped && ala) {
      // Réduction par pas vers le centre de l'aile jusqu'à 97 % de sommets contenus (au plus 10 pas : la narine garde au moins 40 % de sa taille).
      const g: Vec = ala.poly.reduce((s, q) => ({ x: s.x + q.x / ala.poly.length, y: s.y + q.y / ala.poly.length }), { x: 0, y: 0 });
      for (let i = 0; i < 10 && poly.filter((q) => inPoly(ala.poly, q.x, q.y)).length / poly.length < 0.97; i++) {
        a3 *= 0.915; b3 *= 0.915;
        c = { x: c.x + (g.x - c.x) * 0.16, y: c.y + (g.y - c.y) * 0.16 };
        poly = dropPoly(c, a3, b3, tilt, side);
      }
    }
    return { side, c, a: a3, b: b3, tiltDeg: tilt, shape, poly };
  };
  return { left: make(-1), right: make(1) };
}
