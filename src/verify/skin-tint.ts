/**
 * Itération 16 : couche de vérification de STYLE de la teinte de peau. Compare la médiane (par canal) d'une fenêtre de visage et d'une fenêtre de peau du corps sur la MÊME image de face,
 * en ΔE76 (CIELAB, D65). Les fenêtres sont fixes (pas de segmentation) : le visage entre les sourcils et le nez, le corps entre les clavicules, sous le menton ; la médiane ignore l'encre des yeux.
 * Avant : ΔE76 20,7 (hôte 3) et ≈ 10 (hôte 11) ; après le recalage de `skin-anchor.ts` : ≤ 1,0 (docs/BODY-JUNCTIONS-16.md §2).
 */
export interface Box { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
export interface TintInput { readonly img: { readonly w: number; readonly h: number; readonly rgba: Uint8ClampedArray | Uint8Array }; readonly face: Box; readonly body: Box }
export const SKIN_TINT_DE_MAX = 3;
const lin = (c: number): number => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function labOf(rgb: readonly number[]): [number, number, number] {
  const r = lin(rgb[0]!), g = lin(rgb[1]!), b = lin(rgb[2]!), X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
export function medianRgb(img: TintInput['img'], b: Box): [number, number, number] {
  const ch: number[][] = [[], [], []];
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) { const i = (y * img.w + x) * 4; for (let c = 0; c < 3; c++) ch[c]!.push(img.rgba[i + c]!); }
  const med = (v: number[]): number => { v.sort((p, q) => p - q); return v[v.length >> 1]!; };
  return [med(ch[0]!), med(ch[1]!), med(ch[2]!)];
}
export interface TintMeasure { readonly face: [number, number, number]; readonly body: [number, number, number]; readonly dE: number }
export function skinTintMeasure(a: TintInput): TintMeasure {
  const face = medianRgb(a.img, a.face), body = medianRgb(a.img, a.body), p = labOf(face), q = labOf(body);
  return { face, body, dE: Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) };
}
/** Fenêtres de face à partir de la géométrie de l'hôte (colonne centrale `cx`, rangée du menton `chinRow`, hauteur de tête en pixels `hPx`) : visage de 0,64 h à 0,46 h au-dessus du menton, corps de 0,29 h à 0,44 h dessous, ±0,12 h / ±0,09 h en largeur. */
export function frontWindows(cx: number, chinRow: number, hPx: number): { face: Box; body: Box } {
  const r = Math.round;
  return { face: { x0: r(cx - 0.12 * hPx), x1: r(cx + 0.12 * hPx), y0: r(chinRow - 0.64 * hPx), y1: r(chinRow - 0.46 * hPx) }, body: { x0: r(cx - 0.09 * hPx), x1: r(cx + 0.09 * hPx), y0: r(chinRow + 0.29 * hPx), y1: r(chinRow + 0.44 * hPx) } };
}

/**
 * Itération 18 : fenêtres hors vue de face (profil 90°, trois quarts 45°). De face la colonne centrale est entre les sourcils et le nez ; de profil elle tombe sur l'oreille, donc la fenêtre de visage est déplacée vers la JOUE, du côté du visage
 * (`frontSign` = +1 si l'avant de la tête est à droite de l'image, −1 à gauche ; décalage 0,12 à 0,24 h × sin(lacet), rangées 0,22 à 0,40 h au-dessus du menton : sous les yeux, au-dessus de la bouche). Fenêtre du corps : ADJACENTE à la jonction, sur l'axe du cou,
 * 0,02 à 0,12 h sous le menton, ±0,04 h (et non 0,29 à 0,44 h comme de face : de profil l'ombrage du cou se dégrade vers le bas et vers l'avant, ΔE 0,9 → 4,7 sur l'hôte 11, voir docs/BODY-JUNCTIONS-18.md §5, donc cette fenêtre-là ne mesurerait pas la couture). Limite : fenêtres FIXES, non vérifiées sur chaque hôte (un hôte à joue très creuse ou à barbe peut les fausser) ; aucune mesure à 135° (le visage n'y est plus vu).
 */
export function profileWindows(cx: number, chinRow: number, hPx: number, yawDeg: number, frontSign: 1 | -1): { face: Box; body: Box } {
  const r = Math.round, s = Math.abs(Math.sin((yawDeg * Math.PI) / 180)), a = cx + frontSign * 0.12 * hPx * s, b = cx + frontSign * 0.24 * hPx * s;
  return { face: { x0: r(Math.min(a, b)), x1: r(Math.max(a, b)) + 1, y0: r(chinRow - 0.40 * hPx), y1: r(chinRow - 0.22 * hPx) }, body: { x0: r(cx - 0.04 * hPx), x1: r(cx + 0.04 * hPx), y0: r(chinRow + 0.02 * hPx), y1: r(chinRow + 0.12 * hPx) } };
}
