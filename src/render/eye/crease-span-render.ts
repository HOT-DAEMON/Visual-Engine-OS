import { el, urlRef } from '../../core/svg';
import { creaseSpanGeometry, cubicAt, type CreaseSpanGeometry, type Cubic, type EdgeIrregularity, type FoldGeometry, type OpeningGeometry, type Vec } from '../../geometry/eye';
import { gradientStop as stop } from '../../materials';
import type { EyeSpec } from '../../schema';
import { P, smoothClosed } from './helpers';

/**
 * EYE-01F (passe 29) — pli palpébral PARTIEL : longueur (`lids.crease.span`) et continuité (`continuity`). Appelé par lids-fold.ts seulement si l'un des deux n'est pas à 1 ; sinon le tracé historique est conservé.
 *   région d'ombre : bord libre et pli de t0 à 1, amincie jusqu'à zéro en t0 (la peau n'est ombrée que là où le sillon existe) ; si seule la continuité change, l'ombre reste celle de l'historique ;
 *   traits : un par tronçon ; en fini non plat, l'extrémité interne du premier tronçon naît de la peau (dégradé de 0 à 1 d'opacité sur la première moitié).
 */
export interface CreaseSpanMarkup { readonly geometry: CreaseSpanGeometry; readonly region: string | null; readonly defs: string[]; readonly strokes: string[] }

export function renderCreaseSpan(
  eye: EyeSpec, g: OpeningGeometry, crease: Cubic, fold: FoldGeometry | null, edges: EdgeIrregularity | null,
  stroke: { readonly color: string; readonly opacity: number; readonly width: number }, flat: boolean, id: string,
): CreaseSpanMarkup {
  const geometry = creaseSpanGeometry(g, crease, eye.lids.crease, fold?.cover ?? 0);
  const defs: string[] = [];
  let region: string | null = null;
  if (geometry.t0 > 0.001) {
    // L'ombre d'insertion S'AMINCIT jusqu'à zéro au début du pli (le sillon naît de la peau) : le haut de la région passe du bord libre au pli sur ~40 % de la part gardée (lissage cubique), sans coupure franche.
    const N = 24; const i0 = Math.round(geometry.t0 * N);
    const edgeAt = (i: number): Vec => (edges ? (edges.upper[Math.round((i / N) * (edges.upper.length - 1))] as Vec) : cubicAt(g.pi, g.u1, g.u2, g.po, i / N));
    const edgePts: Vec[] = []; const top: Vec[] = [];
    for (let i = i0; i <= N; i++) {
      const e = edgeAt(i); const c = cubicAt(crease.p0, crease.p1, crease.p2, crease.p3, i / N);
      const u = Math.min(1, (i - i0) / Math.max(1, 0.4 * (N - i0))); const k = u * u * (3 - 2 * u);
      edgePts.push(e); top.push({ x: e.x + (c.x - e.x) * k, y: e.y + (c.y - e.y) * k });
    }
    region = smoothClosed([...edgePts, ...top.reverse()]);
  }
  const strokes = geometry.pieces.map((p, k) => {
    const c = p.curve; let paint = stroke.color;
    if (k === 0 && !flat && geometry.t0 > 0.001) {
      defs.push(el('linearGradient', { id: `${id}-crease-fade`, gradientUnits: 'userSpaceOnUse', x1: c.p0.x, y1: c.p0.y, x2: c.p3.x, y2: c.p3.y }, [stop(0, stroke.color, 0), stop(0.5, stroke.color, 1)]));
      paint = urlRef(`${id}-crease-fade`);
    }
    return el('path', { id: k === 0 ? `${id}-crease` : `${id}-crease-part-${k}`, d: `M${P(c.p0)}C${P(c.p1)} ${P(c.p2)} ${P(c.p3)}`, fill: 'none', stroke: paint, 'stroke-opacity': stroke.opacity, 'stroke-width': stroke.width, 'stroke-linecap': 'round' });
  });
  return { geometry, region, defs, strokes };
}
