import { mulberry32 } from '../core/prng';
import { parseHex } from '../core/color';
import { LIP_PALETTES, PALETTE_NAMES } from '../schema/face-mouth-ext2';
import { clamp } from './math';
import type { Mouth3DInput, ToothSpec } from './schema';

/**
 * VARIÉTÉ CORRÉLÉE : on tire des facteurs latents (plénitude, âge, projection bimaxillaire, format de face, hygiène dentaire, dominance latérale),
 * puis chaque propriété atomique en dérive avec un bruit propre. Une lèvre épaisse vient avec une projection et un vermillon ; l'âge amincit les lèvres,
 * creuse les plis, use et jaunit les dents, rétracte la gencive ; une asymétrie se propage au côté qui lui est lié.
 */
export interface Latents { fullness: number; age: number; projection: number; breadth: number; health: number; side: number }
export const SKINS = ['#f1cdb5', '#e3b193', '#c99a80', '#b07c5c', '#8d5a3f', '#6a422f', '#4b2e24'] as const;

export function generateMouth(seed: number): { mouth: Mouth3DInput; latents: Latents } {
  const r = mulberry32((seed * 2654435761) >>> 0), u = (): number => r(), g = (): number => (r() + r() + r() - 1.5) / 1.5;
  const L: Latents = { fullness: clamp(0.5 + 0.8 * g(), 0, 1), age: clamp(u() ** 1.4, 0, 1), projection: clamp(g() * 1.3, -1, 1), breadth: clamp(g() * 1.2, -1, 1), health: clamp(1 - u() ** 2.6, 0, 1), side: g() * 0.8 };
  const tone = Math.floor(u() * SKINS.length), dark = tone / (SKINS.length - 1), n = (amp: number): number => g() * amp;
  const thin = 1 - 0.28 * L.age, projection = clamp(0.6 * L.projection + 0.5 * (L.fullness - 0.5) + n(0.15), -1, 1);
  const hsl = (a: readonly [number, number, number], b: readonly [number, number, number]): string => `#${a.map((x, i) => Math.round(x + (b[i]! - x) * clamp(dark + n(0.15), 0, 1)).toString(16).padStart(2, '0')).join('')}`;
  const missing = L.health < 0.25 ? [`${1 + Math.floor(u() * 4)}${2 + Math.floor(u() * 4)}`] : [], chipped = L.health < 0.5 && u() < 0.6 ? [`${u() < 0.5 ? 1 : 2}1`] : [];
  const each: Record<string, Partial<ToothSpec>> = {};
  for (const t of missing) each[t] = { missing: true };
  for (const t of chipped) each[t] = { chip: 0.25 + 0.5 * u(), chipSide: u() < 0.5 ? -1 : 1 };
  const families = ['natural', 'natural', 'natural', 'square', 'round', 'round', 'spaced', 'irregular', 'continuous', 'natural'] as const;
  const mouth: Mouth3DInput = {
    lips: {
      width: clamp(50 + 7 * L.breadth + n(3), 36, 72), upper: clamp((5 + 6.5 * L.fullness + n(0.8)) * thin, 3, 14), lower: clamp((7 + 7.5 * L.fullness + n(1)) * thin, 4, 16),
      projection, eversion: clamp(0.7 * (L.fullness - 0.5) + n(0.2), -1, 1), cupid: clamp(0.65 - 0.3 * L.age + n(0.3), 0, 1), cupidWidth: clamp(0.5 + n(0.35), 0, 1), tubercle: clamp(0.45 + n(0.35), 0, 1),
      curve: clamp(n(0.35) - 0.2 * L.age, -1, 1), asymmetry: clamp(L.side * 0.4, -1, 1), furrows: clamp(0.25 + 0.6 * L.age + n(0.15), 0, 1),
      color: hsl([206, 108, 112], [166, 82, 86]),
    },
    cheeks: { fat: clamp(0.6 - 0.35 * L.age + n(0.2), 0, 1), nasolabial: clamp(0.08 + 0.75 * L.age + n(0.1), 0, 1), mentolabial: clamp(0.5 + n(0.25), 0, 1), philtrum: clamp(0.75 - 0.35 * L.age + n(0.15), 0, 1), asymmetry: clamp(L.side * 0.6, -1, 1), dimple: u() < 0.18 ? 0.6 + 0.4 * u() : 0 },
    muscles: { smileL: clamp(-L.side * 0.18, 0, 1), smileR: clamp(L.side * 0.18, 0, 1) },
    teeth: { family: families[Math.floor(u() * families.length)]!, size: clamp(1 + 0.08 * L.breadth + n(0.05), 0.75, 1.25), yellowing: clamp(0.04 + 0.4 * L.age + 0.35 * (1 - L.health) + n(0.05), 0, 1), irregularity: clamp(0.04 + 0.5 * (1 - L.health) ** 1.5, 0, 1), wear: clamp(L.age ** 2 * 0.7, 0, 1), diastema: u() < 0.1 ? 0.8 + 2 * u() : 0, seed: seed >>> 0, each: Object.fromEntries(Object.entries(each)) },
    gums: { color: hsl([214, 120, 128], [146, 82, 88]), recession: clamp(0.5 * L.age * (1.3 - L.health), 0, 1), inflammation: clamp((1 - L.health) ** 2 * 0.8, 0, 1), papilla: clamp(0.8 - 0.4 * L.age + n(0.1), 0, 1), scallop: clamp(0.55 + n(0.3), 0, 1) },
    tongue: { width: clamp(0.5 + 0.3 * L.breadth + n(0.2), 0, 1), groove: clamp(0.5 + n(0.35), 0, 1), papillae: clamp(0.5 + n(0.3), 0, 1), point: clamp(0.4 + n(0.35), 0, 1) },
    saliva: { seed: seed >>> 0 },
    look: { skin: SKINS[tone]!, gloss: clamp(0.62 - 0.35 * L.age + n(0.2), 0, 1) },
  };
  // 2e flux de tirage (finition, menton, nez) : ajouté APRÈS, les graines historiques gardent leur anatomie à l'identique.
  const r2 = mulberry32((seed * 40503 + 17) >>> 0), pick = <T>(a: readonly T[]): T => a[Math.floor(r2() * a.length)]!;
  // Choix d'artiste : jamais un rouge qui se fond dans la carnation (écart de couleur minimal avec la peau).
  const skinTone = mouth.look?.skin ?? '#c99a80', value = (h: string): number => parseHex(h).reduce((sum, c, i) => sum + c * [0.299, 0.587, 0.114][i]!, 0);
  // Écart de teinte ET rouge pas plus clair que la peau : une pêche claire s'y confondait une fois ombrée.
  const far = (h: string): boolean => value(h) <= value(skinTone) + 8 && Math.hypot(...parseHex(h).map((c, i) => c - parseHex(skinTone)[i]!)) > 56;
  const natural = PALETTE_NAMES.slice(0, 13).filter((n) => far(LIP_PALETTES[n])), painted = r2() < 0.3 && natural.length > 0;
  mouth.finish = { preset: painted ? pick(['satin', 'gloss', 'matte', 'veryGloss'] as const) : 'natural', palette: painted ? pick(natural) : null, surface: { dryness: clamp(L.age - 0.55 - 0.4 * r2(), 0, 1), seed: seed >>> 0 } };
  mouth.cheeks = { ...mouth.cheeks, chin: clamp((r2() + r2() - 1) * 0.8 - 0.3 * projection, -1, 1) };
  mouth.nose = { width: clamp(0.5 + 0.35 * L.breadth + 0.5 * (r2() - 0.5), 0, 1), projection: clamp(r2() * 0.6 + 0.2 + 0.2 * L.age, 0, 1), tip: r2() };
  mouth.teeth = { ...mouth.teeth, wisdom: L.age > 0.2 && r2() < 0.6 };
  // 3e flux (arcade, biotype, mélanine, isthme, anomalies) : même règle, rien de ce qui précède ne bouge.
  const r3 = mulberry32((seed * 69069 + 5) >>> 0), g3 = (): number => r3() - 0.5;
  mouth.teeth.arch = { form: (['tapered', 'ovoid', 'ovoid', 'square'] as const)[clamp(Math.floor(1.6 + 2.2 * L.breadth + 2 * g3()), 0, 3)]!, width: clamp(0.8 * L.breadth + g3(), -1, 1) };
  mouth.teeth.stain = clamp((1 - L.health) * 0.7 - 0.25 + 0.3 * g3(), 0, 1);
  // Anomalies RARES et plausibles : conoïdes par paire sur les latérales, fêlure avec l'âge, hypoplasie en cas de santé fragile.
  const add = (fdi: string, o: Partial<ToothSpec>): void => { each[fdi] = { ...each[fdi], ...o }; };
  if (r3() < 0.03) { add('12', { form: 'peg' }); add('22', { form: 'peg' }); }
  if (r3() < 0.25 * L.age) add(r3() < 0.5 ? '11' : '21', { crack: 0.35 + 0.5 * r3(), chipSide: r3() < 0.5 ? -1 : 1 });
  if (L.health < 0.2 && r3() < 0.5) for (const f of ['11', '21']) add(f, { form: 'hypoplastic' });
  for (const t of chipped) add(t, { chipKind: (['corner', 'corner', 'edge', 'notch'] as const)[Math.floor(r3() * 4)]! });
  mouth.teeth.each = { ...each };
  // Biotype large sur un visage large ; mélanine physiologique d'autant plus fréquente que la carnation est foncée ; la gencive suit le côté dominant.
  mouth.gums = { ...mouth.gums, thickness: clamp(0.5 + 0.35 * L.breadth + 0.6 * g3(), 0, 1), melanin: r3() < 0.1 + 0.8 * dark ? clamp(dark * (0.5 + r3()), 0, 1) : 0, papillaAsym: clamp(L.side * 0.7, -1, 1) };
  mouth.cheeks = { ...mouth.cheeks, masseter: clamp(0.35 + 0.4 * L.breadth + 0.5 * g3(), 0, 1) };
  mouth.palate = { uvula: clamp(0.5 + 0.8 * g3(), 0, 1), tonsils: clamp(0.5 - 0.45 * L.age + 0.8 * g3(), 0, 1), rugae: clamp(0.6 - 0.3 * L.age + 0.5 * g3(), 0, 1) };
  mouth.saliva = { ...mouth.saliva, thickness: clamp(0.5 + 0.6 * g3(), 0, 1), continuity: clamp(0.95 - 0.5 * L.age ** 2 + 0.2 * g3(), 0, 1) };
  return { mouth, latents: L };
}
