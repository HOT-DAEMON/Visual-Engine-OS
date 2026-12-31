import { v3 } from '../math';
import { sectionAt, surfaceZ } from '../sections';
import type { HeadTurnSpec, V3 } from '../types';
import { LOBULE_DEPTH } from '../nose-mesh3d';
import type { NoseRegions3d } from '../nose-regions3d';
import type { NoseVolumeData } from './data';
import { clamp, sdCapsule, sdEllipsoid, smax, smin } from './prims';
import { fitNostrils, type Nostril3d } from './cavity';
import { alarFoot, BASE_SPREAD, FOLD_DEPTH, FOLD_W, grooveField, NASO_DEPTH, NASO_W } from './relations';
import { alarCrown, sidewallFoot, sulcusField, wingBody, wingCrestAt, type SulcusWing } from './sulcus';
import { alarLobuleField, columellaField, COLUMELLA_DROP, crusAnchors, cruraOffset, cruraRadius, domeSkewOf, sdCrus, septalDorsumField, supratipField } from './anatomy';

/**
 * CHAMP DE DISTANCE DU NEZ (`docs/NOSE-VOLUME.md`). Couches anatomiques, de l'intérieur vers la peau :
 *  1 · pyramide ostéo-cartilagineuse (os propres, cartilages latéraux supérieurs, septum dorsal) : section TRIANGULAIRE à flancs inclinés, profil = celui du crâne ;
 *  2 · cartilages alaires : lobule, dômes, crus latéraux ; 3 · lobules alaires fibro-graisseux et rebord narinaire ;
 *  4 · plan de la base incliné ; 5 · columelle (crus médiaux, pieds) ; 6 · cavités narinaires creusées ; 7 · raccord à la joue.
 * La peau n'est pas une pièce : son épaisseur règle les congés (peau fine = cartilages lisibles).
 */
export interface NoseField {
  /** Distance signée à la peau du nez (cavités comprises). */
  readonly sdf: (x: number, y: number, z: number) => number;
  /** Distance au volume SANS les cavités (sert à distinguer la paroi interne) et aux cavités seules. */
  readonly cavity: (x: number, y: number, z: number) => { d: number; t: number; deep: number; side: -1 | 1 };
  /** Volume plein, avant creusement. */
  readonly body: (x: number, y: number, z: number) => number;
  readonly face: (x: number, y: number) => number;
  readonly nostrils: readonly [Nostril3d, Nostril3d];
  readonly box: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
  /** Hauteur du plan de base à la profondeur z. */
  readonly floor: (z: number) => number;
  readonly anchors: { tip: V3; wings: readonly { side: -1 | 1; c: V3; ex: number; ey: number; ez: number }[]; /** Cadre de profil du pli alaire (géométrie ET trait dessiné le suivent). */ folds: readonly SulcusWing[]; tipHalf: number; tipRy: number; tipExp: number; cleft: number; /** Cuvette sous la pointe : profondeur z de son bord avant, longueur de profil et profondeur commandée (U). */ bowl: { z: number; length: number; depth: number }; columella: readonly [V3, V3, V3]; /** Demi-écart (U) des deux crus médiaux (0 = une seule tige). */ cruraGap: number; ridgeX: (y: number) => number; ridgeHalf: (y: number) => number; /** Profil de l'arête (z) à la hauteur y. */ ridgeZ: (y: number) => number; /** Relevé (U) du plancher dans les couloirs narinaires. */ gutter: (x: number, z: number) => number; /** Demi-largeur réelle de la columelle (U). */ columellaHalf: number };
}

/** Débord admis (U) d'un dôme au-delà de la pronasale, du lobule au-delà du profil au-dessus de la pointe, et d'une aile hors du contour de la joue à 30°. Sous les tolérances de `verify.ts`. */
const DOME_SHIFT = 0.3, PINCH_WIDE = 0.45;
const DOME_PROUD = 0.0065, SUPRA_PROUD = 0.005, CONTOUR_SLACK = 0.0192;
/** Demi-écart maximal (U) entre le bord interne d'une narine et le plan médian (cloison crédible, `vol.nose.septum` ≤ 0,08). */
const SEPTUM_HALF = 0.037;
/** Remontée du rebord rétracté (`volume.alarRim` = ±1), en multiples de l'arc de base (avant plafond, voir `RIM_LIFT_MAX`). */
const RIM_GAIN = 2.3;
/**
 * Plafond de la remontée du rebord (arc + rétraction), en multiples de la demi-hauteur de l'aile : le plan de base ne monte pas au-delà du centre de l'aile (0,64 depuis le corps d'aile fermé par le sillon ; 0,68 avec le crus latéral ; 0,8 avant).
 * Il ne borne que la part de RÉTRACTION : à `alarRim` = 0 (arc, asymétrie) le nez est identique à avant.
 * Sans lui, ±1 relevait le plan de 1,2 à 1,9 fois cette hauteur (`docs/NOSE-VOLUME-RIM-DIAG.md` §7) : il ne restait de l'aile qu'une paroi mince, que le style cel durcissait en couronne de pointes.
 */
const RIM_LIFT_MAX = 0.64;

/**
 * CASSURE SOUS LA POINTE (`volume.infratip`, `docs/NOSE-VOLUME-BREAK.md`) : le dessous du nez était une pente droite du lobule à la base (aucune inflexion : mesuré sur 5 familles).
 * Une CUVETTE creusée sous la columelle, juste derrière le lobule, la rompt : le lobule pend (bord avant net), puis le dessous de la columelle remonte et reprend sa pente en s'amincissant vers l'arrière
 * (un creux elliptique se refermait par une marche verticale : une dent, pas un angle columelle-lobule). `BREAK_DEPTH` = profondeur à `infratip` = 1 (U) ; `BREAK_LENGTH` = longueur de profil (U) ;
 * `BREAK_FRONT` = position du bord avant derrière le centre du lobule (en profondeurs de lobule) ; `BREAK_PEAK` = part de la longueur où la cuvette est la plus profonde ; largeur = celle de la columelle.
 */
export const SILL_R = 0.003;
/** Recul (U) du centre du seuil hors du bord de l'ouverture : la cavité est creusée avec un congé (`rim`) qui rongeait la moitié du tube posé sur l'arête (mesuré : à `sill` = 0,5 il ne restait rien à l'extrémité arrière). */
export const sillOffset = (rim: number, r: number): number => 0.0008 + 0.0021 * rim + 0.6 * r;
/** Plafond de la cassure en part de la hauteur du lobule : à 1, un lobule petit se faisait mordre (mesuré : 0,35 à 0,43 de sa hauteur sur 4 nez de 56). */
export const BREAK_BITE_MAX = 0.25;
export const BREAK_DEPTH = 0.007, BREAK_LENGTH = 0.034, BREAK_FRONT = 0.2, BREAK_PEAK = 0.12;

/** Paroi latérale : part du bord externe de l'aile qu'atteint son pied ; queue de la pyramide sous la supra-pointe (en demi-hauteurs du lobule sous son centre) et part de saillie perdue au bout. */
/** Effet d'un écart de peau régional de 1 : part ajoutée aux cotes du lobule, de la voûte, des ailes, du rebord, au congé aile-pyramide ; surépaisseur (U) de la voûte. */
const SKIN_TIP = 0.09, SKIN_DORSUM = 0.14, SKIN_ALA = 0.09, SKIN_RIM = 0.22, SKIN_FOLD = 0.45, SKIN_PAD = 0.0018, SUPRA_YIELD = 0.5;
/** Contrainte du profil (U) : dépassement permis, demi-largeur autour de l'arête, débord sous la borne de la règle, longueur et ampleur du relâchement. */
const PROFILE_CAP = 0.0072, CAP_HALF = 0.012, CAP_PAST = 0.014, CAP_FADE = 0.014, CAP_EASE = 0.016;
/** Raccord ajouté au crus sur une pointe effilée (exposant du lobule sous 1,5) : court, il marquait l'apex. */
const CRUS_POINT_BLEND = 0.02;
/** Profondeur de narine : gain de l'asymétrie `depthSkew` et plafond (en demi-hauteurs d'aile). Relevés depuis le crus latéral, qui épaissit le toit : l'ancien réglage (0,6 ; 1,25) ne se lisait plus. */
const DEPTH_SKEW_GAIN = 1.2, DEPTH_CAP = 1.6;
/**
 * PLI ALAIRE (`docs/NOSE-TRANSITIONS.md`) : cadre de profil (centre et demi-longueur en parts de la projection ; son bras arrière reste à la jonction avec la joue) ; paroi minimale gardée sous le creux et sa rampe (U).
 * Choix de canon artistique, calés sur les rendus, non mesurés sur des sujets.
 */
const FOLD_Z = 0.26, FOLD_REACH = 0.42, WALL_MIN = 0.003, WALL_RAMP = 0.01;
/** Retrait du pied du massif de la base sous le bord externe de l'aile (en demi-largeurs d'aile) : au-delà, l'aile doit saillir SEULE. */
const WEDGE_IN = 0.95;
/** Voile pointe-aile : rayon côté pointe (en demi-hauteurs du lobule) et côté aile (en demi-hauteurs d'aile), avancée de son pied sur l'aile, part réglée par `tip.alarBlend`, congé (U). */
const WEB_TIP_R = 0.46, WEB_ALA_R = 0.4, WEB_U = 0.3, WEB_BLEND = 0.3, WEB_SMOOTH = 0.0075;
/** Couloirs narinaires : relevé (en demi-hauteurs d'aile), retrait au pied et à la pointe (U), fondu (U), élargissement des pieds de la columelle. */
const GUTTER_LIFT = 0.24, GUTTER_BACK = 0.006, GUTTER_FRONT = 0.012, GUTTER_EASE = 0.016, GUTTER_FEATHER = 0.0075, FOOT_SPREAD = 0.9, GUTTER_CAP = 0.7;
const RIM_TAPER = 0.8, RIM_BLEND = 0.010, RIM_BLEND_BACK = 0.006, RECEDE_IN = 0.45, RECEDE_EASE = 0.3, SKIRT_REACH = 0.6, PYR_TAIL = 0.45, PYR_SINK = 0.5;
/** Gain de largeur de la voûte pour `volume.vault` = ±1 : l'os est étroit dès le départ, il lui faut un gain plus grand pour se lire. */
const VAULT_BONE = 0.95, VAULT_CARTILAGE = 0.55;
/** Rampe à départ tangent : 0 en 0, pente 1 au-delà de `w` (raccord C1, sans arête au point de pointe). */
const easeIn = (u: number, w: number): number => (u >= w ? u - w / 2 : (u * u) / (2 * w));
const smooth01 = (t: number): number => { const q = clamp(t, 0, 1); return q * q * (3 - 2 * q); };

const interp = (k: NoseRegions3d['knots'], y: number, col: 1 | 2 | 3): number => {
  if (y <= k[0]![0]) return k[0]![col];
  for (let i = 0; i + 1 < k.length; i++) { const a = k[i]!, b = k[i + 1]!; if (y <= b[0]) return a[col] + (b[col] - a[col]) * ((y - a[0]) / (b[0] - a[0] || 1)); }
  return k[k.length - 1]![col];
};

/** Surface du visage échantillonnée une fois (pas 0,002 U) : `sectionAt` est une spline, trop coûteuse par voxel. */
function faceGrid(spec: HeadTurnSpec, xm: number, y0: number, y1: number): (x: number, y: number) => number {
  const s = 0.002, nx = Math.ceil((2 * xm) / s) + 2, ny = Math.ceil((y1 - y0) / s) + 2, g = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) { const sec = sectionAt(spec, y0 + j * s); for (let i = 0; i < nx; i++) g[j * nx + i] = surfaceZ(sec, -xm + i * s, true); }
  return (x, y) => {
    const fx = clamp((x + xm) / s, 0, nx - 1.001), fy = clamp((y - y0) / s, 0, ny - 1.001), i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, k = j * nx + i;
    return (g[k]! * (1 - a) + g[k + 1]! * a) * (1 - b) + (g[k + nx]! * (1 - a) + g[k + nx + 1]! * a) * b;
  };
}

export function noseField(spec: HeadTurnSpec, r: NoseRegions3d, D: NoseVolumeData): NoseField {
  const { rootY, baseY, tipZ } = spec.nose, v = D.v, l = r.lobule;
  const y0 = r.knots[0]![0], xm = Math.max(D.alae[0].crest, D.alae[1].crest, D.width / 2) + 0.022, y1 = baseY + 0.022;
  const face = faceGrid(spec, xm + 0.004, rootY - 0.03, y1 + 0.01), zb = face(0, baseY), proj = Math.max(0.03, tipZ - zb);

  // PEAU PAR RÉGION : épaisseur effective (`skin` + écart de la région) et surépaisseur signée (U) de la surface.
  const region = (o: number): number => clamp(v.skin + 0.5 * o, 0, 1), skinD = region(v.skinRegions.dorsum), skinT = region(v.skinRegions.tip), skinA = region(v.skinRegions.alae);
  const padD = v.skinRegions.dorsum, padT = v.skinRegions.tip, padA = v.skinRegions.alae;

  // Lobule (cartilages alaires) : la peau épaisse l'arrondit et le grossit ; la loi des petites pointes amplifie le contour.
  const e = clamp(2 + (l.e - 2) * D.smallTip * (1.25 - 0.5 * skinT), 1.15, 4.2), grow = (0.93 + 0.14 * skinT) * (1 + SKIN_TIP * padT);
  const rx = l.rx * grow, ry = l.ry * (0.97 + 0.06 * skinT) * (1 + 0.5 * SKIN_TIP * padT), rz = LOBULE_DEPTH * rx;
  // Le front du lobule EST la pronasale du profil du crâne : sous elle, la sous-face est donnée par le lobule et la columelle, pas par le profil (qui, lu jusqu'au bas du lobule, l'enterrait près du visage).
  const zc = tipZ - rz;
  const cleft = l.cleft * D.smallTip, dome = l.cleft > 0 ? Math.max(0.42 * rx * cleft, 0.007 * cleft) : 0;
  const tip = v3(l.x, l.y, zc);
  // SUPRA-POINTE : la moitié haute du lobule recule avec la pente de l'arête, il s'y fond au lieu de former une boule posée dessus.
  const lean = clamp((interp(r.knots, l.y, 1) - interp(r.knots, l.y - ry, 1)) / ry, 0, 1.4) * (0.85 - 0.25 * skinT);
  /** Recul du front du lobule au-dessus de la pointe : la pente moyenne, ou le profil réel s'il recule plus vite (pointe tombante, profil concave). */
  // le second terme monte depuis 0 sur `RECEDE_IN` : pris tel quel, il SAUTAIT à la hauteur de la pointe (marche d'environ 2 mU lue comme un trait horizontal en travers du lobule)
  const recede = (y: number): number => (y >= l.y ? 0 : Math.max(lean * easeIn(l.y - y, RECEDE_EASE * ry), (tipZ - interp(r.knots, y, 1) - SUPRA_PROUD) * smooth01((l.y - y) / (RECEDE_IN * ry))));
  const leaned = (y: number, z: number): number => z - zc + recede(y);
  // Dômes (crus intermédiaires) : deux reliefs sur la face antéro-supérieure du lobule ; visibles sous une peau fine.
  const domeR = rx * (0.4 + 0.2 * D.prominence), domeX = rx * (0.28 + 0.55 * D.separation), domeZ = Math.min(zc + rz - domeR * (1.35 - 1.15 * D.prominence * (1.3 - skinT)), zc + rz - domeR + DOME_PROUD);   // un dôme ne dépasse jamais la pronasale de plus de `DOME_PROUD`
  // Jonction os-cartilage (« keystone ») : léger ressaut sous peau fine.
  const keystoneY = rootY + 0.42 * (l.y - rootY), step = 0.0045 * Math.max(0, 0.75 - skinD);
  const supra = l.y - ry * 0.85, pyrEnd = l.y + ry * PYR_TAIL;
  /** VOÛTE : facteur de largeur à la hauteur y : os propres au-dessus de la jonction, cartilages latéraux supérieurs dessous (jusqu'à la supra-pointe). */
  const vaultAt = (y: number): number => {
    const low = smooth01((y - (keystoneY - 0.022)) / 0.044), end = 1 - smooth01((y - (supra - 0.025)) / 0.03), top = smooth01((y - (y0 + 0.012)) / 0.03);
    return 1 + top * (VAULT_BONE * v.vault.bone * (1 - low) + VAULT_CARTILAGE * v.vault.cartilage * low * end);
  };

  // Plan de base : de la joue (y = base) il remonte vers la pointe ; plus les narines sont visibles, plus il remonte.
  const zFront = zc + rz, yFront = l.y + ry * (0.98 - 0.75 * D.visibility), rise = Math.max(0.004, baseY - yFront);
  const floor = (z: number): number => baseY - rise * clamp((z - zb) / Math.max(1e-4, zFront - zb), 0, 1.15);

  // ARC DU REBORD ALAIRE : le bord bas monte au-dessus de chaque narine (columelle et pied d'aile restent bas) — le contour de face devient courbe et les narines s'amorcent.
  const archBase = 0.006 + 0.006 * clamp(D.arch + 0.5, 0, 1.5) + 0.002 * D.visibility, archSide = [1 - 0.45 * D.asym, 1 + 0.45 * D.asym], rimSide = [RIM_GAIN * Math.max(0, -v.alarRim), RIM_GAIN * Math.max(0, v.alarRim)], archX = D.alae.map((a) => a.crest * 0.52);
  // ASYMÉTRIE DE HAUTEUR : l'aile dominante remonte AVEC son plan de base (sinon son ouverture flottait sous la surface).
  const liftAt = (x: number): number => { const s = x < tip.x ? 0 : 1; return D.alae[s]!.lift * clamp((Math.abs(x - tip.x) - 0.006) / 0.018, 0, 1); };
  // Lobules alaires et rebord narinaire.
  const rimR = (0.0052 + 0.0055 * D.rim) * (0.45 + 1.1 * D.alarThickness) * (1 + SKIN_RIM * padA);
  /** Demi-largeur maximale d'une aile à la hauteur y et la profondeur z pour rester dans le contour de la joue vu à 30° (`vol.nose.contour`). */
  const crestMax = (y: number, z: number): number => {
    const sec = sectionAt(spec, y), c = Math.cos(Math.PI / 6), sn = Math.sin(Math.PI / 6);
    let cheek = Infinity; for (let i = 0; i <= 40; i++) { const x = -sec.a * (i / 40); cheek = Math.min(cheek, x * c - surfaceZ(sec, x, true) * sn); }
    return (-cheek + CONTOUR_SLACK - z * sn) / c;
  };
  const wings = D.alae.map((a) => { const y = baseY - a.ey * 1.1, max = crestMax(y, face(a.side * a.crest, y) + 0.86 * proj); return max < a.crest ? { ...a, crest: max, ex: a.ex * Math.max(0.8, max / a.crest) } : a; });
  const alae = wings.map((a) => {
    const depth = clamp(proj * (0.3 + 0.08 * D.alarVolume) * a.depthK * (0.8 + 0.4 * D.alarThickness), 0.018, 0.075), ey = a.ey * (1.08 + 0.24 * D.alarVolume) * (1 + SKIN_ALA * padA), ex = a.ex * (0.9 + 0.2 * D.alarVolume) * (0.8 + 0.4 * D.alarThickness) * (1 + SKIN_ALA * padA);
    const y = baseY - ey * 0.92 - a.lift, x = a.side * Math.max(0.6 * ex, a.crest - ex), z = face(x, y) + depth * 0.5;
    return { a, c: v3(x, y, z), ex, ey, ez: depth };
  });
  // CADRE DE PROFIL de chaque aile : il suit la PROJECTION du nez (une aile va de la joue à 60 % environ de la saillie), pas la demi-profondeur de l'ellipsoïde
  // qui porte la narine. La géométrie de l'aile, son pli et le trait dessiné le partagent.
  const folds = alae.map((g) => ({ side: g.a.side, c: v3(g.c.x, g.c.y, face(g.c.x, g.c.y) + FOLD_Z * proj), ex: g.ex, ey: g.ey, ez: FOLD_REACH * proj }));
  // CORPS DE L'AILE (coussin fermé par le sillon) et REBORD narinaire couché sur son bord bas : `alae.thickness` l'épaissit, `base.width` écarte son pied.
  const bodies = alae.map((g, i) => {
    const f = folds[i]!, crest = Math.abs(g.c.x - tip.x) + g.ex + BASE_SPREAD * 0.5 * D.links.baseWidth, W = { crest, tipHalf: rx };
    const at = (u: number, w: number, inset: number): V3 => v3(tip.x + g.a.side * Math.max(rx * 0.6, wingCrestAt(W, u) - inset), f.c.y + w * f.ey - rimR, f.c.z + u * f.ez);
    const rim = [at(0.86, 0.5, rimR * 0.9), at(0.42, 0.7 - 0.32 * D.arch, rimR * 1.15), at(-0.1, 0.98, rimR * 1.25)] as const;
    // VOILE POINTE-AILE (`docs/NOSE-TRANSITIONS-2.md`) : le tissu mou qui relie le flanc du lobule au bombé de l'aile. Sans lui la pointe était une boule posée devant
    // deux ailes reculées (arête verticale de face). `tip.alarBlend` : sous 0,5 il s'affine (les deux se distinguent), au-dessus il s'étoffe (fondu).
    const k = 1 + WEB_BLEND * D.links.blend, u = WEB_U;
    const web = [v3(tip.x + g.a.side * rx * 0.55, l.y + ry * 0.22, zc + rz * 0.05), v3(tip.x + g.a.side * Math.max(rx * 0.7, wingCrestAt(W, u) - g.ex * 0.55), f.c.y + 0.08 * f.ey, f.c.z + u * f.ez)] as const;
    return { shape: wingBody({ fold: f, tipX: tip.x, tipHalf: rx, crest, inner: rx * 0.55, arch: D.arch }), rim, web, webR: [ry * WEB_TIP_R * k, f.ey * WEB_ALA_R * k] as const };
  });

  // Crus latéraux : un par côté, attachés au dôme et à l'aile RÉELLE (après contrainte de contour) : ils suivent donc asymétrie, lift et crête.
  const crura = alae.map((g) => crusAnchors({ side: g.a.side, tip, rx, ry, rz, rCartilage: l.rx, alaeSkin: padA, wing: g, width: v.lateralCrus.width, cephalic: v.lateralCrus.cephalic, asymmetry: v.lateralCrus.asymmetry, dome: domeSkewOf(v.domeSkew, g.a.side, ry) }));
  const lobules = alae.map((g) => alarLobuleField(g.a.side, g, v.fat.alarLobule));
  // SUPRA-POINTE : à 0,95 demi-hauteur au-dessus de la pointe ; sa face avant est le profil ou le lobule, le plus avancé des deux.
  // la contrainte du profil s'arrête là où commence la pointe (même borne que la règle `vol.nose.profile`), et se relâche en fondu pour ne poser aucune arête
  const capEnd = l.y - Math.max(0.035, 1.15 * rx) + CAP_PAST;
  const supraY = l.y - ry * 0.95, supraFront = Math.max(interp(r.knots, supraY, 1), zc + rz * Math.sqrt(1 - 0.95 ** 2) - recede(supraY));
  // COMPENSATION EXPLICITE : une peau épaisse (pointe, dos) comble déjà la supra-pointe ; le comblement graisseux s'efface d'autant, sinon la somme dépasse le profil et la pronasale (`vol.nose.profile`, `vol.nose.tip`).
  const fill = v.fat.supratip > 0 ? v.fat.supratip * (1 - SUPRA_YIELD * clamp(Math.max(0, padT) + Math.max(0, padD), 0, 1)) : v.fat.supratip;
  const supratip = supratipField({ x: l.x, y: supraY, rx, ry, front: supraFront, amount: fill });
  const septal = septalDorsumField(keystoneY, supraY + 0.012, (y) => [interp(r.knots, y, 3), interp(r.knots, y, 1), interp(r.knots, y, 2) * vaultAt(y)], v.septalDorsum);
  const archAt = (x: number, z: number): number => { const s = x < tip.x ? 0 : 1, u = (Math.abs(x - tip.x) - archX[s]!) / (archX[s]! * 0.62); return Math.abs(u) >= 1 ? 0 : (archBase * archSide[s]! + Math.min(archBase * rimSide[s]!, Math.max(0, RIM_LIFT_MAX * alae[s]!.ey - archBase * archSide[s]!))) * (1 - u * u) ** 2 * clamp((z - zb) / Math.max(1e-4, zc - zb) * 1.6, 0, 1); };

  // Massif de la base (triangle vu de dessous : ailes au pied, pointe au sommet) : il porte les narines et les parois alaires.
  const wedge = (x: number, y: number, z: number): number => {
    const t = clamp((z - zb) / Math.max(1e-4, zc - zb), 0, 1), a = wings[x < tip.x ? 0 : 1]!, g = alae[x < tip.x ? 0 : 1]!;
    const foot = a.crest - g.ex * WEDGE_IN + BASE_SPREAD * D.links.baseWidth, W = foot + (rx * 0.92 - foot) * t ** 1.25, Hb = g.ey * 1.75 + (ry * 1.35 - g.ey * 1.75) * t, fl = floor(z);
    const u = Math.abs(x - tip.x * t) / W, w = Math.max(0, fl - y) / Hb, k = (u ** 2.4 + w ** 2.4) ** (1 / 2.4);
    return smax(smax((k - 1) * Math.min(W, Hb), z - zc, 0.012), y - fl, 0.004);
  };

  // Columelle : crus médiaux de l'infra-pointe au pied, avec sa propre courbure, sa largeur et son débord sous les ailes.
  const colR = clamp(D.columella.r * 1.12, 0.0055, 0.016), sx = v.septum * 0.012, midZ = zb + 0.6 * (zFront - zb);
  const c0 = v3(tip.x, l.y + ry * 0.45, zc + 0.25 * rz);
  // épaisseur de profil : section étirée perpendiculairement à l'axe pointe → pied (le long de y, l'axe étant presque horizontal)
  const colK = 0.45 + 1.1 * v.columella.thickness;
  /** Demi-largeur réelle de la columelle : les deux crus écartés l'élargissent un peu. */
  const colHalf = colR + cruraOffset(colR, v.columella.crura) * 0.5;
  const c1 = v3(tip.x * 0.4 + sx * 0.7, floor(midZ) - colR * 0.35 + 0.0095 * D.columella.drop, midZ);
  // cassure sous la pointe : la cuvette entame le dessous de la columelle de `brk` au plus profond, derrière le lobule
  const brk = Math.min(BREAK_DEPTH * v.infratip, BREAK_BITE_MAX * ry), bowlZ = zc + rz * BREAK_FRONT, bowlRx = colR * 1.5 + 0.003;
  /** Profondeur de la cuvette à la profondeur z : nulle devant le bord avant, maximale à `BREAK_PEAK`, nulle à `BREAK_LENGTH` derrière lui. */
  const bowl = (z: number): number => { const u = (bowlZ - z) / BREAK_LENGTH; return u <= 0 || u >= 1 ? 0 : smooth01(u / 0.02) * (1 - smooth01((u - BREAK_PEAK) / (1 - BREAK_PEAK))); };
  /** Dessous de la columelle (axe c0 → c1 + rayon vertical) à la profondeur z. */
  const underside = (z: number): number => { const t = clamp((c0.z - z) / Math.max(1e-4, c0.z - c1.z), 0, 1); return c0.y + (c1.y + COLUMELLA_DROP * v.columella.relief - c0.y) * t + cruraRadius(colR, v.columella.crura) * colK * (1.05 - 0.05 * t); };
  const c2 = v3(sx, baseY - colR * 1.05 + 0.0025 * D.columella.drop, zb + 0.012);

  // COULOIRS NARINAIRES (`docs/NOSE-TRANSITIONS-2.md`) : de part et d'autre de la columelle, le dessous du massif est relevé. La columelle redevient une CRÊTE
  // (raccord pointe → columelle), ses pieds s'élargissent vers la lèvre (raccord columelle → septum) et de profil elle dépasse sous le rebord des ailes. Le relevé
  // reste au-dessus du bord bas des ailes : il ne les entame pas.
  const gutterH = (side: number): number => GUTTER_LIFT * alae[side]!.ey;
  const gutter = (x: number, z: number): number => {
    const s = x < tip.x ? 0 : 1, back = smooth01((z - zb - GUTTER_BACK) / GUTTER_EASE), front = smooth01((zFront - GUTTER_FRONT - z) / (GUTTER_EASE * 1.6));
    if (back <= 0 || front <= 0) return 0;
    const axis = c2.x + (c1.x - c2.x) * clamp((z - c2.z) / Math.max(1e-4, c1.z - c2.z), 0, 1), half = colHalf * (1 + FOOT_SPREAD * (1 - smooth01((z - c2.z) / Math.max(1e-4, c1.z - c2.z))));
    // il ne prend que la MARGE qui reste sous le plafond : sur un plancher déjà relevé (asymétrie, rebord rétracté) il montait entamer le flanc au-dessus de la pointe
    return Math.min(gutterH(s), Math.max(0, GUTTER_CAP * alae[s]!.ey - archAt(x, z) - liftAt(x))) * back * front * smooth01((Math.abs(x - axis) - half * 0.8) / GUTTER_FEATHER);
  };

  // Narines : ouvertures allongées dans le plan de base, grand axe convergent vers la pointe, cavité montante.
  const slope = rise / Math.max(1e-4, zFront - zb);
  let nostrils = D.nostrils.map((n): Nostril3d => {
    const al = wings[n.side === 1 ? 1 : 0]!, lo = colHalf + n.short * 0.95 + 0.0015, hi = Math.max(lo, Math.min(al.crest - rimR * 1.6 - n.short * 0.8, SEPTUM_HALF + n.short));
    const x = n.side * clamp(n.side * n.x, lo, hi) + sx * 0.5;
    const z = zb + Math.max(n.long * 0.9 + 0.006, 0.46 * (zc - zb)), c = v3(x, floor(z) - archAt(x, z) - liftAt(x), z);
    const psi = (n.tiltDeg * Math.PI) / 180;
    let ux = -n.side * Math.sin(psi), uz = Math.cos(psi), uy = -slope * uz; const lu = Math.hypot(ux, uy, uz); ux /= lu; uy /= lu; uz /= lu;
    let dx = -n.side * 0.2, dy = -1, dz = -0.12; const dot = dx * ux + dy * uy + dz * uz; dx -= dot * ux; dy -= dot * uy; dz -= dot * uz;
    const ld = Math.hypot(dx, dy, dz); dx /= ld; dy /= ld; dz /= ld;
    const w = v3(uy * dz - uz * dy, uz * dx - ux * dz, ux * dy - uy * dx);
    return { side: n.side, c, u: v3(ux, uy, uz), w, d: v3(dx, dy, dz), long: n.long, short: n.short, depth: clamp((0.008 + 0.028 * v.depth) * (1 + DEPTH_SKEW_GAIN * Math.max(0, v.depthSkew * n.side)), 0.008, Math.max(0.009, al.ey * DEPTH_CAP)) };
  }) as unknown as [Nostril3d, Nostril3d];

  const cavity = (x: number, y: number, z: number): { d: number; t: number; deep: number; side: -1 | 1 } => {
    const n = nostrils[x < sx * 0.5 ? 0 : 1], px = x - n.c.x, py = y - n.c.y, pz = z - n.c.z;
    const t = px * n.d.x + py * n.d.y + pz * n.d.z, a = px * n.u.x + py * n.u.y + pz * n.u.z, b = px * n.w.x + py * n.w.y + pz * n.w.z;
    const sc = 1 - 0.4 * clamp(t / n.depth, 0, 1), q = Math.sqrt((a / (n.long * sc)) ** 2 + (b / (n.short * sc)) ** 2);
    const radial = (q - 1) * n.short * sc, len = Math.max(t - n.depth, -t - 0.014);
    return { d: smax(radial, len, 0.0025), t: t / n.depth, deep: t, side: n.side };
  };

  const wingsOf = alae.map((g) => ({ side: g.a.side, c: g.c, ex: g.ex, ey: g.ey, ez: g.ez }));
  const crown = alarCrown(folds, tip.x, rx, D.grooves), footAt = sidewallFoot(folds, tip.x, rx, D.grooves, pyrEnd);
  // Pyramide : flancs inclinés de la joue vers l'arête ; `slope` / `concavity` les règlent.
  const flanks = D.slopes.map((s) => 1 + 0.75 * (1 - s)), flankCommon = 1 + 0.75 * (1 - D.slope), conc = 0.9 + 1.3 * D.concavity;
  const crestL = D.alae[0].crest, crestR = D.alae[1].crest;   // anatomie : la base osseuse et cartilagineuse ne déborde, d'aucun côté, le bord externe de l'aile (y compris sur un nez dévié)
  const section = (x: number, y: number, z: number, foot: { gate: number; end: number }): number => {
    // sur les flancs, la section de supra-pointe descend derrière l'aile (`sidewallFoot`) : `yq` est la hauteur où la section est LUE
    const yy = clamp(y, y0, foot.end), yq = yy - foot.gate * Math.max(0, yy - supra), cx = interp(r.knots, yq, 3), zf = face(x, yy), H = interp(r.knots, yq, 1) - face(cx, yq);
    const half = interp(r.knots, yq, 2) * vaultAt(yq) * (1 + SKIN_DORSUM * padD);
    const fade = clamp(H / 0.016, 0, 1);   // à la racine la pyramide se fond dans le front : ni plaque ni bord
    if (H < 0.0012) return Math.max(z - zf + 0.02, y - foot.end);
    const root = clamp((yy - y0) / Math.max(1e-4, supra - y0), 0, 1);
    const limit = x >= cx ? crestR - cx : crestL + cx;   // chaque flanc s'arrête au bord externe de l'aile de SON côté
    // pente propre à chaque paroi (`sides.wall`), AU-DESSUS de l'aile seulement : étalé jusqu'au pied, le flanc recouvrait le pli aile-joue
    const above = 1 - smooth01((yy - (supra - 1.6 * ry)) / (1.6 * ry)), flank = flankCommon + (flanks[x >= cx ? 1 : 0]! - flankCommon) * above;
    const ridge = half * (0.3 + 0.35 * D.ridge) * (1 + 0.2 * skinD) * fade, narrow = Math.min(half * (1 + (flank - 1) * (0.35 + 0.65 * root)) * (0.45 + 0.55 * fade), Math.max(ridge * 1.05, limit));
    // PAROI LATÉRALE CONTINUE : sous le tiers moyen, son pied s'ouvre jusqu'à la racine de l'aile (le sillon alaire est sa base). Sans cela il se refermait au-dessus de l'aile et laissait un puits.
    const skirt = smooth01((yy - (supra - 1.6 * ry)) / (1.6 * ry)), wide = narrow + Math.max(0, limit * SKIRT_REACH - narrow) * skirt;
    // QUEUE : sous la supra-pointe la saillie s'enfonce en pente douce au lieu d'être tranchée net à la hauteur du centre du lobule (marche horizontale en travers du flanc).
    const Hs = H * (1 - PYR_SINK * smooth01((yq - supra) / (pyrEnd - supra)));
    const h = z - zf, s = clamp(h / Hs, 0, 1), W = ridge + (wide - ridge) * (1 - s) ** conc;
    const cosK = Math.max(0.3, Hs / Math.sqrt(Hs * Hs + (wide - ridge) ** 2));
    const bump = step * Math.exp(-(((yy - keystoneY) / 0.012) ** 2));
    const top = h - Hs - bump * clamp(1 - ((x - cx) / (half + 0.006)) ** 2, 0, 1);
    // `bridge` : arête vive (congé court, flancs tendus) ou dos fondu ; neutre = congé d'origine. Effacé à la racine, où l'arête
    // affleure à peine la joue : l'y affûter la faisait passer sous la peau (vol.nose.profile).
    const relief = D.links.relief * smooth01((y - rootY - 0.04) / 0.12);
    const d = smax((Math.abs(x - cx) - W) * cosK, top * 0.9, (0.006 + 0.008 * skinD) * clamp(1 - 1.5 * relief, 0.3, 1.7));
    // à la racine (H → 0) la pyramide s'enfonce sous la peau : sans cela son congé avec le visage la gonflait en miettes hors silhouette (points d'encre de profil)
    return smax(Math.max(d + Math.max(0, 0.014 - H) * 0.9, y0 - y - 0.004), y - foot.end, 0.012) - SKIN_PAD * padD * fade;
  };
  // RÉUNION de la paroi d'origine et de la paroi prolongée derrière l'aile : le prolongement ne fait qu'AJOUTER de la matière (le remplacer
  // rétrécissait le nez de face sur les ailes larges, `vol.nose.front-width`).
  const PLAIN = { gate: 0, end: pyrEnd };
  const pyramid = (x: number, y: number, z: number): number => {
    const base = section(x, y, z, PLAIN), foot = footAt(x, z);
    return foot.gate > 0 ? Math.min(base, section(x, y, z, foot)) : base;
  };

  const kSkin = 0.0045 + 0.011 * skinT, kAla = (0.012 - 0.0085 * D.groove) * (1 + SKIN_FOLD * padA), kFace = 0.006 + 0.016 * D.fillet;
  const wall = xm - 0.003;
  const solid = (x: number, y: number, z: number): number => {
    let d = pyramid(x, y, z);
    // cartilages alaires
    let t: number;
    if (dome > 0) {
      t = smin(sdSuper(x - l.x + dome, y - l.y, leaned(y, z), rx * 0.72, ry, rz, e), sdSuper(x - l.x - dome, y - l.y, leaned(y, z), rx * 0.72, ry, rz, e), kSkin * 0.35);
    } else t = sdSuper(x - l.x, y - l.y, leaned(y, z), rx, ry, rz, e);
    for (const s of [-1, 1] as const) { const k = domeSkewOf(v.domeSkew, s, ry), R = domeR * k.scale; t = smin(t, sdEllipsoid(x - l.x - s * (domeX + dome * 0.5), y - (l.y - ry * (0.22 + DOME_SHIFT * D.domeHeight) + k.dy), z - domeZ + lean * ry * 0.22, R, R * 1.1, R), 0.005 + 0.009 * skinT); }
    // ATTACHE DÔME ↔ CRUS LATÉRAL (`domes.pinch`) : une encoche de chaque côté de la boule, entre le dôme et l'aile.
    if (D.pinch > 0) for (const s of [-1, 1] as const) t = smax(t, -sdEllipsoid(x - l.x - s * rx, y - (l.y - ry * 0.45), z - (zc + rz * 0.6), rx * PINCH_WIDE * D.pinch, ry * 0.6, rz * 0.7), 0.004);
    d = smin(d, t, kSkin);
    const above = crown(x, y, z);
    for (const k of crura) d = smin(d, smax(sdCrus(x, y, z, k), above, 0.007), (0.011 + 0.006 * skinT + CRUS_POINT_BLEND * Math.max(0, 1.5 - e)) * (1 + (D.links.blend > 0 ? 0.3 : 0.15) * D.links.blend));
    // lobules alaires : crus latéraux + lobule fibro-graisseux + rebord
    let al = 1;
    for (const g of bodies) {
      let q = g.shape(x, y, z);
      // rebord : le bord épaissi de l'aile, fondu dans elle (un congé court le laissait en câble) ; effilé vers la pointe (triangle mou)
      q = smin(q, sdCapsule(x, y, z, g.rim[0], g.rim[1], rimR * RIM_TAPER, rimR), RIM_BLEND);
      q = smin(q, sdCapsule(x, y, z, g.rim[1], g.rim[2], rimR, rimR * 1.05), RIM_BLEND_BACK);
      al = Math.min(al, q);
    }
    for (const g of bodies) d = smin(d, smax(sdCapsule(x, y, z, g.web[0], g.web[1], g.webR[0], g.webR[1]), crown(x, y, z), 0.007), WEB_SMOOTH);
    // JONCTION POINTE-AILE (`tip.alarBlend`) : le congé varie autour du bord du lobule seulement (le sillon aile-joue garde le sien).
    const tipness = smooth01(1 - Math.abs(Math.abs(x - tip.x) - rx * 1.25) / (rx * 1.1));
    d = smin(smin(d, smax(wedge(x, y, z), above, 0.007), 0.006 + 0.008 * skinA), al, kAla * (1 + (D.links.blend > 0 ? 0.9 : 0.3) * D.links.blend * tipness));
    d = septal(d, x, y, z);
    d = supratip(d, x, y, z);
    // AUTORITÉ DU PROFIL (contrainte dure, explicite) : au-dessus de la supra-pointe, la somme des reliefs commandés (peau, crête, comblement, dômes, crus) ne passe pas le profil du crâne de plus de `PROFILE_CAP`. Inactive tant que rien ne dépasse.
    // relâchée en fondu vers la pointe ET vers les flancs : un bord franc de la fenêtre découpait une pastille rectangulaire sur la supra-pointe
    const side = Math.abs(x - interp(r.knots, y, 3));
    if (y < capEnd && side < CAP_HALF + CAP_FADE) d = smax(d, z - interp(r.knots, y, 1) - PROFILE_CAP - CAP_EASE * (smooth01((y - (capEnd - CAP_FADE)) / CAP_FADE) + smooth01((side - CAP_HALF * 0.5) / (CAP_HALF * 0.5 + CAP_FADE))), 0.006);
    for (const f of lobules) d = f(d, x, y, z);
    // plan de la base (arête arrondie)
    d = smax(d, y - floor(z) + archAt(x, z) + liftAt(x) + gutter(x, z), 0.0045 + 0.004 * skinA);
    return d;
  };
  /** Volume PLEIN (cavités non encore creusées) : c'est lui qui donne l'épaisseur des parois. */
  const columella = columellaField({ c0, c1, c2, r: colR, k: colK, relief: v.columella.relief, crura: v.columella.crura });
  const body = (x: number, y: number, z: number): number => {
    const d = solid(x, y, z);
    const joined = smin(d, columella(x, y, z), 0.0085 - 0.0045 * v.columella.relief);
    if (brk <= 0) return joined;
    const u = bowl(z);
    return u <= 0 ? joined : smax(joined, -smax(underside(z) - brk * u - y, Math.abs(x - c0.x) - bowlRx, 0.002), 0.004);
  };
  nostrils = fitNostrils(body, nostrils, (x, z) => v3(x, floor(z) - archAt(x, z) - liftAt(x), z), (x) => face(x, baseY) + 0.004, (side, short) => side * (colHalf + short * 0.95 + 0.0015) + sx * 0.5);
  /**
   * SEUIL NARINAIRE : tube posé sur le bord de l'ouverture (ellipse du plan de la narine, un cran plus large), de rayon nul devant et du côté de l'aile, maximal derrière (vers la lèvre) et du côté de la columelle.
   * Le tube dépasse le plan de la base d'environ la moitié de son rayon ; la cavité est creusée ensuite, le seuil n'obture donc jamais l'ouverture.
   */
  const sillR = SILL_R * v.sill;
  const sill = (n: Nostril3d, x: number, y: number, z: number): number => {
    const px = x - n.c.x, py = y - n.c.y, pz = z - n.c.z, a = px * n.u.x + py * n.u.y + pz * n.u.z, b = px * n.w.x + py * n.w.y + pz * n.w.z, t = px * n.d.x + py * n.d.y + pz * n.d.z;
    const L = n.long, S = n.short, rho = Math.sqrt((a / L) ** 2 + (b / S) ** 2);
    const behind = smooth01((0.25 - a / L) / 0.9), medial = smooth01((-n.side * px) / (S * 0.9)), r = sillR * Math.max(behind, 0.7 * medial);
    if (r < 0.0005) return Infinity;
    return Math.sqrt(((rho - 1) * Math.min(L, S) - sillOffset(D.rim, r)) ** 2 + (t + 0.3 * r) ** 2) - r;
  };
  const sdf = (x: number, y: number, z: number): number => {
    let d = body(x, y, z);
    // le seuil SUIT le couloir narinaire : resté à l'ancien plan, il dépassait d'autant
    if (sillR > 0) for (const n of nostrils) { const q = sill(n, x, y + gutter(x, z), z); if (q < Infinity) d = smin(d, q, 0.0018); }
    const cav = cavity(x, y, z).d;
    d = smax(d, -cav, 0.0016 + 0.0042 * D.rim);
    // raccord à la joue : la dalle affleure SOUS la peau (0,004 U) ; son congé fait la transition des tissus
    const zf = face(x, y);
    d = smin(d, z - (zf - 0.004), kFace * (1 + (D.attachment - 0.5) * 1.6 * clamp((Math.abs(x - tip.x) - rx * 0.8) / 0.012, 0, 1)) * (1 + 1.6 * Math.max(0, -D.links.nasolabial) * smooth01((y - l.y + ry) / ry)));
    return Math.max(d, zf - 0.012 - z, Math.abs(x) - wall, rootY - 0.012 - y, y - y1 + 0.004);
  };

  // SILLONS posés sur la peau finie, chacun seulement du côté utile de son réglage : pli lobule-aile, sillon aile-joue.
  const fold = Math.max(0, -D.links.blend), naso = Math.max(0, D.links.nasolabial) / 0.6;
  const grooves = grooveField([-1, 1].flatMap((side) => {
    const s = side as -1 | 1, g = alae[s < 0 ? 0 : 1]!, at = (kx: number, ky: number): [number, number] => [tip.x + s * rx * kx, l.y + ry * ky];
    const foot = naso > 0 ? [-1.15, -0.8, -0.45, -0.1, 0.25, 0.6].map((k) => alarFoot(sdf, face, s, g.a.crest, g.c.y + g.ey * k)).filter((p): p is [number, number] => p !== null) : [];
    return [
      { path: [at(0.98, -0.62), at(1.16, -0.3), at(1.24, 0), at(1.2, 0.36), at(1.08, 0.62)], depth: FOLD_DEPTH * fold, width: FOLD_W },
      { path: foot, depth: NASO_DEPTH * naso, width: NASO_W },
    ];
  }));
  const grooved = grooves ? (x: number, y: number, z: number): number => sdf(x, y, z) + grooves(x, y) : sdf;
  // SILLON ALAIRE et dôme de l'aile (`sulcus.ts`) : déplacement borné sur la peau finie ; la joue, sous l'aile, n'est pas entaillée.
  const sulcus = sulcusField(folds, tip.x, rx, D.grooves, D.grooveLength, D.arch);
  const skin = sulcus ? (x: number, y: number, z: number): number => { let k = sulcus(x, y, z);
    if (k > 0) k *= smooth01((cavity(x, y, z).d - WALL_MIN) / WALL_RAMP);   // le creux s'efface près d'une narine : il en perçait le toit (orifice noir sur le flanc)
    return k === 0 ? grooved(x, y, z) : grooved(x, y, z) + k * smooth01((z - face(x, y)) / 0.012);
  } : grooved;

  let zmin = Infinity; for (let y = rootY - 0.012; y <= y1; y += 0.008) zmin = Math.min(zmin, face(wall, y), face(0, y));
  return {
    sdf: skin, cavity, body, face, nostrils, floor,
    box: { x0: -xm, x1: xm, y0: rootY - 0.018, y1, z0: zmin - 0.018, z1: Math.max(tipZ, zFront) + 0.018 },
    anchors: { tip: v3(tip.x, l.y, zc + rz), wings: wingsOf, folds, tipHalf: rx, tipRy: ry, tipExp: e, cleft: l.cleft, bowl: { z: bowlZ, length: BREAK_LENGTH, depth: brk }, columella: [c0, c1, c2], cruraGap: cruraOffset(colR, v.columella.crura), ridgeX: (y) => interp(r.knots, y, 3), ridgeHalf: (y) => interp(r.knots, y, 2) * vaultAt(y), ridgeZ: (y) => interp(r.knots, y, 1), gutter, columellaHalf: colHalf },
  };
}

/** Super-ellipsoïde du lobule : contour de face d'exposant e, section horizontale elliptique (même forme que le nez par régions). */
function sdSuper(x: number, y: number, z: number, rx: number, ry: number, rz: number, e: number): number {
  const h = Math.sqrt((x / rx) ** 2 + (z / rz) ** 2), k = (h ** e + Math.abs(y / ry) ** e) ** (1 / e);
  return (k - 1) * Math.min(rx, ry, rz);
}
