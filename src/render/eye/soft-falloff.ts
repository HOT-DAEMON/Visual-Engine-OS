import { gradientStop as stop } from '../../materials';

/**
 * PROFIL DE DÉGRADÉ DOUX des zones de modelé autour de l'œil (passe 33) : orbite (`orbit-render.ts`) et soulèvement de joue (`periocular-render.ts`) partagent CE profil.
 * Cause de la « tache claire à bords nets » (passes 29–32) : le dégradé radial linéaire (opacité maximale au centre → 0 au bord, avec un palier à 0,55) a une pente NON NULLE au bord de
 * l'ellipse ; l'œil lit ce coude comme un contour (bande de Mach), surtout sur une zone CLAIRE posée sur une peau pâle. Le profil en cosinus a une pente nulle au centre ET au bord : l'opacité
 * s'éteint sans coude. `softEdgeStepRatio` mesure ce palier (vérification, règle `orbit-edge-soft`).
 */
export const SOFT_STOPS = 8;
/** Part de l'opacité maximale à la distance normalisée `r` du centre (0 → 1, 1 → 0, pente nulle aux deux bouts). */
export const softFalloff = (r: number): number => 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, r)));
/** Dernier pas du dégradé rapporté à son pas maximal (1 = dégradé linéaire historique, qui s'arrête net ; ~0,2 = extinction douce) : le « palier » au bord que l'œil lit comme un contour. Lu par `orbit-edge-soft`. */
export const softEdgeStepRatio = (n = SOFT_STOPS): number => { const d = Array.from({ length: n }, (_, i) => Math.abs(softFalloff((i + 1) / n) - softFalloff(i / n))); return d[n - 1]! / Math.max(...d); };
/** Arrêts d'un dégradé radial doux d'opacité maximale `alpha` (couleur unique). */
export const softStops = (color: string, alpha: number): string[] =>
  Array.from({ length: SOFT_STOPS + 1 }, (_, i) => stop(i / SOFT_STOPS, color, +(alpha * softFalloff(i / SOFT_STOPS)).toFixed(3)));

/** Plafond de chroma des zones claires de la peau périoculaire (multiples de la chroma de la peau) : l'éclat garde la teinte sans l'enrichir (`lightenKeepHue`, passe 33). Source UNIQUE du rendu et de la vérification. */
export const SKIN_LIGHT_CHROMA_CAP = 1;
