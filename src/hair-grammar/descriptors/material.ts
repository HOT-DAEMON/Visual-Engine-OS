import type { RibbonProfile } from '../ribbon';

/**
 * DESCRIPTEUR DE MATIÈRE / COULEUR (passe 24) — la part « teinte » que `describe.ts` (luminance seule) n'extrait pas. Il LIT la palette observée du profil (`observedPalette`, mesurée par segmentation, docs/HAIR-SEGMENT.md) : il ne mesure rien de plus.
 * Chaque champ porte son état : `observed` (lu dans la palette mesurée), `derived` (calculé à partir d'elle), `unknown` (le profil ne porte pas de palette : couleur de l'hôte, pas de la référence).
 * Honnêteté : la palette est un gris → couleur, PAS une carte racine → pointe ; elle ne donne donc ni gradient spatial ni reflets localisés. Ces deux sorties restent `unknown` (voir HAIR-PASS24-REMAINING.md).
 */
export type Tag = 'observed' | 'derived' | 'unknown';
export interface Tagged<T> { readonly state: Tag; readonly value?: T }
export interface MaterialDescriptor {
  readonly stops: Tagged<number>;
  readonly shadow: Tagged<string>;      // couleur du gris le plus sombre de la palette
  readonly light: Tagged<string>;       // couleur du gris le plus clair
  readonly lumRange: Tagged<readonly [number, number]>;   // luminance 0-255 sombre → clair
  readonly hue: Tagged<number>;         // teinte (°) de la couleur claire ; unknown si désaturée (< 0,08)
  readonly saturation: Tagged<number>;  // 0-1, de la couleur claire
  readonly bitonal: Tagged<boolean>;    // saut de luminance > 40 entre deux entrées voisines (brun sombre / crème) : la rampe du moteur ne le représente pas
  readonly rootTip: Tagged<never>;      // gradient racine → pointe : NON extrait
  readonly highlights: Tagged<never>;   // reflets localisés : NON extraits
}
const UNK = { state: 'unknown' } as const;
const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const lum = (h: string): number => { const [r, g, b] = rgb(h); return 0.299 * r + 0.587 * g + 0.114 * b; };
function hsv(h: string): { hue: number; sat: number } {
  const [r, g, b] = rgb(h).map((v) => v / 255) as [number, number, number]; const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const d = mx - mn; if (d === 0) return { hue: 0, sat: 0 };
  const hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { hue: Math.round(((hh * 60) % 360 + 360) % 360), sat: mx === 0 ? 0 : d / mx };
}

export function describeMaterial(P: Pick<RibbonProfile, 'observedPalette'>): MaterialDescriptor {
  const o = P.observedPalette; if (!o || o.lut.length === 0) return { stops: UNK, shadow: UNK, light: UNK, lumRange: UNK, hue: UNK, saturation: UNK, bitonal: UNK, rootTip: UNK, highlights: UNK };
  const lut = [...o.lut].sort((a, b) => a[0] - b[0]); const dark = lut[0]![1]; const light = lut[lut.length - 1]![1]; const { hue, sat } = hsv(light);
  let jump = 0; for (let i = 1; i < lut.length; i++) jump = Math.max(jump, lum(lut[i]![1]) - lum(lut[i - 1]![1]));
  return {
    stops: { state: 'observed', value: lut.length }, shadow: { state: 'observed', value: dark }, light: { state: 'observed', value: light },
    lumRange: { state: 'derived', value: [Math.round(lum(dark)), Math.round(lum(light))] as const }, saturation: { state: 'derived', value: Math.round(sat * 100) / 100 },
    hue: sat < 0.08 ? UNK : { state: 'derived', value: hue }, bitonal: { state: 'derived', value: jump > 40 }, rootTip: UNK, highlights: UNK,
  };
}
