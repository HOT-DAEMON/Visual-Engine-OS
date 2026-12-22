import { crossings, inside, type P2 } from '../puff/kit';
import { selfCrossings } from '../buns/verify';
import { faceHalfAt } from '../puff/puff';
import { SWEEP_RANGES, type SweepHairSpec } from './spec';
import { sweepShape, type SweepShape } from './shape';

/**
 * VÉRIFICATION DE RENDU de la famille « nappe balayée » : cohérence GÉOMÉTRIQUE, ANATOMIQUE et de STYLE, sur la géométrie (repère s, t). Les seuils sont des GARDE-FOUS DÉDUITS (aucune mesure sur pixels) :
 * ils refusent une coiffure cassée, ils ne jugent pas sa beauté. Les contrôles sur PIXELS sont ceux de la couche commune `scripts/hair-grammar/lib-render-verify.ts` (entrée `sweep`), lancée par tests/hair-pass47.test.ts.
 */
export interface SweepIssue { readonly layer: 'geometry' | 'anatomy' | 'style'; readonly message: string }
/** Zones que la chevelure ne doit jamais couvrir : (s, t) des yeux, du nez, de la bouche, du menton. */
export const KEEP_CLEAR: readonly P2[] = [[-0.16, 0.5], [0.16, 0.5], [-0.24, 0.48], [0.24, 0.48], [0, 0.42], [0, 0.65], [0, 0.8], [-0.12, 0.8], [0.12, 0.8], [0, 0.95]];
/** Largeur minimale (H) de la masse au-delà du visage, à chaque côté, entre le front et le menton : en dessous, le flanc se lit comme une ficelle. */
export const MIN_FLANK = 0.04;
const cv = (a: readonly number[]): number => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) / (m || 1); };

export function verifySweep(S: SweepHairSpec, H: SweepShape = sweepShape(S)): SweepIssue[] {
  const out: SweepIssue[] = []; const add = (layer: SweepIssue['layer'], message: string): void => { out.push({ layer, message }); };
  const all = [H.ring, H.backing, H.partLine, ...H.pieces.map((p) => p.ring)];
  if (all.some((r) => r.some(([s, t]) => !Number.isFinite(s) || !Number.isFinite(t)))) add('geometry', 'coordonnée non finie');
  const x = selfCrossings(H.ring); if (x > 0) add('geometry', `la silhouette se recoupe (${x})`);
  if (selfCrossings(H.backing) > 0) add('geometry', 'le fond de nuque se recoupe');
  // le dôme couvre le crâne (ellipse 0,45 × 0,46 H) : arc supérieur, côté par côté
  for (let a = -75; a <= 75; a += 5) { const q: P2 = [0.44 * Math.sin((a * Math.PI) / 180), 0.46 - 0.45 * Math.cos((a * Math.PI) / 180)]; if (!inside(H.ring, q)) add('anatomy', `crâne nu à ${a}° (s=${q[0].toFixed(2)}, t=${q[1].toFixed(2)})`); }
  for (const q of KEEP_CLEAR) if (inside(H.ring, q)) add('anatomy', `cheveux sur le visage en s=${q[0]}, t=${q[1]}`);
  for (const t of [0.25, 0.4, 0.6, 0.8, 0.95]) {
    const xs = crossings(H.ring, t); if (!xs.length) { add('geometry', `masse absente à t=${t}`); continue; }
    const half = faceHalfAt(t); if (-(xs[0] as number) - half < MIN_FLANK || (xs[xs.length - 1] as number) - half < MIN_FLANK) add('style', `flanc trop mince à t=${t}`);
  }
  if (H.shineDepths.length < SWEEP_RANGES.teeth[0]) add('style', 'reflet sans dents');
  else if (cv(H.shineDepths) < 0.12) add('style', `dents du reflet régulières (cv ${cv(H.shineDepths).toFixed(2)}) : impression de scie`);
  const tipT = H.tipPoints.map((p) => p[1]); if (Math.max(...tipT) - Math.min(...tipT) < 0.04) add('style', 'pointes toutes à la même hauteur (coupe mécanique)');
  return out;
}
