import { foldDepth } from '../face/jaw/chin-forms';
import { chinShape } from '../face/jaw/structure';
import { bipolar, dorsumRelief, HUMP_CONVEX_SHARE, irregularWave } from '../face/nose/morph';
import type { FaceParams } from '../schema';
import type { Frame } from './frame';
import type { CPoint, SkullParams } from './types';

/** Part minimale de l'avancée de la corde nasion → supra-pointe gardée sous une bosse (1 = dos droit, 0 = plateau vertical). Choix de dessin. */
export const DESCENT_KEEP = 0.5;
/** Montée maximale du relief au-dessus de la corde, en multiples de l'avancée de la corde (le versant haut d'une bosse). Choix de dessin. */
export const ASCENT_MAX = 0.9;

/**
 * PROFIL DE LA FACE (peau), du glabelle au menton : nez (racine, dorsum droit / concave / convexe, rupture supra-pointe, pointe, columelle, sous-nasal),
 * philtrum, lèvres (vermillon, labrale, stomion), sillon mentolabial, pogonion, bas du menton. Tous les x viennent de `Frame` (ligne E respectée),
 * tous les y des repères du visage de face. L'acuité `s` marque les angles vifs (racine du nez, sous-nasal, stomion, sillon).
 */
export function facePoints(face: FaceParams, sk: SkullParams, fr: Frame): CPoint[] {
  const { H, f, x } = fr;
  const y = (k: keyof Frame['f']): number => f[k] * H;
  const N = { x: x.nasion, y: y('nasion') };
  const tipY = y('tip');
  const rt = face.nose.tip.roundness;
  const m = face.nose.morph;
  const lobule = bipolar(m.tip.size, 0.55, 1.9);   // à 0,7 … 1,5, petite et grande pointes donnaient presque la même silhouette de profil
  const S = { x: x.tip - (0.022 + 0.008 * rt) * H * lobule - 0.012 * H * m.tip.supratip, y: tipY - 0.02 * H * lobule };
  const dx = S.x - N.x, dy = S.y - N.y;
  const len = Math.hypot(dx, dy) || 1;
  const nrm = { x: dy / len, y: -dx / len };
  const rounded = face.nose.volume !== undefined;   // lois anti-marche : nez volumétrique seul, les profils historiques ne changent pas d'un pixel
  const shape = face.nose.dorsum.shape;
  const c = face.nose.dorsum.curvature;
  // Écart du dorsum à la corde nasion → supra-pointe (px) : concave = creux, convexe = bosse ; sin(πt) s'annule aux deux bouts (raccord garanti).
  const off = (t: number): number => (shape === 'concave' ? -0.014 * H * c : shape === 'convex' ? 0.018 * H * c * (1 + 0.4 * Math.sin(Math.PI * t * 0.8)) * (1 - (rounded ? HUMP_CONVEX_SHARE * Math.min(1, Math.max(0, m.bridge.hump)) : 0)) : 0) * Math.sin(Math.PI * t);
  // Relief et irrégularités de `nose.morph.bridge` : mêmes lois que la vue de face (`face/nose/morph.ts`).
  const bump = (t: number): number => H * (0.027 * dorsumRelief(t, m.bridge, rounded) + 0.007 * m.bridge.irregular * irregularWave(t));
  // PAS DE MARCHE sur un dos bossu : la bosse monte d'au plus `ASCENT_MAX` fois l'avancée de la corde en plus d'elle, et sous elle le profil en garde au
  // moins `DESCENT_KEEP`. Sinon (bosse haute et courte, racine creusée, cartilage creux cumulés) il montait à angle droit puis descendait à la verticale.
  // Le relief est réduit d'un seul facteur (forme conservée, continu en tous les paramètres) ; un dos sans bosse (creux, tremplin) n'est pas touché.
  let fit = 1;
  if (rounded && m.bridge.hump > 0) {
    let fall = 0, rise = 0;
    for (let t = 0.04; t < 0.72; t += 0.02) {
      const slope = (off(t + 0.02) + bump(t + 0.02) - off(t) - bump(t)) / 0.02 * Math.abs(nrm.x);
      fall = Math.max(fall, -slope); rise = Math.max(rise, slope);
    }
    fit = Math.min(1, fall > 0 ? ((1 - DESCENT_KEEP) * Math.abs(dx)) / fall : 1, rise > 0 ? (ASCENT_MAX * Math.abs(dx)) / rise : 1);
    fit = 1 - (1 - fit) * Math.min(1, 2 * m.bridge.hump);   // fondu : la réduction naît avec la bosse, sans saut à hump = 0
  }
  const dorsum = (t: number, id?: string): CPoint => { const o = (off(t) + bump(t)) * fit; return { x: N.x + dx * t + nrm.x * o, y: N.y + dy * t + nrm.y * o, ...(id ? { id } : {}) }; };
  // Trois points suffisent à une courbe en demi-sinusoïde ; un relief localisé demande un échantillonnage plus serré.
  // Le relief cartilagineux culmine à 0,78 et un relief court (`humpSpan` < 0) passe entre des points espacés de 0,12 : échantillons ajoutés dans ces seuls cas.
  const mid = m.bridge.cartilage !== 0 || (m.bridge.hump !== 0 && m.bridge.humpSpan < 0) ? [0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9]
    : m.bridge.hump !== 0 || m.bridge.irregular !== 0 ? [0.34, 0.46, 0.58, 0.7, 0.82] : [0.5, 0.78];
  const rot = face.nose.tip.rotation;
  const tipFront: CPoint = { x: x.tip - 0.004 * H, y: tipY + (0.012 + 0.006 * rt) * H * lobule };
  const tipUnder: CPoint = { x: x.tip - (0.02 + 0.012 * rt) * H * lobule, y: tipY + (0.026 + 0.01 * rt - 0.012 * rot) * H * lobule + 0.01 * H * m.tip.droop };
  const sub: CPoint = { x: x.sub, y: y('sub'), s: 0.55, id: 'subnasale' };
  const col: CPoint = { x: (tipUnder.x + sub.x) / 2 + 0.006 * H, y: (tipUnder.y + sub.y) / 2 };
  const lipTopY = y('lsTop');
  // Menton sculpté de profil : la forme décide de l'angle du bas (carré : front vertical ; pointu : fuyant sous le pogonion), la galoche remonte la
  // pointe, et le tissu sous-mentonnier dessine un pli puis une poche entre le menton et la gorge.
  const sculpted = face.chin.finish === 'sculpted';
  const shapeC = chinShape(face);
  const square = sculpted ? Math.max(0, (shapeC.flat - 0.55) / 0.35) * (1 - shapeC.pointedness) : 0;
  const galoche = sculpted ? Math.max(0, face.chin.projection - 0.65) / 0.35 : 0;
  const mentonX = x.menton + (sculpted ? (0.024 * square - 0.012 * shapeC.pointedness + 0.012 * galoche) * H : 0);
  const chain: CPoint[] = [
    { x: x.glabella + 0.008 * H * sk.browRidge, y: y('glabella'), id: 'glabella' },
    { x: N.x, y: N.y, s: 0.2, id: 'nasion' },
    dorsum(0.22, 'rhinion'), ...mid.map((t) => dorsum(t)),
    { ...S, id: 'supratip' },
    { x: x.tip, y: tipY, id: 'pronasale' },
    tipFront, tipUnder, col, sub,
    { x: x.sub + 0.35 * (x.ls - x.sub) - 0.003 * H, y: sub.y + 0.45 * (lipTopY - sub.y), id: 'philtrum' },
    { x: x.ls - 0.007 * H, y: lipTopY, s: 0.3, id: 'vermilionSup' },
    { x: x.ls, y: y('ls'), id: 'labraleSup' },
    { x: x.stomion, y: y('stomion'), s: 0.75, id: 'stomion' },
    { x: x.li, y: y('li'), id: 'labraleInf' },
    { x: x.li - 0.008 * H, y: y('liBot'), s: 0.2, id: 'vermilionInf' },
    { x: x.sulcus, y: y('sulcus'), s: 0.3, id: 'sublabiale' },
    { x: x.pogonion, y: y('pogonion'), id: 'pogonion' },
    { x: x.pogonion - (0.012 - 0.008 * square - 0.014 * galoche) * H, y: y('pogonion') + (0.62 - 0.18 * galoche) * (H - y('pogonion')) },
    { x: mentonX, y: H, id: 'menton' },
  ];
  // Pli sous-mentonnier : une entaille nette juste derrière la pointe, avant la poche de chair dessinée par la face antérieure du cou.
  // Elle naît avec le pli (acuité et profondeur proportionnelles) : aucun cran à l'apparition du double menton.
  const pouch = sculpted ? foldDepth(face, H) : 0;
  if (pouch > 0) {
    // Posé SUR la pente du dessous du menton (angle cervico-mentonnier), puis remonté de la part du pli : entaille nulle quand la poche est nulle.
    const slope = Math.tan((Math.max(5, Math.min(40, face.neck.cervicomentalDeg - 90)) * Math.PI) / 180);
    chain.push({ x: mentonX - 0.045 * H, y: H + 0.045 * H * slope - Math.min(0.7 * pouch, 0.022 * H), s: Math.min(0.55, pouch / (0.05 * H)), id: 'submentalCrease' });
  }
  return chain;
}
