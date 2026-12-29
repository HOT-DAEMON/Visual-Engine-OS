import type { LightModel } from '../../relief/model';
import type { HeadTurnSpec, V3, View } from '../types';
import { noseVolume } from './mesh';
import { lightInHead } from './light';
import { lobuleInside } from './sulcus';
import { monotoneCurve, smoothClosed, type Pt } from './curves';

/**
 * OMBRE DESSINÉE du nez (`docs/NOSE-CEL-SHADOW.md`), styles à aplats : le ton n'est pas calculé pixel par pixel (ombre propre, cœur, rebond, plis : des petites
 * taches et des aiguilles qui salissent) mais posé comme le ferait un animateur, en DEUX formes nettes à un seul ton :
 *  · le PLAN LATÉRAL opposé à la lumière : un coin effilé qui naît sur le dos, s'élargit vers l'aile et CONTOURNE le lobule ;
 *  · le PLAN DE BASE : sous une courbe continue qui passe sous la pointe et sous les ailes.
 * Les points de passage viennent de l'anatomie ; `curves.ts` les relie en courbes (coin du plan latéral gardé pointu).
 * Les deux sont définies en 3D : elles suivent les rotations et changent de côté avec la lumière. Tout le nez franc est dessiné ; seule la couture avec le visage
 * garde le ton calculé de la peau voisine (sinon un nez clair se découpait sur une joue à l'ombre).
 */
export interface NoseCel {
  /** Contour du plan latéral dans le plan frontal (écart à l'arête, hauteur) : points de passage, courbe tracée et angles voulus (`vol.nose.cel-smooth`). */ readonly outline: { readonly control: readonly Pt[]; readonly curve: readonly Pt[]; readonly corners: readonly Pt[] };
  /** Le point est-il dessiné par ce module ? Tout le nez franc (au-dessus de la couture). */ covers(p: V3): boolean;
  /** Part éclairée 0 … 1 (bord net, anticrénelé) du nez au point `p`. */ lit(p: V3): number;
  /** Ombre portée 0 … 1 du nez sur le visage : un croissant net sous la base, décalé à l'opposé de la lumière, profond selon `volume.shadow`. */ cast(p: V3): number;
}
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Demi-largeur (U) du bord : assez pour l'anticrénelage, pas un dégradé. */
const EDGE = 0.0009;
/** Part de la demi-hauteur d'aile dont la limite suit `alarRim`. */
const ARC_FOLLOW = 0.45;
/** Hauteur de la limite de base sur l'aile (en demi-hauteurs sous son centre), côté lumière et côté ombre. */
const LIT_WING = 0.68, SHADE_WING = 0.44, LIT_TAIL = 0.3;   // côté lumière le plan de base s'effile en pointe au bord de l'aile
/** Part du relief de profil (U) reportée sur le bord du plan latéral ; bord le plus proche de l'arête (U) ; points d'échantillonnage. */
export const HUMP_READ = 0.34;
/** Points de passage du bord interne (parts du trajet haut → bas) et demi-fenêtre de moyenne du relief : trois points = deux courbes, pas une ligne qui tremble. */
const HUMP_FLOOR = -0.004, HUMP_AT = [0.3, 0.58, 0.84] as const, HUMP_WINDOW = 0.14;
/** Vu d'en dessous, la queue du coin se réduit à une aiguille : sa naissance descend entre ces tangages (degrés), de cette part du segment racine → pointe. */
const LOW_FROM = 8, LOW_TO = 32, LOW_DROP = 0.24;
/** Écart minimal (U) entre le flanc du lobule et le point d'aile de la limite de base. */
const WING_CLEAR = 0.006;
/** Saillie (U) au-dessus de la peau à partir de laquelle le nez est « franc » (dessiné) ; en dessous, il garde le ton de la joue. */
export const CEL_SEAM = 0.006;
/** Naissance du plan latéral, en part du segment racine → pointe. Choix de style. */
export const SIDE_START = 0.5;

export function noseCel(spec: HeadTurnSpec, view: View, L: LightModel): NoseCel | null {
  if (!spec.nose.regions?.volume || L.style === 'soft' || spec.nose.regions.volume.v.material.shading === 'computed') return null;
  const F = noseVolume(spec).field, A = F.anchors, T = A.tip, [a, b] = [A.wings[0]!, A.wings[1]!];
  const l = lightInHead(view, L.dir), side = l.x >= 0 ? 1 : -1;
  const arc = ARC_FOLLOW * spec.nose.regions.volume.v.alarRim;   // le rebord arqué (+) fait remonter la limite sous l'aile : l'aplat montre l'arc
  // points de passage de la limite de BASE, de gauche à droite : dehors des ailes (haut), creux de l'aile, raccord, SOUS la pointe (le plus bas), puis en miroir
  // l'aile côté LUMIÈRE garde un croissant éclairé plus bas que l'aile à l'ombre : sans cet écart le dessous se lisait comme un bloc
  const low = (s: number): number => (s === side ? LIT_WING : SHADE_WING) - arc, outer = (s: number): number => (s === side ? LIT_WING + LIT_TAIL : SHADE_WING - 0.34);
  // les points d'aile restent HORS du lobule : sur une pointe plus large que l'entraxe des ailes, l'ordre s'inversait et la limite tombait d'une marche verticale
  const aX = Math.min(a.c.x, T.x - A.tipHalf - WING_CLEAR), bX = Math.max(b.c.x, T.x + A.tipHalf + WING_CLEAR);
  const pts: [number, number][] = [
    [aX - a.ex, a.c.y + outer(-1) * a.ey], [aX, a.c.y + low(-1) * a.ey], [T.x - A.tipHalf, T.y + 0.46 * A.tipRy], [T.x, T.y + 0.7 * A.tipRy],
    [T.x + A.tipHalf, T.y + 0.46 * A.tipRy], [bX, b.c.y + low(1) * b.ey], [bX + b.ex, b.c.y + outer(1) * b.ey],
  ];
  const base = monotoneCurve(pts);
  const edge = (x: number): number => base(x) + 0.12 * l.x * (x - T.x);   // inclinaison : l'ombre monte du côté opposé à la lumière
  // PLAN LATÉRAL : contour fermé dans le plan frontal (écart à l'arête vers le côté OMBRÉ, hauteur). Il naît en pointe sur le dos, descend le long de l'arête,
  // contourne le lobule, rejoint le plan de base et remonte par le haut de l'aile.
  const rootY = spec.nose.rootY, shade = -side, w = shade > 0 ? b : a;
  // l'aile du contour reste HORS du lobule : sur une grosse pointe (charnu) le contour se croisait et l'ombre se cassait en tache détachée
  const wingOut = Math.max(Math.abs(w.c.x - T.x) + w.ex, 1.16 * A.tipHalf + WING_CLEAR);
  const top = rootY + (SIDE_START + LOW_DROP * smooth(LOW_FROM, LOW_TO, view.pitch)) * (T.y - rootY), half = (y: number): number => A.ridgeHalf(y) * 0.62;
  const mid = T.y - 1.7 * A.tipRy;
  // LECTURE DU PROFIL DE FACE : le bord interne du plan latéral suit le relief de l'arête (écart à la corde racine → supra-pointe). Une bosse le fait saillir vers
  // le milieu, une ensellure le fait fuir : sans cela aquilin, busqué, ensellé et droit donnaient la même ombre de face.
  const z0 = A.ridgeZ(rootY), z1 = A.ridgeZ(mid), relief = (y: number): number => A.ridgeZ(y) - (z0 + (z1 - z0) * (y - rootY) / (mid - rootY));
  const inner: [number, number][] = HUMP_AT.map((t) => {
    const y = top + (mid - top) * t, mean = [-2, -1, 0, 1, 2].reduce((sum, i) => sum + relief(y + (i / 2) * HUMP_WINDOW * (mid - top)), 0) / 5;
    return [Math.max(HUMP_FLOOR * t, half(y) - HUMP_READ * mean * smooth(0, 0.6, t)), y];   // fondu au sommet : le coin naît en pointe
  });
  // flanc externe du coin : il se RESSERRE en montant ; sur un nez large le point haut dépassait le point bas et posait une encoche en S
  const sideHigh = Math.max(half(mid) + 0.012, 1.16 * A.tipHalf + 1.5 * WING_CLEAR);
  const ring: [number, number][] = [
    [half(top) + 0.001, top], ...inner, [half(mid), mid], [Math.max(half(mid), 0.5 * A.tipHalf), T.y - 0.95 * A.tipRy], [1.06 * A.tipHalf, T.y - 0.12 * A.tipRy], [0.96 * A.tipHalf, T.y + 0.5 * A.tipRy],
    [0.9 * A.tipHalf, spec.nose.baseY + 0.05], [wingOut + 0.08, spec.nose.baseY + 0.05], [wingOut + 0.08, w.c.y - 0.7 * w.ey], [wingOut, w.c.y - 0.66 * w.ey], [Math.max(0.68 * wingOut, 1.16 * A.tipHalf + 0.5 * WING_CLEAR, sideHigh + 0.004), Math.min(w.c.y - 1.08 * w.ey, T.y - 0.45 * A.tipRy)],
    [sideHigh, mid - 0.2 * A.tipRy], [half(top) + 0.0075 - Math.min(0, HUMP_READ * relief(top + 0.45 * (mid - top))), top + 0.45 * (mid - top)],
  ];
  // angles voulus : la naissance du coin (0) et les trois points de fermeture hors du nez
  const cornerAt = new Set([0, inner.length + 5, inner.length + 6, inner.length + 7]), curve = smoothClosed(ring, cornerAt);
  const flank = (p: V3): number => {
    if (p.y < top - 0.004) return 0;
    const u = (p.x - A.ridgeX(Math.min(p.y, T.y))) * shade;
    if (u <= 0) return 0;
    return smooth(-EDGE, EDGE, lobuleInside(curve, u, p.y));
  };
  // croissant porté sur la lèvre : largeur des ailes, profondeur de `volume.shadow`, pointe de la courbe du côté opposé à la lumière
  const depth = 0.03 * spec.nose.regions.volume.v.shadow, baseY = spec.nose.baseY, reach = 0.5 * (b.c.x + b.ex - (a.c.x - a.ex)) * 0.92, at = T.x - side * 0.22 * reach;
  return {
    outline: { control: ring, curve, corners: [...cornerAt].map((i) => ring[i]!) },
    cast: (p) => {
      const u = (p.x - at) / reach, v = p.y - baseY;
      if (depth <= 0 || Math.abs(u) >= 1 || v < -0.012 * (1 - u * u) || v > depth) return 0;   // pointes effilées aux deux bouts
      return 1 - smooth(-EDGE, EDGE, v - depth * (1 - u * u) * (1 - 0.3 * u * side));
    },
    // sous la limite de base, la couture est dessinée aussi : sinon un liseré clair séparait le plan de base de son croissant porté
    covers: (p) => p.z - F.face(p.x, p.y) > CEL_SEAM || p.y > edge(p.x),
    lit: (p) => 1 - Math.max(smooth(-EDGE, EDGE, p.y + A.gutter(p.x, p.z) - edge(p.x)), flank(p)),   // les couloirs narinaires restent DANS le plan de base
  };
}
