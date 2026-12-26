import type { Skull } from '../../face/pose/skull';
import type { Accessory, PieceGradient, RibbonProfile } from '../ribbon';
import type { BackingBand, HairRepresentation, RefMap } from './types';

/**
 * DESSIN DE FACE SOUS LACET (passe 52, docs/HAIR-PASS52-POSE.md). La coiffure n'est ni recalculée ni reconstruite en volumes : chaque point du dessin 2D existant (contours des pièces, découpages, axes des
 * dégradés, fond sous le visage) est reprojeté par la MÊME projection que les cheveux procéduraux et la silhouette du crâne (`Skull.projectX`, `face/pose/hair-pose.ts`). Les ordonnées ne changent pas.
 *  - ce qui est DEVANT la tête suit la surface avant de la section (lacet `+yaw`) : la raie et la frange tournent avec le front ;
 *  - DERRIÈRE, le CONTOUR de la masse (`jawBacking`, sa bande d'encre, la découpe) reste en place et seul son modelé suit la surface arrière, qui part à l'opposé (`−yaw`) : la parallaxe se lit sans que le
 *    fond se retire de derrière le visage (rentrer le contour ouvrait un jour clair à la tempe, entre la joue et la mèche) ;
 *  - hors de la section du crâne (cheveux qui dépassent) l'épaisseur est conservée : la silhouette ne bouge presque pas, aucun jour ni repli (la projection est croissante sur chaque rangée).
 *  - le décalage est modulé en HAUTEUR (`hairSway`) : nul au sommet (pôle d'une rotation verticale : sans cela le dôme se crante là où finit la section du crâne), plein du front à la mâchoire, puis éteint dans
 *    les longueurs, qui pendent librement et que la tête n'entraîne plus (sans cela les pointes se cassent en bords verticaux).
 * À lacet nul la représentation est rendue telle quelle (même objet).
 */
const MAX_EDGE_FRACTION = 0.006;
/** Demi-fenêtre de la moyenne : en largeur (fraction de la demi-largeur du crâne) et en hauteur (fraction de la tête). */
const SOFT_X = 0.45, SOFT_Y = 0.1;
const SOFT_COLUMNS = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1] as const, SOFT_ROWS = [-1, -0.5, 0, 0.5, 1] as const;
type UV = readonly [number, number];
type Ring = readonly UV[];

const r5 = (x: number): number => Math.round(x * 1e5) / 1e5;

const smooth = (x: number): number => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** Part (0-1) de la rotation suivie à l'ordonnée y (repère de la face). Combinaison convexe avec l'identité : chaque rangée reste croissante, donc sans repli. */
export function hairSway(skull: Skull, y: number): number {
  const H = skull.chinY - skull.topY;
  return smooth((y - skull.topY + 0.05 * H) / (0.27 * H)) * (1 - smooth((y - skull.jawY) / (0.3 * H)));
}

/**
 * Décalage horizontal des cheveux en (x, y) : la MÊME projection (`Skull.rowMap`), moyennée sur un voisinage. La section du crâne est définie par morceaux (surface dedans, épaisseur conservée dehors, demi-largeur
 * qui varie vite au sommet) : appliquée telle quelle à un DESSIN, elle brisait la raie en zigzag et pliait le bord de la frange en segments. La moyenne l'adoucit sans créer de repli (une moyenne de pentes
 * positives reste positive) : la courbe tracée reste une courbe.
 */
export function hairShift(skull: Skull, x: number, y: number, yawDeg: number): number {
  const wx = SOFT_X * skull.rx, wy = SOFT_Y * (skull.chinY - skull.topY);
  let sum = 0, total = 0;
  for (const j of SOFT_ROWS) {
    const row = skull.rowMap(y + j * wy, yawDeg);
    for (const i of SOFT_COLUMNS) {
      const at = x - skull.cx + i * wx, w = (1.25 - Math.abs(i)) * (1.25 - Math.abs(j));
      sum += w * (row.x(at) - at); total += w;
    }
  }
  return sum / total;
}

/** Point (u, v) du profil → point (u', v) après lacet, par le repère de la face (`map`) puis la section du crâne. */
export function profilePoint(P: RibbonProfile, map: RefMap, skull: Skull, yawDeg: number): (p: UV) => UV {
  const { ox, unit, oy } = P.frame;
  return ([u, v]) => {
    const x = map.k * (ox + u * unit) + map.tx, y = map.k * (oy + v * unit) + map.ty;
    const x2 = x + hairSway(skull, y) * hairShift(skull, x, y, yawDeg);
    return [r5(((x2 - map.tx) / map.k - ox) / unit), v];
  };
}

/** Anneau fermé : arêtes rééchantillonnées (la projection n'est pas affine) puis projetées. Les sommets d'origine sont conservés (les coins vifs restent des coins). */
function poseRing(ring: Ring, f: (p: UV) => UV, maxLen: number): UV[] {
  const out: UV[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i] as UV, b = ring[(i + 1) % ring.length] as UV, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / maxLen));
    for (let j = 0; j < n; j++) out.push(f([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]));
  }
  return out;
}

const poseGrad = (g: PieceGradient, f: (p: UV) => UV): PieceGradient => ({ ...g, a: f(g.a), b: f(g.b) });

/** Représentation reprojetée pour un lacet : profil fidèle et fond sous le visage. Les profils à bandes iso-tons (chemins précompilés) ne sont pas gérés : ils restent tels quels. */
export function poseRepresentation(rep: HairRepresentation, map: RefMap, skull: Skull, yawDeg: number, W: number): HairRepresentation {
  const P = rep.faithful;
  if (!P || P.bands || yawDeg === 0) return rep;
  const maxLen = (MAX_EDGE_FRACTION * W) / (map.k * P.frame.unit);
  const front = profilePoint(P, map, skull, yawDeg), behind = profilePoint(P, map, skull, -yawDeg);
  const piece = (a: Accessory): Accessory => ({ ...a, ring: poseRing(a.ring, front, maxLen), ...(a.clip ? { clip: poseRing(a.clip, front, maxLen) } : {}), ...(a.grad ? { grad: poseGrad(a.grad, front) } : {}) });
  const back = (b: BackingBand): BackingBand => (b.ink ? b : { ...b, ring: poseRing(b.ring, behind, maxLen), ...(b.grad ? { grad: poseGrad(b.grad, behind) } : {}) });
  const faithful: RibbonProfile = {
    ...P,
    solids: P.solids.map((s) => ({ ...s, ring: poseRing(s.ring, front, maxLen) })),
    tones: P.tones.map((t) => ({ ...t, rings: t.rings.map((r) => poseRing(r, front, maxLen)) })),
    ribbons: P.ribbons.map((r) => ({ ...r, p: r.p.map(([u, v, w]) => [...front([u, v]), w] as const) })),
    ...(P.accessories ? { accessories: P.accessories.map(piece) } : {}),
  };
  return {
    ...rep, faithful,
    ...(rep.jawBackingBands ? { jawBackingBands: rep.jawBackingBands.map(back) } : {}),
  };
}
