/**
 * Itération 19 : critère d'ALIGNEMENT TÊTE / COU sur l'image de profil (l'itération 18 laissait « la continuité tête – cou – épaule » sans critère image ; `neck-top` ne voit pas une tête décalée de 0,2 h sans le cou, `tests/body-17.test.ts`).
 * Mesure : distance horizontale, en hauteurs de tête et signée vers l'avant du corps, entre le bas du menton (point extrême du côté du visage de la dernière rangée de la couche tête seule) et le bord avant de la silhouette du CORPS à 0,06 – 0,12 h sous le menton (gorge).
 * Mesuré (scripts/body-19/chin-throat-probe.ts, recul `auto`) : 0,075 à 0,147 h sur les 13 archétypes de l'hôte 3, 0,081 à 0,147 h sur `adultMale` et `child` des hôtes 11 et 42 (les autres archétypes de ces deux hôtes ne sont pas mesurés). Contrôles (adultMale, hôte 3) : tête reculée de 0,25 h → −0,167 ; avancée de 0,25 h → +0,374 ; à l'aplomb (`plumb`) → 0,003 ; avance de tête marquée (écart oreille – acromion 0,25 h) → 0,219.
 * Plage retenue [0,03 ; 0,30] : empirique, large pour accepter l'avance de tête, étroite pour refuser une tête derrière la ligne de la gorge ou plus de 0,30 h devant. LIMITE : une tête avancée de 0,1 h SANS le cou (≈ +0,2) passe : elle ne se distingue pas d'une avance de tête voulue. Valable de profil seulement (|sin lacet| ≥ 0,85, 60° à 120°) ; ailleurs : non concluant.
 */
import type { Raster } from './neck-top';

export const HEAD_NECK_ALIGN_MIN_H = 0.03;
export const HEAD_NECK_ALIGN_MAX_H = 0.3;
export const HEAD_NECK_ALIGN_MIN_SIN = 0.85;
export interface HeadNeckAlignMeasure { readonly chinRow: number; readonly offsetH: number | null }
export interface HeadNeckAlignCheck { readonly id: string; readonly layer: 'geometry' | 'anatomy' | 'style'; readonly ok: boolean; readonly status: 'ok' | 'fail' | 'inconclusive'; readonly detail: string }
const fg = (r: Raster, bg: readonly [number, number, number], x: number, y: number): boolean => { const i = (y * r.w + x) * 4; return Math.abs(r.rgba[i]! - bg[0]) + Math.abs(r.rgba[i + 1]! - bg[1]) + Math.abs(r.rgba[i + 2]! - bg[2]) >= 12; };
/** Bord du côté de l'avant du corps (`sgn` = +1 : l'avant est à droite) de la rangée `y`, −1 si la rangée est vide. */
const frontEdge = (r: Raster, bg: readonly [number, number, number], y: number, sgn: number): number => { for (let x = 0; x < r.w; x++) { const xx = sgn > 0 ? r.w - 1 - x : x; if (fg(r, bg, xx, y)) return xx; } return -1; };
/** `head` : couche tête seule (sans cou de la tête, sans découpage) ; `body` : corps seul ; mêmes dimensions, fond uni `bg` ; `hPx` : hauteur de tête en pixels. */
export function headNeckAlignMeasure(head: Raster, body: Raster, bg: readonly [number, number, number], hPx: number, bodyYawDeg: number): HeadNeckAlignMeasure {
  const sgn = Math.sin((bodyYawDeg * Math.PI) / 180) >= 0 ? 1 : -1;
  let chinRow = -1, chinX = 0;
  for (let y = head.h - 1; y >= 0 && chinRow < 0; y--) { const e = frontEdge(head, bg, y, sgn); if (e >= 0) { chinRow = y; chinX = e; } }
  if (chinRow < 0) return { chinRow, offsetH: null };
  const xs: number[] = [];
  for (let k = 0.06; k <= 0.121; k += 0.01) { const y = Math.round(chinRow + k * hPx); if (y >= body.h) continue; const e = frontEdge(body, bg, y, sgn); if (e >= 0) xs.push(e); }
  return xs.length < 3 ? { chinRow, offsetH: null } : { chinRow, offsetH: (sgn * (chinX - xs.reduce((a, b) => a + b, 0) / xs.length)) / hPx };
}
export function verifyHeadNeckAlignment(m: HeadNeckAlignMeasure, bodyYawDeg: number): HeadNeckAlignCheck {
  const inconclusive = Math.abs(Math.sin((bodyYawDeg * Math.PI) / 180)) < HEAD_NECK_ALIGN_MIN_SIN || m.offsetH === null, ok = !inconclusive && m.offsetH! >= HEAD_NECK_ALIGN_MIN_H && m.offsetH! <= HEAD_NECK_ALIGN_MAX_H;
  const status = inconclusive ? 'inconclusive' : ok ? 'ok' : 'fail';
  return { id: 'headneck.geo.align', layer: 'geometry', ok, status, detail: `menton ${m.offsetH === null ? 'n/d' : m.offsetH.toFixed(3)} h devant la gorge (plage [${HEAD_NECK_ALIGN_MIN_H} ; ${HEAD_NECK_ALIGN_MAX_H}] h, profil seulement, lacet ${bodyYawDeg}° ; ${status})` };
}
