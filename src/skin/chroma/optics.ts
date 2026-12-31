import { gamutLinear, labOfLinear, type Lab } from '../../relief/oklab';

/**
 * MODÈLE OPTIQUE DE LA PEAU (deux couches, spectral, 400 – 700 nm).
 *   épiderme (60 µm) : transmission de Beer-Lambert en double passage (mélanine eu/phéo + absorption de base) ;
 *   surface : réflexion de Fresnel blanche (≈ 2,8 %) ;
 *   derme (semi-infini) : réflectance diffuse par l'approximation de diffusion (sang oxy/désoxy, pigment dermique, caroténoïdes, bilirubine) ;
 *   rétrodiffusion du derme superficiel : c'est elle qui fait virer au BLEU-GRIS un pigment ou un vaisseau profond (effet Tyndall).
 * Sources : hémoglobine = table de S. Prahl (omlc.org/spectra/hemoglobin/summary.html, relevée tous les 10 nm) ; eumélanine, absorption de base = S. Jacques (omlc.org/news/jan98/skinoptics.html) ;
 * phéomélanine = loi de Donner & Jensen 2006 (citée de mémoire, non revérifiée) ; fonctions colorimétriques CIE 1931 = ajustement analytique de Wyman, Sloan & Shirley 2013.
 * Approximations ASSUMÉES (non mesurées) : caroténoïdes et bilirubine en gaussiennes, biliverdine idem, trajet optique, rétrodiffusion. Ce n'est pas un simulateur biomédical.
 */
export interface SkinComposition {
  /** Fraction volumique de mélanosomes dans l'épiderme (≈ 0,01 très clair … 0,43 très foncé). */
  mel: number;
  /** Part d'eumélanine. */
  eu: number;
  /** Mélanine DERMIQUE (plus profonde, bleutée). */
  derm: number;
  /** Fraction volumique de sang dans le derme (≈ 0,002 … 0,2). */
  blood: number;
  /** Saturation en oxygène. */
  oxy: number;
  carotene: number;
  bilirubin: number;
  biliverdin: number;
  /** Profondeur du sang « en plus » : 0 superficiel, 1 profond. */
  depth: number;
}
export const BASE_COMPOSITION: SkinComposition = { mel: 0.08, eu: 0.75, derm: 0, blood: 0.006, oxy: 0.75, carotene: 0, bilirubin: 0, biliverdin: 0, depth: 0.2 };

const HB: readonly (readonly [number, number])[] = [
  [266232, 223296], [466840, 303956], [480360, 407560], [246072, 528600], [102580, 413280], [62816, 103292], [44480, 23389], [33209, 16156], [26629, 14550], [23684, 16684], [20933, 20862], [20035, 25774], [24202, 31590], [39957, 39036], [53236, 46592], [43016, 53412],
  [32613, 53788], [44496, 45072], [50104, 37020], [14401, 28324], [3200, 14677], [1506, 9444], [942, 6510], [610, 5149], [442, 4345], [368, 3750], [320, 3227], [294, 2795], [278, 2408], [276, 2052], [290, 1794],
];
const N = 31;
const gauss = (l: number, mu: number, s1: number, s2: number): number => Math.exp(-0.5 * ((l - mu) / (l < mu ? s1 : s2)) ** 2);
const SPEC = Array.from({ length: N }, (_, i) => {
  const l = 400 + 10 * i, [ho, hd] = HB[i]!;
  return {
    eu: 6.6e11 * l ** -3.33, pheo: 2.9e15 * l ** -4.75, base: 0.244 + 85.3 * Math.exp(-(l - 154) / 66.2),
    hbo: 0.005356 * ho, hb: 0.005356 * hd,                                       // cm⁻¹ du sang total (150 g/L)
    mus: 45.3 * (l / 500) ** -1.292, back: 0.022 * (l / 500) ** -3.2,
    car: gauss(l, 465, 35, 30), bili: gauss(l, 458, 32, 32), bilv: gauss(l, 665, 60, 45),
    x: 1.056 * gauss(l, 599.8, 37.9, 31) + 0.362 * gauss(l, 442, 16, 26.7) - 0.065 * gauss(l, 501.1, 20.4, 26.2),
    y: 0.821 * gauss(l, 568.8, 46.9, 40.5) + 0.286 * gauss(l, 530.9, 16.3, 31.1),
    z: 1.217 * gauss(l, 437, 11.8, 36) + 0.681 * gauss(l, 459, 26, 13.8),
  };
});
const WHITE = SPEC.reduce((a, s) => [a[0]! + s.x, a[1]! + s.y, a[2]! + s.z], [0, 0, 0]);
const D65 = [0.9505, 1, 1.089];
/** A de Jensen (indice 1,4) : réflexion interne à l'interface. */
const A = 3.25;
/** Réflexion de Fresnel moyenne à l'interface air-peau (indice 1,4) : blanche, indépendante des pigments. */
const SURFACE = 0.028;
const dermis = (mua: number, mus: number): number => {
  const ap = mus / (mus + mua), k = Math.sqrt(3 * (1 - ap));
  return (ap / 2) * (1 + Math.exp(-(4 / 3) * A * k)) * Math.exp(-k);
};

/** Réflectance spectrale (31 longueurs d'onde) d'une composition. */
export function reflectance(c: SkinComposition): number[] {
  return SPEC.map((s) => {
    const mel = c.eu * s.eu + (1 - c.eu) * s.pheo;
    const muE = c.mel * mel + (1 - c.mel) * s.base;
    const T = Math.exp(-muE * 0.006 * 2);
    const blood = c.blood * (c.oxy * s.hbo + (1 - c.oxy) * s.hb);
    const muD = blood + (1 - Math.min(0.5, c.blood)) * s.base + c.derm * s.eu + c.carotene * 2.5 * s.car + c.bilirubin * 9 * s.bili + c.biliverdin * 6 * s.bilv;
    // Sang profond : la part rétrodiffusée au-dessus de lui ne le traverse pas → teinte bleutée.
    const back = s.back * (1 + 1.6 * c.depth);
    return SURFACE + (1 - SURFACE) * T * (back + (1 - back) ** 2 * dermis(muD, s.mus));
  });
}

/** Spectre → RGB linéaire (adaptation au blanc D65). */
export function spectrumRgb(R: readonly number[]): [number, number, number] {
  let X = 0, Y = 0, Z = 0;
  for (let i = 0; i < N; i++) { X += R[i]! * SPEC[i]!.x; Y += R[i]! * SPEC[i]!.y; Z += R[i]! * SPEC[i]!.z; }
  X *= D65[0]! / WHITE[0]!; Y *= D65[1]! / WHITE[1]!; Z *= D65[2]! / WHITE[2]!;
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
}

/** Grille de quantification (pas par unité) : mel, eu, derm, sang, oxy, carotène, bilirubine, biliverdine, profondeur. */
const GRID = { mel: 1000, eu: 50, derm: 2000, blood: 5000, oxy: 50, carotene: 100, bilirubin: 100, biliverdin: 100, depth: 10 } as const;
const KEYS = Object.keys(GRID) as (keyof SkinComposition)[];
/** Composition ramenée sur la grille : la couleur est une fonction PURE de cette valeur (jamais de l'ordre des appels). */
export function snapComposition(c: SkinComposition): SkinComposition {
  const out = { ...c };
  for (const k of KEYS) out[k] = Math.round(c[k] * GRID[k]) / GRID[k];
  return out;
}
const cache = new Map<string, readonly [number, number, number]>();
/** RGB linéaire d'une composition, mémoïsé (le champ par pixel n'a que quelques milliers d'états distincts). */
export function skinRgb(c: SkinComposition): readonly [number, number, number] {
  const q = snapComposition(c);
  let key = '';
  for (const k of KEYS) key += `${q[k]},`;
  let v = cache.get(key);
  if (!v) {
    const r = spectrumRgb(reflectance(q));
    v = [Math.max(1e-4, r[0]), Math.max(1e-4, r[1]), Math.max(1e-4, r[2])];
    if (cache.size > 200_000) cache.clear();
    cache.set(key, v);
  }
  return v;
}
export const skinLab = (c: SkinComposition): Lab => labOfLinear(...(gamutLinear(labOfLinear(...(skinRgb(c) as [number, number, number]))) as [number, number, number]));

/** Fraction de mélanine dont la luminosité perceptuelle vaut `L` (monotone décroissante) : la « composition » d'une couleur de peau donnée. */
export function melaninForLightness(L: number, eu = 0.75): number {
  let lo = 0.003, hi = 0.75;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (skinLab({ ...BASE_COMPOSITION, eu, mel: m }).L > L) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/** Transmission diffuse à travers `mm` de tissu (oreille, aile du nez en contre-jour) : sang et mélanine l'atténuent, le rouge passe. */
export function transmission(c: SkinComposition, mm: number): readonly [number, number, number] {
  const T = SPEC.map((s) => {
    const mua = c.blood * (c.oxy * s.hbo + (1 - c.oxy) * s.hb) + s.base;
    const muEff = Math.sqrt(3 * mua * (mua + s.mus));
    return Math.exp(-muEff * mm * 0.1) * Math.exp(-(c.mel * (c.eu * s.eu + (1 - c.eu) * s.pheo)) * 0.02);
  });
  return spectrumRgb(T);
}
