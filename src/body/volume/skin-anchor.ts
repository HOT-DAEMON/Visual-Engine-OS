import { parseHex } from '../../core/color';
import { shaderOf, tonesOf, type LightModel, type ShadeOut } from '../../relief/model';
import { hexOf } from '../../relief/oklab';

/**
 * ANCRAGE DE LA PEAU (itération 16). La tête 3D affiche la couleur de base de l'hôte telle quelle (médiane du visage = `material.color`), alors que l'ombrage du corps part d'un
 * albédo éclairci de 38 % vers la lumière de la palette : sur une surface tournée vers la caméra, le corps sort 15–25 ΔE76 plus clair que le visage (hôte 3 : visage (168, 103, 88),
 * cou du corps (196, 153, 142)). `anchoredAlbedo` cherche l'albédo pour lequel une surface de FACE (normale vers l'observateur, ni ombre portée ni occlusion) rend EXACTEMENT
 * la couleur de base : l'ombrage reste celui du modèle de lumière, seul le niveau moyen est recalé. Quelques itérations suffisent (le seul terme non linéaire est la lumière de contour / le reflet).
 */
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
/** Couleur rendue (0–255, canaux non arrondis) d'une surface de face d'albédo `alb` : même formule que `paintInto` de `shade-pixels.ts`, normale (0, 0, 1), cast 0, occlusion 0. */
export function frontalColor(M: LightModel, alb: readonly number[]): [number, number, number] {
  const T = tonesOf(hexOf(alb), M), so: ShadeOut = { lit: 0, core: 0, rim: 0, spec: 0 }, rc = parseHex(M.rimColor), lc = parseHex(M.color);
  shaderOf(M)(0, 0, 1, 0, 0, 1, so);
  const out: [number, number, number] = [0, 0, 0], lit = clamp(so.lit, 0, 1);
  for (let ch = 0; ch < 3; ch++) {
    let m = T.shadowMul[ch]! + (T.lightMul[ch]! - T.shadowMul[ch]!) * lit; m += (T.coreMul[ch]! - m) * so.core;
    const v = alb[ch]! * m, ra = Math.min(1, so.rim * 0.9), sa = Math.min(1, so.spec * 0.5);
    out[ch] = v + (255 - v) * (ra * (rc[ch]! / 255) + sa * (lc[ch]! / 255));
  }
  return out;
}
/** Albédo qui rend `target` sur une surface de face. `iterations` = 6 : l'erreur résiduelle est sous 0,5 / 255 (test `body-16`). Borné à [1, 255] par canal. */
export function anchoredAlbedo(M: LightModel, alb0: readonly number[], target: readonly number[], iterations = 6): number[] {
  let alb = alb0.slice();
  for (let k = 0; k < iterations; k++) { const f = frontalColor(M, alb); alb = alb.map((v, ch) => clamp(v * (target[ch]! / Math.max(1, f[ch]!)), 1, 255)); }
  return alb;
}
