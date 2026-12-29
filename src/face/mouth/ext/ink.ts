import { luminance, mix } from '../../../core/color';

/** Luminance perçue 0–255 d'une couleur `#rrggbb`. */
const level = (hex: string): number => { const n = parseInt(hex.slice(1, 7), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
/** 0 = peau assez claire (rien ne change) … 1 = peau foncée, sur laquelle un trait teinté de la lèvre disparaît. */
export const deepSkin = (skin: string): number => Math.min(1, Math.max(0, (120 - level(skin)) / 60));
/** Encre des modes au trait : partagée par le rendu (`mouth-ext/repr.ts`) et son contrôle (`verify/mouth-rich.ts`). */
export const inkTone = (lineColor: string | null, lip: string, skin: string): string => lineColor ?? mix('#1a0709', lip, 0.3 * (1 - deepSkin(skin)));
/** Rapport de contraste WCAG (1 = indiscernable) entre deux couleurs opaques. */
export const contrast = (a: string, b: string): number => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
