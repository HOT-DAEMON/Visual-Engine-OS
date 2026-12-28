import { check, type Check } from '../verify-types';
import type { HeadTurnSpec } from '../types';
import { noseVolume } from './mesh';
import { SILL_R, noseField, sillOffset, type NoseField } from './sdf';

/**
 * VÉRIFICATION DE LA TRANSITION SOUS LA POINTE ET DU SEUIL NARINAIRE (`docs/NOSE-VOLUME-BREAK.md`). Mesures sur le champ de distance (aucun rendu : < 1 s) ;
 * la lecture à l'image est donnée par les planches de `artefacts/nez-volume-transition/`. Bornes = choix de style calibrés sur ce moteur (14 familles, graine 102), pas des mesures sur des sujets réels.
 */
const STEP = 0.0025, SCAN = 0.0003;

/**
 * Hauteur y (U, vers le bas) du PROFIL du dessous de la columelle à la profondeur z : le plus bas du plan médian et des axes des deux crus médiaux.
 * Le seul plan médian est le fond de leur sillon, pas le contour que l'on voit de profil.
 */
function undersideY(F: NoseField, z: number): number {
  const x = F.anchors.columella[0].x, gap = F.anchors.cruraGap;
  let low = NaN;
  for (const dx of gap > 0 ? [-gap, 0, gap] : [0]) for (let y = F.box.y1; y >= F.box.y0; y -= SCAN) if (F.sdf(x + dx, y, z) < 0) { if (!(low >= y)) low = y; break; }
  return low;
}

/**
 * CREUX DE PROFIL sous la pointe (U) : sur la fenêtre de la cuvette (du bord avant sur sa longueur), écart maximal du dessous à la corde qui joint ses deux extrémités, le dessous passant AU-DESSUS de la corde
 * (une pente droite ou convexe donne 0 : c'est l'absence d'inflexion que l'ancien rendu avait).
 */
export function breakDepth(F: NoseField): number {
  const { z, length } = F.anchors.bowl, n = Math.round(length / STEP), ys: number[] = [];
  for (let i = 0; i <= n; i++) ys.push(undersideY(F, z - i * STEP));
  const y0 = ys[0]!, y1 = ys[n]!; let best = 0;
  for (let i = 1; i < n; i++) best = Math.max(best, y0 + ((y1 - y0) * i) / n - ys[i]!);
  return best;
}

/**
 * SAILLIE DU SEUIL (U) : de combien le volume descend sous le plan de l'ouverture (vers −d), AVEC le seuil moins SANS lui (`F0`, même nez à `sill` = 0), au plus saillant de neuf points de l'arc arrière
 * de chaque ouverture (de l'extrémité arrière du grand axe aux deux extrémités du petit axe, au rayon du centre du seuil) ; moyenne des deux narines. La différence isole le seuil : le plan de base
 * lui-même passe à ±0,001 U du plan de l'ouverture (arc du rebord). Un seul point (l'extrémité arrière) ne voyait rien sur le nez retroussé, dont l'ouverture regarde vers l'avant.
 */
export function sillLip(F: NoseField, F0: NoseField, offset: number): number {
  const low = (G: NoseField, n: NoseField['nostrils'][number], th: number): number => {
    const a = -(n.long + offset) * Math.cos(th), b = (n.short + offset) * Math.sin(th);
    const px = n.c.x + n.u.x * a + n.w.x * b, py = n.c.y + n.u.y * a + n.w.y * b, pz = n.c.z + n.u.z * a + n.w.z * b; let lo = -0.006;
    for (let t = -0.006; t <= 0.012; t += 0.0002) if (G.sdf(px - n.d.x * t, py - n.d.y * t, pz - n.d.z * t) < 0) lo = t;
    return lo;
  };
  const arc = [-90, -67.5, -45, -22.5, 0, 22.5, 45, 67.5, 90].map((d) => (d * Math.PI) / 180);
  return F.nostrils.reduce((sum, n, i) => sum + Math.max(...arc.map((th) => low(F, n, th) - low(F0, F0.nostrils[i]!, th))) / 2, 0);
}

/** Hauteur (y, vers le bas) du dessous du volume à la verticale de (x, z). */
function lowestY(F: NoseField, x: number, z: number): number {
  for (let y = F.box.y1; y >= F.box.y0; y -= SCAN) if (F.sdf(x, y, z) < 0) return y;
  return NaN;
}

/** Écart latéral minimal (U) au plan de la columelle où l'on mesure le couloir, et marge au-delà d'une columelle large (sinon la mesure tombait sur la pente). */
const LANE = 0.015, LANE_CLEAR = 0.006;
/**
 * SAILLIE DE LA COLUMELLE (U) : de combien elle pend sous le couloir narinaire, du côté le moins marqué, à l'avant des narines. Nulle ou négative, la columelle
 * est noyée dans le plan de base : ni raccord pointe-columelle, ni raccord columelle-septum, et rien à lire de profil.
 */
export function columellaShow(F: NoseField): number {
  const [, mid] = F.anchors.columella, z = mid.z + 0.008, col = undersideY(F, z);
  return Math.min(...([-1, 1] as const).map((s) => col - lowestY(F, mid.x + s * Math.max(LANE, F.anchors.columellaHalf + LANE_CLEAR), z)));
}

/** CONTACT AILE-JOUE (U) : à l'arrière de chaque aile, plus grande hauteur au-dessus de la peau où la matière commence (un jour sous l'aile la ferait flotter). */
export function alaCheekGap(F: NoseField): number {
  return Math.max(...F.anchors.folds.map((g) => {
    const x = F.anchors.tip.x + g.side * (Math.abs(g.c.x - F.anchors.tip.x)), y = g.c.y, skin = F.face(x, y);
    for (let h = 0.0005; h <= 0.02; h += SCAN) if (F.sdf(x, y, skin + h) < 0) return h;
    return 0.02;
  }));
}

export interface TransitionFacts { /** Saillie de la columelle sous les couloirs et jour entre aile et joue (U). */ readonly show: number; readonly cheekGap: number; readonly depth: number; /** Creux commandé (U) : le levier, plafonné à une part de la hauteur du lobule. */ readonly commanded: number; readonly lobeHeight: number; readonly lip: number; readonly infratip: number; readonly sill: number }
export function transitionFacts(s: HeadTurnSpec): TransitionFacts {
  const F = noseVolume(s).field, r = s.nose.regions!, D = r.volume!, v = D.v;
  return { show: columellaShow(F), cheekGap: alaCheekGap(F), depth: breakDepth(F), commanded: F.anchors.bowl.depth, lobeHeight: F.anchors.tipRy, lip: v.sill > 0 ? sillLip(F, noseField(s, r, { ...D, v: { ...v, sill: 0 } }), sillOffset(D.rim, SILL_R * v.sill)) : 0, infratip: v.infratip, sill: v.sill };
}

/** Bornes calibrées sur les 14 familles (graine 102) : saillie mesurée 0,011 à 0,021 U, jour 0,0005 U. */
const SHOW_MIN = 0.006, CHEEK_GAP_MAX = 0.002;
export const noseVolumeTransition = (s: HeadTurnSpec): Check[] => transitionChecks(transitionFacts(s));

/** Règles sur des mesures données (pures) : les tests y injectent un défaut (levier commandé ≠ levier mesuré). */
export function transitionChecks(f: TransitionFacts): Check[] {
  const G = 'geometry' as const, A = 'anatomy' as const, EPS = 0.0015;
  return [
    check(A, 'vol.nose.columella-show', 'Saillie de la columelle sous les couloirs narinaires (U) : raccords pointe-columelle et columelle-septum', f.show, SHOW_MIN, 0.035),
    check(G, 'vol.nose.ala-cheek', 'Contact aile-joue : hauteur au-dessus de la peau où commence la matière à l’arrière de l’aile (U)', f.cheekGap, 0, CHEEK_GAP_MAX),
    check(G, 'vol.nose.infratip-depth', 'Cassure sous la pointe : creux de profil mesuré ÷ creux commandé (marge 0,0015 U : à 0, aucune inflexion)', (f.depth + EPS) / (f.commanded + EPS), 0.6, 2.3),
    check(A, 'vol.nose.infratip-bite', 'Cassure sous la pointe : creux ÷ hauteur du lobule (une cassure, pas une morsure)', f.depth / f.lobeHeight, 0, 0.35),
    check(G, 'vol.nose.sill-lip', 'Seuil narinaire : saillie mesurée ÷ saillie commandée (marge 0,0008 U)', (f.lip + 0.0008) / (1.25 * SILL_R * f.sill + 0.0008), 0.3, 2.5),
  ];
}
