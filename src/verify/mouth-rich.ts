import { contrast, inkTone } from '../face/mouth/ext/ink';
import { inPoly, polyArea, type Poly } from '../face/poly';
import type { MouthExtContext } from './mouth-ext';
import { check, type Check, type VerifyLayer } from './types';

/**
 * VÉRIFICATION 2D des axes de PARITÉ (docs/MOUTH2D-PARITY.md) : gosier, salive, anomalies dentaires, masséters, trait sur peau foncée.
 * Cohérence géométrique (dans la bouche, fini), anatomique (symétrie, position) et de style (lisibilité). Les états absents ne produisent aucun contrôle.
 */
const finite = (x: unknown): boolean => (typeof x === 'number' ? Number.isFinite(x) : Array.isArray(x) ? x.every(finite) : x && typeof x === 'object' ? Object.values(x).every(finite) : true);
const box = (p: Poly): { x0: number; x1: number; y0: number; y1: number } => ({ x0: Math.min(...p.map((q) => q.x)), x1: Math.max(...p.map((q) => q.x)), y0: Math.min(...p.map((q) => q.y)), y1: Math.max(...p.map((q) => q.y)) });
const mid = (p: Poly): number => (box(p).x0 + box(p).x1) / 2;

export function mouthRichChecks(c: MouthExtContext, skin: string): Check[] {
  const { p, ext, base } = c, out: Check[] = [];
  const k = (layer: VerifyLayer, id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { out.push(check(layer, `mouth-rich-${id}`, cmp, v, lim, msg, sev)); };
  k('geometry', 'finite', '>=', finite([ext.isthmus, ext.saliva, ext.cheeks, ext.dentition, ext.oral?.tongue?.dorsum]) ? 1 : 0, 1, 'une coordonnée des axes de parité n\'est pas finie');
  const I = ext.isthmus, hm = base.halfWidth;
  if (I) {
    const cav = box(base.cavity), u = box(I.uvula), tol = 0.04 * base.gapPx;
    k('geometry', 'uvula-in-cavity', '>=', u.y0 >= cav.y0 - tol && u.y1 <= cav.y1 + tol ? 1 : 0, 1, 'la luette sort de la cavité');
    k('anatomy', 'uvula-on-midline', '<=', Math.abs(mid(I.uvula)) / hm, 0.05, 'la luette n\'est pas sur la ligne médiane');
    k('anatomy', 'uvula-short', '<=', (u.y1 - u.y0) / Math.max(1, cav.y1 - cav.y0), 0.45, 'la luette occupe plus de 45 % de la hauteur de la bouche');
    k('anatomy', 'arches-symmetric', '<=', Math.abs(mid(I.front)) / hm, 0.02, 'les arcs du voile sont dissymétriques');
    const [l, r] = I.tonsils;
    if (l && r) k('anatomy', 'tonsils-leave-isthmus', '>=', (r.c.x - r.rx - (l.c.x + l.rx)) / hm, 0.3, 'les amygdales ferment le gosier');
    if (I.presence > 0) k('style', 'isthmus-readable', '>=', Math.abs(polyArea(I.front)) / Math.max(1e-6, Math.abs(polyArea(base.cavity))), 0.08, 'les arcs du gosier sont trop minces pour se lire', 'warn');
  }
  const S = ext.saliva;
  if (S) {
    const low = box(base.lowerLip);
    k('geometry', 'drops-on-lower-lip', '<=', p.mouth.saliva.dropletsAt.some((d) => d.t > 1) ? 0 : S.drops.filter((d) => !inPoly(base.lowerLip, d.c.x, d.c.y) && (d.c.y < low.y0 - 2 || d.c.y > low.y1 + 2)).length, 0, 'une goutte flotte hors de la lèvre inférieure');
    k('anatomy', 'strings-bridge-downwards', '>=', S.strings.every((s) => s.b.y > s.a.y) ? 1 : 0, 1, 'un filament ne relie pas le haut vers le bas');
    if (S.drip) k('geometry', 'drip-above-chin', '<=', S.drip.end.y, c.lm.chinY, 'l\'écoulement dépasse le menton');
  }
  for (const r of ext.cheeks ?? []) k('anatomy', 'cheek-relief-lateral', '>=', Math.abs(r.c.c.x) / hm, 0.95, 'un relief de joue empiète sur la bouche');
  const mode = p.mouth.repr.mode;
  if (['minimal', 'minimalAsym', 'closureLine', 'partial'].includes(mode)) {
    k('style', 'ink-readable-on-skin', '>=', contrast(inkTone(p.mouth.repr.lineColor, p.mouth.color ?? '#b5575f', skin), skin), 1.4, 'le trait de la bouche se confond avec la peau', p.mouth.repr.lineColor ? 'warn' : 'error');
  }
  return out;
}
