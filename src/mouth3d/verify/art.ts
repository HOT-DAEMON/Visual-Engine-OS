import { MAT } from '../mesh';
import { renderMouth, type Rendered } from '../render/image';
import type { Mouth3DInput } from '../schema';
import { check, type Check } from './geometry';

/** CONTRÔLES D'ART : ce que l'œil reçoit, mesuré sur les pixels. Chacun vise un défaut réellement observé. */
interface Sample { n: number; y: number; y2: number; r: number; g: number; b: number }
const empty = (): Sample => ({ n: 0, y: 0, y2: 0, r: 0, g: 0, b: 0 });
const add = (s: Sample, r: number, g: number, b: number): void => { const y = 0.299 * r + 0.587 * g + 0.114 * b; s.n++; s.y += y; s.y2 += y * y; s.r += r; s.g += g; s.b += b; };
const luma = (s: Sample): number => s.y / Math.max(1, s.n);

function measure(R: Rendered): { upper: Sample; lower: Sample; front: Sample; back: Sample; tongue: Sample; lips: Sample; skin: Sample; nose: number; total: number } {
  const { gb, rgb } = R.shaded, M = R.assembly.meshes;
  const out = { upper: empty(), lower: empty(), front: empty(), back: empty(), tongue: empty(), lips: empty(), skin: empty(), nose: 0, total: gb.w * gb.h };
  for (let i = 0; i < out.total; i++) {
    const id = gb.id[i]!; if (!id) continue;
    const m = M[id - 1]!, v = gb.uv[2 * i + 1]!, r = rgb[3 * i]!, g = rgb[3 * i + 1]!, b = rgb[3 * i + 2]!;
    if (m.name === 'nose') out.nose++;
    if (m.mat === MAT.enamel) {
      const fdi = m.tag, pos = fdi % 10, up = fdi < 30;
      // Deux tiers LIBRES des incisives : le collet est ombré exprès.
      if (pos <= 2 && v > 0.38) add(up ? out.upper : out.lower, r, g, b);
      if (pos <= 2) add(out.front, r, g, b); else if (pos >= 6) add(out.back, r, g, b);
    } else if (m.mat === MAT.tongue) add(out.tongue, r, g, b);
    else if (m.mat === MAT.vermilion) add(out.lips, r, g, b);
    else if (m.name === 'skin' && v > 0.1 && v < 0.35) add(out.skin, r, g, b);
  }
  return out;
}

/** Sur un rendu peint de face : clarté des incisives, chaleur de l'émail, relief de la langue, recul du couloir buccal, présence du nez. */
export function checkArt(R: Rendered): Check[] {
  const m = measure(R), q = R.assembly.q, out: Check[] = [], painted = q.look.style === 'painted' && q.look.preset === 'custom';
  if (painted && m.upper.n > 150 && m.lower.n > 150) out.push(check('art', 'clarte-incisives-sup-sur-inf', luma(m.upper) / luma(m.lower), 0.84, 1.2));
  if (painted && m.upper.n > 150 && q.teeth.yellowing < 0.5) out.push(check('art', 'chaleur-email-rouge-moins-bleu', (m.upper.r - m.upper.b) / m.upper.n, 12, 90));
  if (painted && m.tongue.n > 600) out.push(check('art', 'relief-langue-contraste', Math.sqrt(Math.max(0, m.tongue.y2 / m.tongue.n - luma(m.tongue) ** 2)) / luma(m.tongue), 0.12, 0.6));
  if (painted && m.back.n > 150 && m.front.n > 150) out.push(check('art', 'molaires-en-retrait', luma(m.back) / luma(m.front), 0.2, 0.93));
  // Grande ouverture de face : l'isthme (voile, piliers, luette, paroi) doit se LIRE — un aplat noir ne compte pas.
  if (painted && q.jaw.open >= 0.7 && q.tongue.out < 0.03) {
    const { gb, rgb, window } = R.shaded, M = R.assembly.meshes;
    let inside = 0, throat = 0;
    for (let i = 0; i < gb.w * gb.h; i++) {
      if (!window.id[i]) continue;
      inside++;
      const id = gb.id[i]; if (id && M[id - 1]!.mat === MAT.palate && 0.299 * rgb[3 * i]! + 0.587 * rgb[3 * i + 1]! + 0.114 * rgb[3 * i + 2]! > 30) throat++;
    }
    if (inside > 400) out.push(check('art', 'isthme-lisible-part-de-la-bouche', throat / inside, 0.12, 0.9));
  }
  if (R.assembly.nose) out.push(check('art', 'nez-present-%-image', (100 * m.nose) / m.total, 0.8, 22));
  return out;
}

/**
 * LISIBILITÉ À PETITE TAILLE (bouche ≈ 46 px, l'échelle d'une tête entière) : les lèvres doivent se détacher de la peau (écart de couleur) et la
 * bouche garder une valeur sombre franche (fente ou cavité) par rapport à la peau.
 */
export function checkLegibility(input: Mouth3DInput): Check[] {
  const R = renderMouth(input, { width: 84, height: 64, span: 90 }), m = measure(R);
  const d = Math.hypot(m.lips.r / m.lips.n - m.skin.r / m.skin.n, m.lips.g / m.lips.n - m.skin.g / m.skin.n, m.lips.b / m.lips.n - m.skin.b / m.skin.n);
  const { gb, rgb } = R.shaded, M = R.assembly.meshes, dark: number[] = [];
  for (let i = 0; i < gb.w * gb.h; i++) { const id = gb.id[i]; if (id && M[id - 1]!.mat !== MAT.skin) dark.push(0.299 * rgb[3 * i]! + 0.587 * rgb[3 * i + 1]! + 0.114 * rgb[3 * i + 2]!); }
  dark.sort((a, b) => a - b);
  const p4 = dark[Math.floor(dark.length * 0.04)] ?? 255;
  return [check('art', 'vignette-levres-contre-peau', d, 30, 442), check('art', 'vignette-valeur-sombre-sur-peau', p4 / luma(m.skin), 0, 0.42)];
}
