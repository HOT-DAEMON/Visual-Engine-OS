import { darken, lighten } from '../../core/color';
import type { Lash } from '../../geometry/eye';
import { el } from '../../core/svg';
import { cubicDeriv, norm, type Vec } from '../../geometry/eye/primitives';
import { cubicSides, lashEdges } from '../../geometry/eye/lash-outline';
import { P, smoothThrough } from './helpers';

/**
 * Cil CUBIQUE (cils longs externes) : ligne médiane en Bézier cubique, demi-largeur décroissante
 * jusqu'à la pointe (profil piloté par `tipSharpness`), contour lissé. Renvoie le contour fermé et
 * le bord éclairé le plus proche de la lumière (pour le liseré de brillance).
 */
function cubicLash(l: Lash, lightDir: { x: number; y: number }): { d: string; glint: string } {
  const { left, right } = cubicSides(l);
  const d = `M${P(left[0] as Vec)}${smoothThrough(left)}${smoothThrough(right.slice().reverse())}Z`;
  const t0 = norm(cubicDeriv(l.base, l.ctrl, l.ctrl2 as Vec, l.tip, 0.5));
  const litLeft = -t0.y * lightDir.x + t0.x * lightDir.y >= 0;
  const side = litLeft ? left : right;
  return { d, glint: `M${P(side[0] as Vec)}${smoothThrough(side)}` };
}

/**
 * Liseré de brillance (`gloss`) : un fibre fine montre un reflet directionnel sur le bord tourné
 * vers la lumière — on redessine simplement, en plus fin et plus clair, celui des deux bords du
 * cil (déjà calculés pour le remplissage) dont la normale est la plus alignée avec la lumière.
 * Approximation légère assumée, pas un calcul d'éclairage physique sur une fibre cylindrique.
 */
function glossPath(l: Lash, lightDir: { x: number; y: number }): string {
  if (l.ctrl2) return cubicLash(l, lightDir).glint;
  const e = lashEdges(l);
  const lit = e.nx * lightDir.x + e.ny * lightDir.y >= 0;
  const [a, c] = lit ? [e.bl, e.c1] : [e.br, e.c2];
  return `M${P(a)}Q${P(c)} ${P(l.tip)}`;
}

/**
 * Assemble un groupe de cils complet : remplissage (avec variation de luminosité par cil, voir
 * `colorJitter`) et, si `gloss > 0`, un liseré de brillance directionnel par-dessus.
 */
export function renderLashGroup(
  lashes: readonly Lash[],
  baseColor: string,
  opacity: number,
  gloss: number,
  lightDir: { x: number; y: number },
): string[] {
  const fills = lashes.map((l) => {
    const d = l.ctrl2
      ? cubicLash(l, lightDir).d
      : (() => {
          const e = lashEdges(l);
          return `M${P(e.bl)}Q${P(e.c1)} ${P(l.tip)}Q${P(e.c2)} ${P(e.br)}Z`;
        })();
    const color = l.colorJitter === 0 ? baseColor : l.colorJitter > 0 ? lighten(baseColor, l.colorJitter) : darken(baseColor, -l.colorJitter);
    return el('path', { d, fill: color, 'fill-opacity': opacity });
  });
  if (gloss <= 0) return fills;
  const glossColor = lighten(baseColor, 0.55);
  const glints = lashes.map((l) =>
    el('path', {
      d: glossPath(l, lightDir),
      fill: 'none',
      stroke: glossColor,
      'stroke-width': Math.max(0.3, l.baseWidth * 0.22),
      'stroke-opacity': gloss * opacity * 0.85,
      'stroke-linecap': 'round',
    }),
  );
  return [...fills, ...glints];
}
