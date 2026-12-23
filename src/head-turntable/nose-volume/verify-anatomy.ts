import { check, type Check } from '../verify-types';
import type { HeadTurnSpec } from '../types';
import { noseVolume } from './mesh';
import type { NoseField } from './sdf';

/**
 * COUCHE DE VÉRIFICATION DE LA CHARPENTE (`docs/NOSE-ANATOMY.md`) : les trois défauts que l'aplat des vues stylisées masquait, mesurés sur le champ seul (aucun rendu).
 * Bornes = choix de style, calibrés sur les 14 familles (valeurs avant / après dans le document).
 */
/** Profondeur z de la face avant du champ à (x, y) : balayage puis bissection. `NaN` si le rayon ne touche rien. */
export function frontZ(F: Pick<NoseField, 'sdf' | 'box'>, x: number, y: number): number {
  for (let z = F.box.z1; z > F.box.z0; z -= 0.0015) if (F.sdf(x, y, z) < 0) {
    let lo = z, hi = z + 0.0015;
    for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (F.sdf(x, y, m) < 0) lo = m; else hi = m; }
    return lo;
  }
  return NaN;
}

/** PUITS POINTE–AILE : plus forte pente de la coupe transversale (chute de profondeur ÷ pas latéral) entre la pointe et les 3/4 du chemin vers le centre de chaque aile. */
export function tipAlaSlope(F: NoseField): number {
  const A = F.anchors, y = A.tip.y - 0.2 * A.tipRy; let worst = 0;
  for (const w of A.wings) {
    const step = ((w.c.x - A.tip.x) * 0.75) / 9; let prev = frontZ(F, A.tip.x, y);
    for (let i = 1; i <= 9; i++) { const z = frontZ(F, A.tip.x + step * i, y); worst = Math.max(worst, (prev - z) / Math.abs(step)); prev = z; }
  }
  return worst;
}

/** MARCHE DE LA POINTE : plus grand saut de pente du profil médian à la hauteur de la pointe (pas `SEAM_STEP`, latéralement au lobule compris). */
const SEAM_STEP = 0.001, CLEFT_SKIP = 0.1;
export function tipSeam(F: NoseField): number {
  const A = F.anchors; let worst = 0;
  // un sillon de dômes commandé (`cleft`) EST une cassure de pente au plan médian : on ne mesure alors que de part et d'autre (le défaut visé s'y voyait aussi : 4,65 contre 0,28)
  for (const dx of A.cleft > CLEFT_SKIP ? [0.4, -0.4] : [0, 0.4, -0.4]) {
    const x = A.tip.x + dx * A.tipHalf, z = [-3, -2, -1, 0, 1, 2, 3].map((i) => frontZ(F, x, A.tip.y + i * SEAM_STEP));
    const slope = z.slice(1).map((v, i) => (v - z[i]!) / SEAM_STEP);
    for (let i = 1; i < slope.length; i++) worst = Math.max(worst, Math.abs(slope[i]! - slope[i - 1]!));
  }
  return worst;
}

/**
 * COLUMELLE SOUS LE PLANCHER : de combien son dessous, à mi-longueur, passe sous le plan de la base (U). Volume plein : les narines ne comptent pas.
 * Invariant seulement : la règle voit une columelle noyée ou disparue, pas la qualité de ses deux crus (jugée à l'œil, `docs/NOSE-ANATOMY.md`).
 */
export function columellaDrop(F: NoseField): number {
  const [, m] = F.anchors.columella;
  let low = -Infinity;
  for (const x of [m.x - 0.004, m.x, m.x + 0.004]) for (let y = m.y + 0.04; y > m.y - 0.03; y -= 0.0004) if (F.body(x, y, m.z) < 0) { low = Math.max(low, y); break; }
  return low - F.floor(m.z);
}

export const TIP_ALA_MAX = 12, TIP_SEAM_MAX = 0.25, COLUMELLA_MIN = 0.002;
/**
 * Une pointe EFFILÉE (exposant du lobule sous 1,5, `morph.tip.point`) a un angle commandé à son sommet : la borne de marche monte d'autant (0,32 à l'exposant minimal 1,15).
 * Le défaut qu'elle traque restait très au-dessus (0,80 sur cette même pointe avant correction).
 */
export const tipSeamMax = (exp: number): number => TIP_SEAM_MAX + 0.2 * Math.max(0, 1.5 - exp);

/**
 * DÉBORDEMENT DE LA BOÎTE : sommets visibles (au-dessus de la joue) posés sur une paroi latérale du champ. Un congé trop large y laissait des
 * plaques rectangulaires pendantes (rencontré lors d’un essai de congé nez-visage élargi) : ni les trous ni la variété ne les voient.
 */
export const WALL_BAND = 0.0045, WALL_RISE = 0.002;
export function boxClipped(P: readonly { readonly x: number; readonly y: number; readonly z: number }[], F: Pick<NoseField, 'box' | 'face'>): number {
  return P.filter((p) => Math.abs(p.x) >= F.box.x1 - WALL_BAND && p.z - F.face(p.x, p.y) > WALL_RISE).length;
}

export function noseVolumeFrame(s: HeadTurnSpec): Check[] {
  const { field: F, mesh } = noseVolume(s);
  return [
    check('anatomy', 'vol.nose.tip-ala', 'Pointe et aile reliées : plus forte pente de la coupe entre elles (un puits = chute raide)', tipAlaSlope(F), 0, TIP_ALA_MAX),
    check('geometry', 'vol.nose.tip-seam', 'Aucune marche en travers de la pointe : plus grand saut de pente du profil à sa hauteur', tipSeam(F), 0, tipSeamMax(F.anchors.tipExp)),
    check('geometry', 'vol.nose.box-clip', 'Aucune surface visible tranchée par la boîte du champ (sommets)', boxClipped(mesh.P, F), 0, 0),
    check('anatomy', 'vol.nose.columella-relief', 'La columelle passe sous le plancher de la base (U)', columellaDrop(F), COLUMELLA_MIN, 0.03),
  ];
}
