import { crossings, inside, type P2 } from '../puff/kit';
import { selfCrossings } from '../buns/verify';
import { faceHalfAt } from '../puff/puff';
import { SWEEP_RANGES, type SweepHairSpec } from './spec';
import { sweepShape, type SweepShape } from './shape';

/**
 * VÉRIFICATION DE RENDU de la famille « nappe balayée » : cohérence GÉOMÉTRIQUE, ANATOMIQUE et de STYLE, sur la géométrie (repère s, t). Les seuils sont des GARDE-FOUS DÉDUITS (aucune mesure sur pixels) :
 * ils refusent une coiffure cassée, ils ne jugent pas sa beauté. Les contrôles sur PIXELS sont ceux de la couche commune `scripts/hair-grammar/lib-render-verify.ts` (entrée `sweep`).
 */
export interface SweepIssue { readonly layer: 'geometry' | 'anatomy' | 'style'; readonly message: string }
/** Zones que la chevelure ne doit jamais couvrir : (s, t) des yeux, du nez, de la bouche, du menton. */
export const KEEP_CLEAR: readonly P2[] = [[-0.16, 0.5], [0.16, 0.5], [-0.24, 0.48], [0.24, 0.48], [0, 0.42], [0, 0.65], [0, 0.8], [-0.12, 0.8], [0.12, 0.8], [0, 0.95], [-0.16, 0.42], [0.16, 0.42]];
/** Largeur minimale (H) de la masse au-delà du visage, à chaque côté, entre le front et le menton : en dessous, le flanc se lit comme une ficelle. */
export const MIN_FLANK = 0.04;
/** Fenêtre de l'oreille côté balayé (mesurée sur le moteur, 8 visages) : doit rester libre quand `tuck`. */
export const EAR_WINDOW: readonly P2[] = [[0.355, 0.54], [0.355, 0.58], [0.34, 0.6]];
const cv = (a: readonly number[]): number => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) / (m || 1); };

export function verifySweep(S: SweepHairSpec, H: SweepShape = sweepShape(S)): SweepIssue[] {
  const out: SweepIssue[] = []; const add = (layer: SweepIssue['layer'], message: string): void => { out.push({ layer, message }); };
  const pieces = [...H.pieces, ...H.under, ...H.backShade];
  if ([H.ring, H.backing, ...pieces.map((p) => p.ring)].some((r) => r.some(([s, t]) => !Number.isFinite(s) || !Number.isFinite(t)))) add('geometry', 'coordonnée non finie');
  for (const q of pieces) if (q.grad && !(Math.hypot(q.grad.b[0] - q.grad.a[0], q.grad.b[1] - q.grad.a[1]) > 0.05)) add('geometry', `dégradé sans axe (${q.kind})`);
  const x = selfCrossings(H.ring); if (x > 0) add('geometry', `la silhouette se recoupe (${x})`);
  if (selfCrossings(H.backing) > 0) add('geometry', 'le fond de nuque se recoupe');
  for (const r of H.flicks) if (selfCrossings(r) > 0) add('geometry', 'une mèche libre se recoupe');
  // le dôme couvre le crâne (ellipse 0,45 × 0,46 H) : arc supérieur, côté par côté
  for (let a = -75; a <= 75; a += 5) { const q: P2 = [0.44 * Math.sin((a * Math.PI) / 180), 0.46 - 0.45 * Math.cos((a * Math.PI) / 180)]; if (!inside(H.ring, q)) add('anatomy', `crâne nu à ${a}° (s=${q[0].toFixed(2)}, t=${q[1].toFixed(2)})`); }
  for (const q of KEEP_CLEAR) if (inside(H.ring, q) || H.flicks.some((r) => inside(r, q))) add('anatomy', `cheveux sur le visage en s=${q[0]}, t=${q[1]}`);
  if (S.tuck) for (const [s, t] of EAR_WINDOW) if (inside(H.ring, [S.side * s, t])) add('anatomy', `oreille couverte en s=${(S.side * s).toFixed(2)}, t=${t}`);
  for (const t of [0.25, 0.4, 0.6, 0.8, 0.95, 1.3]) {
    const xs = crossings(H.ring, t); if (!xs.length) { add('geometry', `masse absente à t=${t}`); continue; }
    if (t > 1) continue;
    const half = faceHalfAt(t); if (-(xs[0] as number) - half < MIN_FLANK || (xs[xs.length - 1] as number) - half < MIN_FLANK) add('style', `flanc trop mince à t=${t}`);
  }
  if (S.templeT - S.hairT < 0.18) add('style', 'lisière presque horizontale (la nappe ne balaie pas)');
  if (H.shineDepths.length < SWEEP_RANGES.teeth[0]) add('style', 'reflet sans dents');
  else if (cv(H.shineDepths) < 0.2) add('style', `dents du reflet régulières (cv ${cv(H.shineDepths).toFixed(2)}) : impression de scie`);
  const tipT = H.tipPoints.map((p) => p[1]); if (Math.max(...tipT) - Math.min(...tipT) < 0.08) add('style', 'pointes toutes à la même hauteur (coupe mécanique)');
  if (H.lockCount < 4) add('style', 'trop peu de grandes mèches');
  return out;
}
