/**
 * Utilitaires couleur. Les mélanges se font en lumière linéaire (pas en sRGB brut),
 * ce qui donne des éclaircissements/assombrissements physiquement cohérents.
 */
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function parseHex(hex: string): [number, number, number] {
  if (!HEX_RE.test(hex)) throw new RangeError(`Couleur invalide : ${hex}`);
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

const toLinear = (c8: number): number => {
  const c = c8 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const toSrgb8 = (l: number): number => {
  const c = l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, Math.round(c * 255)));
};

const hex2 = (n: number): string => n.toString(16).padStart(2, '0');

/** Mélange a→b (t ∈ [0,1]) en lumière linéaire. Retourne #rrggbb minuscule. */
export function mix(a: string, b: string, t: number): string {
  const tt = Math.min(1, Math.max(0, t));
  const A = parseHex(a);
  const B = parseHex(b);
  const ch = (i: 0 | 1 | 2): number => toSrgb8(toLinear(A[i]) * (1 - tt) + toLinear(B[i]) * tt);
  return `#${hex2(ch(0))}${hex2(ch(1))}${hex2(ch(2))}`;
}

export const lighten = (c: string, t: number): string => mix(c, '#ffffff', t);
export const darken = (c: string, t: number): string => mix(c, '#000000', t);

/**
 * Éclaircit de la fraction `t` de l'écart de luminance restant jusqu'au blanc (même cible que `lighten`) EN GARDANT la chromaticité : les canaux linéaires sont multipliés par un
 * même facteur (écrêté à 1). `lighten` mélange vers le blanc et DÉSATURE : sur peau mate ou foncée une crête osseuse ainsi éclaircie se lit comme un anneau gris-rosé, pas comme de la peau
 * qui accroche la lumière (passe 32). Le noir reste noir (aucune chromaticité à garder).
 */
export function lightenKeepHue(c: string, t: number, chromaCap = Infinity): string {
  const [r, g, b] = parseHex(c).map(toLinear) as [number, number, number];
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b; if (L <= 1e-6) return c;
  const f = (L + Math.min(1, Math.max(0, t)) * (1 - L)) / L;
  let out = [r, g, b].map((v) => Math.min(1, v * f));
  // Plafond de chroma (passe 33, optionnel : `Infinity` = comportement historique, octet pour octet). Multiplier les canaux linéaires par f > 1 ENRICHIT la couleur d'une peau foncée (chroma ×1,7 à ×2 :
  // une tache dorée) ; `chromaCap` (en multiples de la chroma sRGB de `c`) ramène les canaux vers le gris de MÊME luminance pour que l'éclat garde la teinte sans la dépasser.
  if (Number.isFinite(chromaCap)) {
    const enc = (v: number): number => toSrgb8(v); const chroma = (a: readonly number[]): number => Math.max(...a.map(enc)) - Math.min(...a.map(enc));
    const have = chroma(out); const cap = chroma([r, g, b]) * chromaCap;
    if (have > cap && have > 0) { const gray = 0.2126 * out[0]! + 0.7152 * out[1]! + 0.0722 * out[2]!; let lo = 0; let hi = 1; for (let i = 0; i < 24; i++) { const k = 0.5 * (lo + hi); const q = out.map((v) => gray + (v - gray) * k); if (chroma(q) > cap) hi = k; else lo = k; } out = out.map((v) => gray + (v - gray) * lo); }
  }
  return '#' + out.map((v) => toSrgb8(Math.min(1, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
}

/** Luminance relative (Rec. 709, lumière linéaire) — utile pour les tests. */
export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}
