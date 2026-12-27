import type { Rendered } from '../render/image';
import { MAT } from '../mesh';
import { check, type Check } from './geometry';

interface Mean { n: number; r: number; g: number; b: number }
const luma = (m: Mean): number => (0.299 * m.r + 0.587 * m.g + 0.114 * m.b) / Math.max(1, m.n);

/** Style artistique mesuré sur l'image : hiérarchie des valeurs, séparation lèvre / peau, hautes lumières maîtrisées, aucune percée de fond dans la bouche. */
export function checkStyle(R: Rendered): Check[] {
  const { gb, rgb, window } = R.shaded, means = new Map<number, Mean>(), meshes = R.assembly.meshes;
  let opaque = 0, clipped = 0;
  for (let i = 0; i < gb.id.length; i++) {
    const id = gb.id[i]!;
    if (!id) continue;
    opaque++;
    const mat = meshes[id - 1]!.mat, m = means.get(mat) ?? { n: 0, r: 0, g: 0, b: 0 };
    m.n++; m.r += rgb[3 * i]!; m.g += rgb[3 * i + 1]!; m.b += rgb[3 * i + 2]!; means.set(mat, m);
    if (rgb[3 * i]! > 250 && rgb[3 * i + 1]! > 244 && rgb[3 * i + 2]! > 238) clipped++;
  }
  const holes = leaks(gb.id, window.id, gb.w);
  const out: Check[] = [check('style', 'percees-de-fond-dans-la-bouche', holes / Math.max(1, opaque), 0, 0.002), check('style', 'hautes-lumieres-saturees', clipped / Math.max(1, opaque), 0, 0.02)];
  const lip = means.get(MAT.vermilion), skin = means.get(MAT.skin), tooth = means.get(MAT.enamel), gum = means.get(MAT.gum), cav = means.get(MAT.cavity);
  const enough = (m?: Mean): m is Mean => !!m && m.n > 80;
  // Modes au TRAIT : les lèvres ne sont volontairement pas colorées — c'est la valeur du trait contre CE QUI LE BORDE qui doit porter la bouche.
  const { repr, finish } = R.assembly.q, lineOnly = ['minimal', 'minimalAsym', 'closureLine', 'partial'].includes(repr.mode), flat = repr.mode === 'full' || repr.mode === 'illustrative';
  if (lineOnly && R.shaded.ink) {
    const value = lineValue(rgb, R.shaded.ink.alpha, gb.w);
    if (value !== null) out.push(check('style', 'trait-valeur-sur-voisinage', value, 0, 0.75));
  }
  if (!lineOnly && enough(lip) && enough(skin)) out.push(check('style', 'contraste-levre-peau', Math.hypot(lip.r / lip.n - skin.r / skin.n, lip.g / lip.n - skin.g / skin.n, lip.b / lip.n - skin.b / skin.n),
    // Plafond relevé pour un rouge CHOISI : un lie-de-vin sur peau porcelaine est un maquillage classique, pas un défaut.
    14, finish.palette || finish.upperColor || flat ? 270 : 200));
  if (enough(tooth) && enough(cav)) out.push(check('style', 'valeur-dents-moins-cavite', luma(tooth) - luma(cav), 60, 255));
  if (enough(tooth) && enough(gum)) out.push(check('style', 'valeur-dents-moins-gencive', luma(tooth) - luma(gum), 8, 255));
  return out;
}

/**
 * VRAIES fuites : pixels de la fenêtre buccale sans matière ET coupés de l'extérieur. Le vide relié au fond de l'image est l'échancrure de silhouette
 * d'une bouche ouverte vue de profil — anatomiquement juste, elle ne compte pas.
 */
function leaks(id: ArrayLike<number>, window: ArrayLike<number>, w: number): number {
  const n = id.length, outside = new Uint8Array(n), stack: number[] = [];
  for (let x = 0; x < w; x++) stack.push(x, n - w + x);
  for (let y = 0; y < n; y += w) stack.push(y, y + w - 1);
  while (stack.length) {
    const i = stack.pop()!;
    if (outside[i] || id[i]) continue;
    outside[i] = 1;
    if (i % w) stack.push(i - 1);
    if (i % w < w - 1) stack.push(i + 1);
    if (i >= w) stack.push(i - w);
    if (i < n - w) stack.push(i + w);
  }
  let out = 0;
  for (let i = 0; i < n; i++) if (window[i] && !id[i] && !outside[i]) out++;
  return out;
}

/** Valeur du trait rapportée aux pixels qui le bordent (au-dessus et en dessous, hors trait) ; `null` si le trait est trop court pour juger. */
function lineValue(rgb: ArrayLike<number>, alpha: ArrayLike<number>, w: number): number | null {
  const d = Math.max(3, Math.round(w / 60)), value = (i: number): number => 0.299 * rgb[3 * i]! + 0.587 * rgb[3 * i + 1]! + 0.114 * rgb[3 * i + 2]!;
  let line = 0, around = 0, n = 0;
  for (let i = d * w; i < alpha.length - d * w; i++) {
    if (!(alpha[i]! > 0.6)) continue;
    for (const j of [i - d * w, i + d * w]) if (alpha[j]! < 0.05) { line += value(i); around += value(j); n++; }
  }
  return n < 40 ? null : line / Math.max(1, around);
}
