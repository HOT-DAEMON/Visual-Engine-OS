import type { ResolvedAppearance } from '../../appearance';
import { blueSheenWeight, deriveHairLight } from '../../appearance/hair-light';
import { toHsl } from '../../appearance/hsl';
import { hexOf, labRgb, toLab } from '../../relief/oklab';
import type { RibbonPalette } from '../ribbon-scene';

/**
 * PALETTE « LAQUÉE » (passe 48, `hair.reference.colors = 'lacquer'`) : rampe RELATIVE à la couleur de base, MESURÉE sur les pixels de la référence 05 (médianes 5×5 et k-moyennes en OKLab, `scripts/hair-grammar/compare-ref05.py`).
 * Sur la référence : lumière #f03d03 (L 0,63 C 0,221 h 35°), ombres #980201 (L 0,43) puis #5a0001 (L 0,29 h 29°), halo du reflet #fc9f6e (L 0,79 h 48°), cœur #ffdaa8 (L 0,91 h 75°), encre #0b0100 (L 0,10).
 * La rampe `rich` (passe 34) tire les ombres vers l'ambre : juste pour un blond, faux pour ce cuivre (l'ombre vire au brun). Ici l'ombre va vers le CRAMOISI (29°) d'au plus `shadowPull` degrés, donc un blond
 * s'arrête à l'orangé-brun (pas de jaune olive) ; les teintes froides vont vers le bleu-violet. La base reste le ton « lumière » : la couleur demandée est la couleur vue.
 * EXCEPTION du NOIR (passe 51) : le reflet suit la règle existante du moteur (`hair-light.ts`, reflet bleuté pondéré par `blueSheenWeight`) au lieu du crème, et le ton moyen remonte de `blackLift`,
 * sans quoi les mèches de la masse arrière se fondaient en un aplat noir (plus aucun volume lisible).
 * EXCEPTION des bases très pâles (blanc, platine) : la lumière est plafonnée à `paleCap` pour laisser de la place au reflet (sinon blanc sur blanc, invisible), et l'ombre d'un blanc neutre tire vers le lavande.
 */
export const LACQUER = {
  crimson: 29, coolShadow: 285, cream: 75, shadowPull: (d: number): number => Math.min(d, 6 + 0.55 * Math.max(0, d - 20)),
  paleCap: 0.85, paleTint: 0.022, blackLift: 0.6, blackDeep: 0.035, blackSheenC: 0.7, deepL: 0.46, midL: 0.68, deepC: 0.56, midC: 0.76, haloGain: 0.43, haloC: 0.6, haloPull: 14, coreGain: 0.76, coreC: 0.36, corePull: 40, minSpread: 0.2, inkL: 0.13, neutral: 0.025,
} as const;
/** Gris d'extraction de chaque palier : les pièces demandent un palier, pas une couleur. */
export const LQ = { abyss: 30, deep: 55, mid: 100, lit: 160, halo: 205, core: 240 } as const;
/** PRUNE (passe 51, réf. 05 : bas des longueurs ≈ #74121c, plus ROSÉ et un peu plus clair que l'ombre profonde). Hors de `LQ` : ce n'est pas un palier de CLARTÉ, mais un virage de teinte pour les bouts. */
export const PLUM = 5;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const signed = (from: number, to: number): number => ((to - from + 540) % 360) - 180;
function inGamut(L: number, C: number, hDeg: number): string {
  const h = (hDeg * Math.PI) / 180;
  for (let n = 0; n <= 12; n++) { const c = C * (1 - n / 12); const rgb = labRgb({ L, a: c * Math.cos(h), b: c * Math.sin(h) }); if (rgb.every((v) => v >= -0.5 && v <= 255.5) || n === 12) return hexOf(rgb.map((v) => Math.min(255, Math.max(0, v)))); }
  return '#000000';
}

export function lacquerPalette(ra: ResolvedAppearance): RibbonPalette {
  const b = toLab(ra.base); const C = Math.hypot(b.a, b.b); const h0 = (Math.atan2(b.b, b.a) * 180) / Math.PI;
  const warm = h0 > -20 && h0 < 130; const chromatic = C > LACQUER.neutral;
  const toward = (to: number, max: number): number => (chromatic ? h0 + Math.sign(signed(h0, to)) * Math.min(Math.abs(signed(h0, to)), max) : h0);
  const shadowHue = warm ? toward(LACQUER.crimson, LACQUER.shadowPull(Math.abs(signed(h0, LACQUER.crimson)))) : toward(LACQUER.coolShadow, 14);
  const hsl = toHsl(ra.base); const black = blueSheenWeight(hsl.l, hsl.s);
  const pale = b.L > LACQUER.paleCap; const lightL = Math.min(b.L, LACQUER.paleCap); const deepL = Math.max(0.1, lightL * LACQUER.deepL) + LACQUER.blackDeep * black; const litL = Math.max(lightL, deepL + LACQUER.minSpread);
  const tinted = pale && !chromatic; const shade = (k: number): number => (tinted ? LACQUER.paleTint * k : C * k); const tintHue = tinted ? LACQUER.coolShadow : shadowHue; const midBase = deepL + (litL - deepL) * ((LACQUER.midL - LACQUER.deepL) / (1 - LACQUER.deepL)); const midL = midBase + (litL - midBase) * LACQUER.blackLift * black;
  // gain des reflets réduit sur les cheveux sombres : un reflet crème plein sur du noir se lit comme de la peinture blanche
  const sheen = 0.55 + 0.45 * clamp01((b.L - 0.25) / 0.35); const lift = (g: number): number => Math.min(pale ? 0.985 : 0.95, litL + (1 - litL) * g * sheen);
  const cool = toLab(deriveHairLight(ra.base));
  /** Reflet : crème (chaud) ou bleu-gris (froid) ; pour un noir, fondu en a/b vers le reflet bleuté du moteur (jamais en teinte : crème et bleu sont opposés). */
  const sheenTone = (c: number, hue: number): readonly [number, number] => {
    const r = (hue * Math.PI) / 180; const x = c * Math.cos(r) * (1 - black) + cool.a * LACQUER.blackSheenC * black; const y = c * Math.sin(r) * (1 - black) + cool.b * LACQUER.blackSheenC * black;
    return [Math.hypot(x, y), (Math.atan2(y, x) * 180) / Math.PI];
  };
  const halo = sheenTone(C * LACQUER.haloC, toward(warm ? LACQUER.cream : 230, LACQUER.haloPull)); const core = sheenTone(C * LACQUER.coreC, toward(warm ? LACQUER.cream : 230, LACQUER.corePull));
  const stops: readonly (readonly [number, number, number, number])[] = [   // [gris, L, C, h]
    [PLUM, deepL * 1.14, shade(LACQUER.deepC * 0.8), tintHue + (chromatic ? (warm ? -14 : 10) : 0)], [LQ.abyss, deepL * 0.8, shade(LACQUER.deepC * 0.85), tintHue - (chromatic ? 4 : 0)], [LQ.deep, deepL, shade(LACQUER.deepC), tintHue], [LQ.mid, midL, shade(LACQUER.midC), tintHue],
    [LQ.lit, litL, C, h0], [LQ.halo, lift(LACQUER.haloGain), ...halo], [LQ.core, lift(LACQUER.coreGain), ...core],
  ];
  /** Chroma et teinte entre deux paliers. Noir : en a/b (le passage brun → bleu traverse le gris) ; en teinte il traversait le mauve. */
  const chromaHue = (a: readonly number[], z: readonly number[], t: number): readonly [number, number] => {
    if (black <= 0) return [a[2]! + (z[2]! - a[2]!) * t, a[3]! + signed(a[3]!, z[3]!) * t];
    const xy = (p: readonly number[], k: number): number => p[2]! * (k === 0 ? Math.cos((p[3]! * Math.PI) / 180) : Math.sin((p[3]! * Math.PI) / 180));
    const x = xy(a, 0) + (xy(z, 0) - xy(a, 0)) * t; const y = xy(a, 1) + (xy(z, 1) - xy(a, 1)) * t; return [Math.hypot(x, y), (Math.atan2(y, x) * 180) / Math.PI];
  };
  const memo = new Map<number, string>();
  const gray = (g: number): string => {
    const hit = memo.get(g); if (hit) return hit;
    let i = 1; while (i < stops.length - 1 && g > stops[i]![0]) i++;
    const a = stops[i - 1]!; const z = stops[i]!; const t = clamp01((g - a[0]) / (z[0] - a[0]));
    const c = inGamut(a[1] + (z[1] - a[1]) * t, ...chromaHue(a, z, t)); memo.set(g, c); return c;
  };
  return { ink: inGamut(Math.min(LACQUER.inkL, deepL * 0.6), C * 0.25, shadowHue), gray };
}
