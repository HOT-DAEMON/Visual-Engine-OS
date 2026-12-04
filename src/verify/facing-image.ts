/**
 * Itération 19 : contrôle d'orientation de la tête SUR L'IMAGE (l'itération 18 contrôlait seulement les deux matrices de rotation, `facing.ts`). Sur la couche tête seule, on mesure de quel côté de la silhouette se trouve le VISAGE :
 * décalage horizontal, en hauteurs de tête et signé par le sens de l'avant du corps (sin du lacet), du centre des pixels de peau (ΔE76 < 14 de la couleur de l'hôte) par rapport au centre de la silhouette de la tête ; et, quand il en reste, des pixels de sclérotique
 * (R, G > 225, B > 215). Mesuré (scripts/body-19/orientation-probe.ts, hôte 3, adultMale) : orientation corrigée +0,066 h (45°), +0,185 (90°), +0,239 (135°) ; ancienne −0,113, −0,212, −0,138. La sclérotique n'existe plus à 135° (visage tourné de plus de 90°).
 * Limite : à 135° le contrôle repose sur la peau seule (visage, oreille, nuque) ; une tête chauve, coiffée en arrière ou à barbe très foncée peut déplacer ce centre.
 */
import { labOf, type Box } from './skin-tint';
import type { Raster } from './neck-top';

export const FACING_IMAGE_MIN_H = 0.05;
export const FACING_IMAGE_SKIN_DE = 14;
export interface FacingImageMeasure { readonly skinPx: number; readonly skinOffsetH: number | null; readonly scleraPx: number; readonly scleraOffsetH: number | null }
export interface FacingImageCheck { readonly id: string; readonly layer: 'geometry' | 'anatomy' | 'style'; readonly ok: boolean; /** `inconclusive` : aucun détecteur ne discrimine (peau de l'hôte confondue avec la tête entière, sclérotique cachée) ; `ok` vaut alors false. */ readonly status: 'ok' | 'fail' | 'inconclusive'; readonly detail: string }
export const FACING_IMAGE_SKIN_SIGNIFICANT_H = 0.02;
/** `head` : raster de la tête seule sur fond uni `bg` ; `hPx` : hauteur de tête en pixels ; `bodyYawDeg` : lacet du corps (le sens de l'avant du corps est sin du lacet) ; `box` : rangées/colonnes à analyser (défaut : tout). */
export function facingImageMeasure(head: Raster, bg: readonly [number, number, number], skin: readonly [number, number, number], hPx: number, bodyYawDeg: number, box?: Box): FacingImageMeasure {
  const sk = labOf(skin), sgn = Math.sin((bodyYawDeg * Math.PI) / 180) >= 0 ? 1 : -1, b = box ?? { x0: 0, y0: 0, x1: head.w, y1: head.h };
  let n = 0, sx = 0, ns = 0, ss = 0, nk = 0, kk = 0;
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) {
    const i = (y * head.w + x) * 4, R = head.rgba[i]!, G = head.rgba[i + 1]!, B = head.rgba[i + 2]!;
    if (Math.abs(R - bg[0]) + Math.abs(G - bg[1]) + Math.abs(B - bg[2]) < 12) continue;
    n++; sx += x;
    if (R > 225 && G > 225 && B > 215) { ns++; ss += x; }
    const l = labOf([R, G, B]); if (Math.hypot(l[0] - sk[0], l[1] - sk[1], l[2] - sk[2]) < FACING_IMAGE_SKIN_DE) { nk++; kk += x; }
  }
  const c = n ? sx / n : 0;
  return { skinPx: nk, skinOffsetH: nk >= 200 ? (sgn * (kk / nk - c)) / hPx : null, scleraPx: ns, scleraOffsetH: ns >= 20 ? (sgn * (ss / ns - c)) / hPx : null };
}
/**
 * Sans sens horizontal (face, dos : |sin| < 0,2) le contrôle ne dit rien et passe. Sinon : la mesure PRINCIPALE est la sclérotique quand elle est visible (45°, 90°), la peau sinon (135°) ; elle doit valoir au moins `FACING_IMAGE_MIN_H` du côté de l'avant du corps,
 * et le décalage de la peau, quand il est significatif (≥ 0,02 h), doit être du bon côté (> 0) ; sans mesure principale le contrôle est NON CONCLUANT (hôte 42, peau claire : décalage −0,003 / +0,003, sclérotique à 90° sous le seuil). Raison : hôte 11 à 45°, la peau ne donne que +0,046 h (corrigé) contre −0,047 (ancien), alors que la sclérotique donne +0,092 contre −0,133 ; à 135° la peau donne +0,144 et −0,146.
 */
export function verifyFacingImage(m: FacingImageMeasure, bodyYawDeg: number): FacingImageCheck {
  const flat = Math.abs(Math.sin((bodyYawDeg * Math.PI) / 180)) < 0.2, sig = m.skinOffsetH !== null && Math.abs(m.skinOffsetH) >= FACING_IMAGE_SKIN_SIGNIFICANT_H, main = m.scleraOffsetH ?? (sig ? m.skinOffsetH : null);
  const status: FacingImageCheck['status'] = flat ? 'ok' : main === null ? 'inconclusive' : main >= FACING_IMAGE_MIN_H && (!sig || m.skinOffsetH! > 0) ? 'ok' : 'fail';
  return { id: 'facing.geo.image', layer: 'geometry', ok: status === 'ok', status, detail: `peau ${m.skinOffsetH === null ? 'n/d' : m.skinOffsetH.toFixed(3)} h, sclérotique ${m.scleraOffsetH === null ? 'absente' : m.scleraOffsetH.toFixed(3)} h du côté de l'avant du corps (mesure principale ≥ ${FACING_IMAGE_MIN_H} h ; peau comptée si |décalage| ≥ ${FACING_IMAGE_SKIN_SIGNIFICANT_H} h et alors > 0 ; lacet ${bodyYawDeg}° ; ${status})` };
}
