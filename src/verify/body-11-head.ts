import type { VCheck } from './volume';

type Img = { w: number; h: number; rgba: Uint8ClampedArray };
const chk = (id: string, layer: VCheck['layer'], ok: boolean, detail: string): VCheck => ({ id, layer, ok, detail });
export interface BackFigureProbe { readonly img: Img; readonly bg: readonly [number, number, number]; readonly pxPerUnit: number; readonly originY: number; readonly clipY: number; readonly cx: number }

const isFg = (p: BackFigureProbe, x: number, y: number): boolean => { const i = 4 * (y * p.img.w + x), d = p.img.rgba; return Math.abs(d[i]! - p.bg[0]) + Math.abs(d[i + 1]! - p.bg[1]) + Math.abs(d[i + 2]! - p.bg[2]) > 30; };
/** Étendue horizontale (px) des pixels du sujet sur la ligne y : [gauche, droite] ou null. */
function rowSpan(p: BackFigureProbe, y: number): [number, number] | null { let a = -1, b = -1; for (let x = 0; x < p.img.w; x++) if (isFg(p, x, y)) { if (a < 0) a = x; b = x; } return a < 0 ? null : [a, b]; }
const rowOf = (p: BackFigureProbe, yScene: number): number => Math.round((yScene - p.originY) * p.pxPerUnit);
const lumAt = (p: BackFigureProbe, x: number, y: number): number => { const i = 4 * (y * p.img.w + x), d = p.img.rgba; return 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!; };

/**
 * Couche de vérification de la TÊTE DE DOS (itération 11), sur la figure rendue (tête 3D de lacet 180° + corps de dos), trois couches :
 *  – géométrie : l'axe de la tête et l'axe du cou coïncident (|écart| ≤ 2 % de la largeur de tête) ; largeur de tête / largeur d'épaules (maximum de largeur sur les 150 unités sous la coupe) entre 0,30 et 0,70. Valeurs mesurées : 0,34 (veryMuscular) à 0,45 (adultFemale, teenFemale), 0,49 (child, elderFemale), 0,57 (toddler), 0,65 (baby) ; l'anthropométrie réelle donne ≈ 0,33–0,40 chez l'adulte, ≈ 0,6–0,7 chez le nourrisson : borne de bon sens, PAS un calage anthropométrique (la tête hôte est la même pour tous les archétypes) ;
 *  – anatomie : la largeur du cou juste sous la coupe vaut 0,30–0,75 × la largeur de tête (le cou humain mesure environ la moitié du crâne vu de dos ; borne large car la tête 2D hôte est stylisée) ;
 *  – style : le raccord nuque/cou (écart de luminance moyen de part et d'autre de la coupe, sur la largeur du cou) reste ≤ SEAM_MAX : ce raccord est une rupture de rendu connue (nuque cel de la tête 3D / cou ombré du corps), elle est mesurée et plafonnée, pas cachée.
 */
export const SEAM_MAX = 95;
export function headBackChecks(p: BackFigureProbe): VCheck[] {
  const out: VCheck[] = [], rc = rowOf(p, p.clipY), headRows: number[] = [];
  for (let y = 0; y < rc - 2; y++) if (rowSpan(p, y)) headRows.push(y);
  const wOf = (y: number): number => { const s = rowSpan(p, y); return s ? s[1] - s[0] + 1 : 0; };
  const headW = Math.max(...headRows.map(wOf)), headMid = headRows[Math.floor(headRows.length / 2)]!, hs = rowSpan(p, headMid)!, headCx = (hs[0] + hs[1]) / 2;
  const neckY = rc + Math.round(0.02 * p.pxPerUnit * 100), ns = rowSpan(p, neckY), neckW = ns ? ns[1] - ns[0] + 1 : 0, neckCx = ns ? (ns[0] + ns[1]) / 2 : headCx;
  let shW = 0; for (let y = rc + Math.round(4 * p.pxPerUnit); y < rc + Math.round(150 * p.pxPerUnit) && y < p.img.h; y++) shW = Math.max(shW, wOf(y));
  const dx = Math.abs(headCx - neckCx) / headW;
  out.push(chk('head.geo.axis-aligned', 'geometry', dx <= 0.02, `axe tête ${headCx.toFixed(1)} px · axe cou ${neckCx.toFixed(1)} px : écart ${(100 * dx).toFixed(2)} % de la largeur de tête (≤ 2 %)`));
  const rs = headW / shW;
  out.push(chk('head.geo.head-vs-shoulders', 'geometry', rs >= 0.3 && rs <= 0.7, `largeur de tête ${headW} px · épaules ${shW} px : rapport ${rs.toFixed(2)} (0,30–0,70)`));
  const r = neckW / headW;
  out.push(chk('head.ana.neck-to-head-width', 'anatomy', r >= 0.3 && r <= 0.75, `cou ${neckW} px / tête ${headW} px = ${r.toFixed(2)} (0,30–0,75)`));
  let sum = 0, n = 0; if (ns) for (let x = ns[0] + 4; x < ns[1] - 4; x++) { sum += Math.abs(lumAt(p, x, rc - 3) - lumAt(p, x, rc + 3)); n++; }
  const seam = n ? sum / n : 255;
  out.push(chk('head.sty.nape-seam', 'style', seam <= SEAM_MAX, `écart de luminance moyen au raccord nuque/cou : ${seam.toFixed(1)}/255 (≤ ${SEAM_MAX}) ; la rupture de rendu cel/ombré est connue et plafonnée`));
  return out;
}
