import type { Rendered } from '../render/image';
import { MAT } from '../mesh';
import { check, type Check } from './geometry';

interface Mean { n: number; r: number; g: number; b: number }
const luma = (m: Mean): number => (0.299 * m.r + 0.587 * m.g + 0.114 * m.b) / Math.max(1, m.n);

/** Style artistique mesuré sur l'image : hiérarchie des valeurs, séparation lèvre / peau, hautes lumières maîtrisées, aucune percée de fond dans la bouche. */
export function checkStyle(R: Rendered): Check[] {
  const { gb, rgb, window } = R.shaded, means = new Map<number, Mean>(), meshes = R.assembly.meshes;
  let holes = 0, opaque = 0, clipped = 0;
  for (let i = 0; i < gb.id.length; i++) {
    const id = gb.id[i]!;
    if (!id) { if (window.id[i]) holes++; continue; }
    opaque++;
    const mat = meshes[id - 1]!.mat, m = means.get(mat) ?? { n: 0, r: 0, g: 0, b: 0 };
    m.n++; m.r += rgb[3 * i]!; m.g += rgb[3 * i + 1]!; m.b += rgb[3 * i + 2]!; means.set(mat, m);
    if (rgb[3 * i]! > 250 && rgb[3 * i + 1]! > 244 && rgb[3 * i + 2]! > 238) clipped++;
  }
  const out: Check[] = [check('style', 'percees-de-fond-dans-la-bouche', holes / Math.max(1, opaque), 0, 0.002), check('style', 'hautes-lumieres-saturees', clipped / Math.max(1, opaque), 0, 0.02)];
  const lip = means.get(MAT.vermilion), skin = means.get(MAT.skin), tooth = means.get(MAT.enamel), gum = means.get(MAT.gum), cav = means.get(MAT.cavity);
  const enough = (m?: Mean): m is Mean => !!m && m.n > 80;
  if (enough(lip) && enough(skin)) out.push(check('style', 'contraste-levre-peau', Math.hypot(lip.r / lip.n - skin.r / skin.n, lip.g / lip.n - skin.g / skin.n, lip.b / lip.n - skin.b / skin.n),
    // Plafond relevé pour un rouge CHOISI : un lie-de-vin sur peau porcelaine est un maquillage classique, pas un défaut.
    14, R.assembly.q.finish.palette || R.assembly.q.finish.upperColor ? 250 : 200));
  if (enough(tooth) && enough(cav)) out.push(check('style', 'valeur-dents-moins-cavite', luma(tooth) - luma(cav), 60, 255));
  if (enough(tooth) && enough(gum)) out.push(check('style', 'valeur-dents-moins-gencive', luma(tooth) - luma(gum), 8, 255));
  return out;
}
