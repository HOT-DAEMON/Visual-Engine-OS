import type { LightModel } from '../../relief/model';
import type { HeadTurnSpec, V3, View } from '../types';
import { noseVolume } from './mesh';
import { lightInHead } from './light';
import { lobuleInside } from './sulcus';
import { monotoneCurve, smoothClosed, type Pt } from './curves';
import { DIP_MAX, DRAWN_FROM, dorsumRead } from './dorsum-read';
import { PINCH_DRAWN } from './crease-stroke';
import { castLobe, tipRead, underTipEdge } from './tip-read';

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
/** Profondeur minimale (U) de l'ombre sur la jupe du nez quand l'ombre portée est coupée : sans elle un liseré clair borde le plan de base. */
const SKIRT = 0.006;
/** Épaisseur (U) sous laquelle l'ombre portée n'est plus dessinée. */
const THIN = 0.0018;
/** Hauteur de la limite de base sur l'aile (en demi-hauteurs sous son centre), côté lumière et côté ombre. */
const LIT_WING = 0.68, SHADE_WING = 0.44, LIT_TAIL = 0.3;   // côté lumière le plan de base s'effile en pointe au bord de l'aile
/** Part du relief de profil (U) reportée sur le bord du plan latéral ; bord le plus proche de l'arête (U) ; points d'échantillonnage. */
export const HUMP_READ = 0.34;
/** Points de passage du bord interne (parts du trajet haut → bas) et demi-fenêtre de moyenne du relief : trois points = deux courbes, pas une ligne qui tremble. */
const HUMP_FLOOR = -0.004, HUMP_AT = [0.3, 0.58, 0.84] as const, HUMP_WINDOW = 0.14;
/**
 * Avec une BOSSE lue (`dorsum-read.ts`), le coin naît au-dessus d'elle (`ABOVE` en part du trajet racine → pointe, jamais plus haut que `TOP_MIN`, au-delà le nez
 * affleure le front et la pointe du coin se coupait), un point de passage est posé à son sommet, la moyenne est plus courte et elle peut franchir l'arête plus loin
 * (`FLOOR_BUMP`, U) : née à mi-nez, l'ombre commençait SOUS la bosse. Avec un CREUX, le coin naît sous lui (le creux prend la lumière) : ombre courte.
 */
const ABOVE = 0.25, TOP_MIN = 0.2, APEX_WINDOW = 0.08, APEX_GAP = 0.13, FLOOR_BUMP = 0.009;
/** Part de la hauteur du relief reportée sur le bord EXTERNE à son sommet : une bosse élargit l'ombre des deux côtés (os plus large), un creux la pince. */
const BITE = 0.75;
const DIP_BELOW = 0.14, DIP_AFTER_BUMP = 0.006;
const OUTER_READ = 0.17, OUTER_MARGIN = 0.0075, OUTER_GAP = 0.003;
/** Paroi propre au côté à l'ombre (`sides.wall`) : étalée (−) elle élargit le plan d'ombre, raide (+) elle le resserre. Côté éclairé : aucune marque, par convention. */
const WALL_READ = 0.8;
/** Arête continue (grec) : remontée de la naissance, en part du trajet racine → pointe. */
const STRAIGHT_RISE = 0.2;
/** Nez épaté : la naissance du plan latéral descend de cette part du trajet racine → pointe. */
const FLAT_DROP = 0.2;
/** Hauteurs de coin (U) entre lesquelles le bord interne passe de droit à galbé par le relief. */
const SHORT_WEDGE = 0.04, LONG_WEDGE = 0.08;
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
  // SOUS LA POINTE, le bord dit sa forme (`tip-read.ts`) : V, U, plat, goutte, accolade
  const read = tipRead(spec), under = underTipEdge(read, T, A.tipHalf, A.tipRy), room = Math.max(A.tipHalf, under.half) + WING_CLEAR;
  const aX = Math.min(a.c.x, T.x - room), bX = Math.max(b.c.x, T.x + room);
  const pts: Pt[] = [
    [aX - a.ex, a.c.y + outer(-1) * a.ey], [aX, a.c.y + low(-1) * a.ey], ...under.pts, [bX, b.c.y + low(1) * b.ey], [bX + b.ex, b.c.y + outer(1) * b.ey],
  ];
  const base = monotoneCurve(pts, new Set(under.sharp.map((i) => i + 2)));
  const edge = (x: number): number => base(x) + 0.12 * l.x * (x - T.x);   // inclinaison : l'ombre monte du côté opposé à la lumière
  // PLAN LATÉRAL : contour fermé dans le plan frontal (écart à l'arête vers le côté OMBRÉ, hauteur). Il naît en pointe sur le dos, descend le long de l'arête,
  // contourne le lobule, rejoint le plan de base et remonte par le haut de l'aile.
  const rootY = spec.nose.rootY, shade = -side, w = shade > 0 ? b : a;
  // l'aile du contour reste HORS du lobule : sur une grosse pointe (charnu) le contour se croisait et l'ombre se cassait en tache détachée
  const wingOut = Math.max(Math.abs(w.c.x - T.x) + w.ex, 1.16 * A.tipHalf + WING_CLEAR);
  const D = dorsumRead(spec), mid = T.y - 1.7 * A.tipRy;
  // une arête ÉPATÉE est basse : son flanc ne porte ombre que près de la pointe (née à mi-nez, l'ombre montait en aiguille)
  const plain = SIDE_START - STRAIGHT_RISE * D.straight + FLAT_DROP * read.flat, part = (D.y - rootY) / (T.y - rootY);
  const above = D.height > 0 ? Math.max(TOP_MIN, Math.min(plain, part - ABOVE)) : Math.min(DIP_MAX, Math.max(plain, part + DIP_BELOW));
  // un creux à demi pondéré laissait l'ombre naître AU-DESSUS de lui : la descente est complète dès que le relief doit être dit
  const blend = D.height > 0 ? D.weight : Math.min(1, D.weight / DRAWN_FROM);
  const top = rootY + (plain + (above - plain) * blend + LOW_DROP * smooth(LOW_FROM, LOW_TO, view.pitch)) * (T.y - rootY), half = (y: number): number => A.ridgeHalf(y) * 0.62;
  // LECTURE DU PROFIL DE FACE : le bord interne du plan latéral suit le relief de l'arête (écart à la corde racine → supra-pointe). Une bosse le fait saillir vers
  // le milieu, une ensellure le fait fuir : sans cela aquilin, busqué, ensellé et droit donnaient la même ombre de face.
  const z0 = A.ridgeZ(rootY), z1 = A.ridgeZ(mid), relief = (y: number): number => A.ridgeZ(y) - (z0 + (z1 - z0) * (y - rootY) / (mid - rootY));
  const apex = (D.y - top) / (mid - top), marked = D.weight > 0 && apex > 0.12 && apex < 0.9;
  const stops = marked ? [...HUMP_AT.filter((t) => Math.abs(t - apex) > APEX_GAP), apex].sort((u, v) => u - v) : [...HUMP_AT];
  const span = HUMP_WINDOW + (APEX_WINDOW - HUMP_WINDOW) * D.weight, floor = HUMP_FLOOR - (D.height > 0 ? FLOOR_BUMP * D.weight : 0);
  const inner: [number, number][] = stops.map((t) => {
    const y = top + (mid - top) * t, mean = [-2, -1, 0, 1, 2].reduce((sum, i) => sum + relief(y + (i / 2) * span * (mid - top)), 0) / 5;
    // bosse dominante : le creux qui la suit ne replie presque pas le bord (lu en entier, le trait ondulait comme un nez cassé)
    const read = D.height > 0 ? Math.max(mean, -DIP_AFTER_BUMP * D.weight - (1 - D.weight)) : mean;
    return [Math.max(floor * t, half(y) - HUMP_READ * read * smooth(0, 0.6 - 0.35 * D.weight, t)), y];   // fondu au sommet : le coin naît en pointe
  });
  // COIN COURT (creux bas : la naissance touche presque le plan de base) : sur quelques millièmes de hauteur, le relief reporté sur le bord interne le faisait
  // serpenter (petite flamme en S). Le bord redevient droit à mesure que le coin raccourcit.
  const bent = smooth(SHORT_WEDGE, LONG_WEDGE, mid - top);
  for (const point of inner) {
    const straight = half(top) + 0.001 + (half(mid) - half(top) - 0.001) * (point[1] - top) / (mid - top);
    point[0] = straight + (point[0] - straight) * bent;
  }
  // flanc externe du coin : il se RESSERRE en montant ; sur un nez large le point haut dépassait le point bas et posait une encoche en S
  const data = spec.nose.regions!.volume!, wallK = 1 - WALL_READ * (data.slopes[shade > 0 ? 1 : 0] - data.slope);
  const sideHigh = Math.max(half(mid) + 0.012 * wallK, 1.16 * A.tipHalf + 1.5 * WING_CLEAR * wallK);
  // flanc externe, de bas en haut : le point d'origine, plus le sommet du relief lu quand il est distinct
  const low45 = top + 0.45 * (mid - top), outerAt = (y: number): number => half(y) + OUTER_MARGIN * wallK - Math.min(0, HUMP_READ * relief(y));
  const upper: [number, number][] = [[half(top) + OUTER_MARGIN * wallK - Math.min(0, HUMP_READ * relief(low45)), low45]];
  // jamais collé au point bas du flanc (`mid − 0,2 ry`) : à quelques millièmes de hauteur, l'écart de largeur dessinait un coude
  if (marked && mid - 0.2 * A.tipRy - D.y >= APEX_GAP * (mid - top)) {
    // jamais en deçà du bord interne : les deux bords croisés laissaient une miette détachée au-dessus d'une ensellure
    const edgeIn = Math.max(floor, half(D.y) - HUMP_READ * relief(D.y)), bulge: [number, number] = [Math.max(edgeIn + OUTER_GAP, outerAt(D.y) + OUTER_READ * D.height * D.weight), D.y];
    if (Math.abs(D.y - low45) < APEX_GAP * (mid - top)) upper[0] = bulge; else upper.push(bulge);
    upper.sort((u, v) => v[1] - u[1]);
  }
  // ATTACHE PINCÉE (`domes.pinch`) : l'ombre mord la boule entre le dôme et le crus latéral, la boule ressort en dessous.
  const bite: [number, number][] = data.pinch > PINCH_DRAWN ? [[A.tipHalf * (0.95 - BITE * data.pinch), T.y - (0.5 + 0.25 * data.domeHeight) * A.tipRy]] : [];
  // LES DEUX BORDS NE SE CROISENT JAMAIS : là où le bord interne (qui suit un creux) rattrape le flanc externe, il s'arrête à `OUTER_GAP` de lui. Aucun point
  // n'est ajouté : en insérer sur le flanc externe y dessinait un coude.
  const flankEdge: readonly [number, number][] = [[sideHigh, mid - 0.2 * A.tipRy], ...upper, [half(top) + 0.001, top]];
  for (const point of inner) for (let i = 1; i < flankEdge.length; i++) {
    const [u0, y0] = flankEdge[i - 1]!, [u1, y1] = flankEdge[i]!, y = point[1];
    if (y0 === y1 || (y - y0) * (y - y1) > 0) continue;
    point[0] = Math.min(point[0], u0 + ((u1 - u0) * (y - y0)) / (y1 - y0) - OUTER_GAP);
    break;
  }
  // LA POINTE DU COIN prolonge son bord interne. Posée au ras de l'arête alors que ce bord part vers l'extérieur (creux du retroussé), elle faisait un crochet :
  // une petite queue en S au sommet de l'ombre.
  const apexU = Math.max(half(top) + 0.001, Math.min(inner[0]![0] + Math.max(0, inner[0]![0] - inner[1]![0]), upper[upper.length - 1]![0] - OUTER_GAP));
  const ring: [number, number][] = [
    [apexU, top], ...inner, [half(mid), mid], [Math.max(half(mid), 0.5 * A.tipHalf), T.y - 0.95 * A.tipRy], ...bite, [1.06 * A.tipHalf, T.y - 0.12 * A.tipRy], [0.96 * A.tipHalf, T.y + 0.5 * A.tipRy],
    [0.9 * A.tipHalf, spec.nose.baseY + 0.05], [wingOut + 0.08, spec.nose.baseY + 0.05], [wingOut + 0.08, w.c.y - 0.7 * w.ey], [wingOut, w.c.y - 0.66 * w.ey], [Math.max(0.68 * wingOut, 1.16 * A.tipHalf + 0.5 * WING_CLEAR, sideHigh + 0.004), Math.min(w.c.y - 1.08 * w.ey, T.y - 0.45 * A.tipRy)],
    [sideHigh, mid - 0.2 * A.tipRy], ...upper,
  ];
  // angles voulus : la naissance du coin (0) et les trois points de fermeture hors du nez
  const cornerAt = new Set([0, inner.length + 5, inner.length + 6, inner.length + 7].map((i) => (i ? i + bite.length : 0)).concat(bite.length ? [inner.length + 3] : [])),   // l'encoche est un angle voulu   // indices AVANT le flanc externe : inchangés par `upper`
   curve = smoothClosed(ring, cornerAt);
  const flank = (p: V3): number => {
    if (p.y < top - 0.004) return 0;
    const u = (p.x - A.ridgeX(Math.min(p.y, T.y))) * shade;
    if (u <= Math.min(0, floor)) return 0;   // une bosse fait mordre l'ombre au-delà de l'arête, côté éclairé (`floor` < 0)
    return smooth(-EDGE, EDGE, lobuleInside(curve, u, p.y));
  };
  // croissant porté sur la lèvre : largeur des ailes, profondeur de `volume.shadow`, pointe de la courbe du côté opposé à la lumière
  const depth = 0.03 * spec.nose.regions.volume.v.shadow, baseY = spec.nose.baseY, reach = 0.5 * (b.c.x + b.ex - (a.c.x - a.ex)) * 0.92, at = T.x - side * 0.22 * reach;
  // BORD BAS de l'ombre sous le nez (croissant + lobe sous la pointe, `castLobe`) : le MÊME sur la joue et sur la jupe du nez, qui déborde sous la base.
  const below = (x: number, v: number, deep: number): number => {
    const u = (x - at) / reach, inside = Math.abs(u) < 1, lobe = castLobe(read, x - T.x, A.tipHalf, deep);
    if (!inside && lobe <= 0) return 0;
    // bouts en puissance 4 : un croissant en (1 − u²) finissait en un long fil d'un pixel, déchiqueté (« queue » sale du côté éclairé)
    const crescent = inside ? deep * (1 - u ** 4) * (1 - u * u) ** 0.25 * (1 - 0.18 * u * side) * (1 - 0.35 * read.upturn) : 0;
    // sous l'épaisseur minimale, le bout effilé ne laissait que des pixels isolés
    return crescent + lobe < THIN ? 0 : 1 - smooth(-EDGE, EDGE, v - crescent - lobe);
  };
  return {
    outline: { control: ring, curve, corners: [...cornerAt].map((i) => ring[i]!) },
    cast: (p) => {
      const u = (p.x - at) / reach, v = p.y - baseY;
      return depth <= 0 || v < -0.012 * Math.max(0, 1 - u * u) ? 0 : below(p.x, v, depth);
    },
    // sous la limite de base, la couture est dessinée aussi : sinon un liseré clair séparait le plan de base de son croissant porté
    covers: (p) => p.z - F.face(p.x, p.y) > CEL_SEAM || p.y > edge(p.x),
    // les couloirs narinaires restent DANS le plan de base ; sous la base, la jupe ne s'assombrit que dans la forme de l'ombre portée
    lit: (p) => 1 - Math.max(Math.min(smooth(-EDGE, EDGE, p.y + A.gutter(p.x, p.z) - edge(p.x)), p.y > baseY ? below(p.x, p.y - baseY, Math.max(depth, SKIRT)) : 1), flank(p)),
  };
}
