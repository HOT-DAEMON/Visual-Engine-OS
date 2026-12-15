import type { ResolvedAppearance } from '../../appearance';
import { hexOf, labRgb, toLab, type Lab } from '../../relief/oklab';
import type { RibbonPalette } from '../ribbon-scene';
import { GRAY_HI, GRAY_LO } from './restitute';

/**
 * PALETTE « RICHE » (passe 34, opt-in : `hair.reference.colors = 'rich'`). Constat de la passe 33 : le blond / clair est « plus plat que le noir » et les pointes dorées virent au saumon / cuivre rouge.
 * Causes MESURÉES sur `resolveAppearance(…, { model: 'hair' })` (teintes en OKLab) : (1) la teinte d'ombre `ra.shadow` est tirée vers le bleu-violet (`SHADOW_HUE` = 250°, `appearance/resolve.ts`) et, pour une base chaude, le tirage passe par le rouge :
 * #c9a15a (80°) → ombre #833829 (33°) ; #f0d890 (92°) → ombre #cb4518 (37°), un orange-rouge saturé ; l'encre de l'ancienne palette en hérite (#88432d et #cd5529). (2) la plage ombre → lumière est étroite : de l'encre au gris 240, 0,30 de clarté sur #c9a15a et 0,32 sur #f0d890
 (cette palette : 0,55 et 0,50). L'ancienne palette (`hairPalette`) n'est pas touchée : elle sert au rejeu fidèle et ses octets sont figés (testés).
 * Ici, trois règles, toutes en OKLab (perceptuel) et toutes sur la couleur de base de l'apparence :
 *   1. OMBRE = même famille de teinte, plus profonde et plus saturée, glissant vers l'ambre (jamais vers le rose) ; la clarté descend à 0,50 × celle de la base (plancher 0,07). Première version (0,40 ; glissement ≤ 14° vers 48°) ÉCARTÉE, mesurée au rendu : une ombre de blond restait à la teinte du jaune (≈ 90° OKLab), et un jaune assombri est de l'OLIVE ; la cible est l'orange-brun (58°) et le glissement va jusqu'à 32°.
 *   2. LUMIÈRE = crème de la même famille (chroma réduite, teinte tirée vers le jaune), la clarté monte de 0,55 de l'écart au blanc ; la plage ombre → lumière garde au moins 0,34 d'écart de clarté (cheveux sombres : la texture ne s'écrase pas).
 *   3. La clarté est MONOTONE en gris (ordre des niveaux conservé : vérifié par `repr/verify.ts`), l'encre est l'ombre à 105 % (plus profonde que le ton le plus sombre, pas de noir pur sous un cheveu clair).
 * Statut : constantes DÉDUITES du rendu et de la référence 06 lue à l'œil (aucune mesure pixel de l'ombre propre des cheveux) ; tout est listé dans docs/HAIR-PASS34-DEPTH.md.
 */
export const RICH = { shadowL: 0.5, shadowFloor: 0.07, shadowChroma: 1.18, amber: 58, amberPull: 32, lightGain: 0.55, lightChroma: 0.95, chromaFloor: 0.065, neutral: 0.02, yellow: 95, yellowPull: 10, minSpread: 0.34, gamma: 0.62, inkDrop: 0.03 } as const;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const hueOf = (c: Lab): number => (Math.atan2(c.b, c.a) * 180) / Math.PI;
/** Lab de teinte `h` (°), chroma `C`, clarté `L`, chroma réduite jusqu'à tenir dans le gamut sRGB. */
function inGamut(L: number, C: number, hDeg: number): string {
  const h = (hDeg * Math.PI) / 180;
  for (let n = 0; n <= 12; n++) { const c = C * (1 - n / 12); const rgb = labRgb({ L, a: c * Math.cos(h), b: c * Math.sin(h) }); if (rgb.every((v) => v >= -0.5 && v <= 255.5) || n === 12) return hexOf(rgb.map((v) => Math.min(255, Math.max(0, v)))); }
  return '#000000';
}
/** Teinte tirée vers `to` d'au plus `pullDeg` degrés, par le CHEMIN LE PLUS COURT SIGNÉ mais borné (jamais de saut de 180° : c'est ce détour qui rosissait les ombres). `w` ∈ [0, 1]. */
const pull = (h: number, to: number, pullDeg: number, w: number): number => { const d = ((to - h + 540) % 360) - 180; return h + Math.max(-pullDeg, Math.min(pullDeg, d)) * w; };

/**
 * Courbe de clarté : L(g) = Ls + (Ll − Ls) · t^γ, t = position du gris dans [GRAY_LO, GRAY_HI]. γ < 1 RELÈVE les gris bas : les mèches de la famille ont un corps autour de 60 (t ≈ 0,14), ce qui, sans cela, les envoyait au fond de l'ombre
 * (première version à mélange linéaire ombre ↔ lumière, écartée : brun et noir rendus en noir pur, texture écrasée ; l'ancienne palette corrigeait déjà ce cas par `darkLift`). Monotone croissante en g par construction.
 */
export function richPalette(ra: ResolvedAppearance): RibbonPalette {
  const b = toLab(ra.base); const C0 = Math.hypot(b.a, b.b); const C = C0 > RICH.neutral ? Math.max(C0, RICH.chromaFloor) : C0; const h0 = hueOf(b);   // plancher de chroma des bases NON neutres : un brun foncé (C ≈ 0,05) restait un gris charbon à mi-clarté (constaté au rendu)
  const Ls = Math.max(RICH.shadowFloor, b.L * RICH.shadowL); const Ll = Math.min(0.97, Math.max(b.L + (1 - b.L) * RICH.lightGain, Ls + RICH.minSpread));
  const at = (L: number): string => {
    if (L <= b.L) { const w = clamp01((b.L - L) / Math.max(1e-6, b.L - Ls)); return inGamut(L, C * (1 + (RICH.shadowChroma - 1) * w), pull(h0, RICH.amber, RICH.amberPull, w)); }
    const w = clamp01((L - b.L) / Math.max(1e-6, Ll - b.L)); return inGamut(L, C * (1 + (RICH.lightChroma - 1) * w), pull(h0, RICH.yellow, RICH.yellowPull, w));
  };
  const memo = new Map<number, string>();
  const gray = (g: number): string => { const hit = memo.get(g); if (hit) return hit; const t = clamp01((g - GRAY_LO) / (GRAY_HI - GRAY_LO)); const c = at(Ls + (Ll - Ls) * Math.pow(t, RICH.gamma)); memo.set(g, c); return c; };
  return { ink: at(Math.max(0.02, Ls - RICH.inkDrop)), gray };
}
