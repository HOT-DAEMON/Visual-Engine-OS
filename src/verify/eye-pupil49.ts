import { effectivePupilSize, pupilContours, type Vec } from '../geometry/eye';
import { IRIS_FIT } from '../geometry/eye/pupil-shape';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 49 — vérification des PUPILLES MULTIPLES organiques (`pupil.multiple.{taper,aim,scatter,satellite,layout:'orbit'}`) : géométrie, anatomie, style. Lit `pupilContours` (le contour que le rendu dessine).
 * Silencieuse pour une pupille unique. Bornes interprétées (aucune référence ne mesure l'écart entre pupilles) ; chacune porte sa justification.
 */
export const PUPIL49 = {
  /** Anatomie : distance minimale entre les centres de deux pupilles, en part de la somme de leurs rayons équivalents (< 0,85 : elles se touchent et se lisent comme une seule tache). */
  separation: 0.85,
  /** Style : rapport d'aire minimal / maximal entre le plus petit et la maîtresse quand `taper` > 0 (au-dessus de 0,92 le rétrécissement ne se voit pas). */
  taperVisible: 0.92,
} as const;

const area = (c: readonly Vec[]): number => { let a = 0; for (let i = 0; i < c.length; i++) { const p = c[i] as Vec; const q = c[(i + 1) % c.length] as Vec; a += p.x * q.y - q.x * p.y; } return Math.abs(a) / 2; };
const centroid = (c: readonly Vec[]): Vec => ({ x: c.reduce((s, p) => s + p.x, 0) / c.length, y: c.reduce((s, p) => s + p.y, 0) / c.length });

export function checkPupil49(eye: EyeSpec, irisRx: number, irisRy: number): Check[] {
  const m = eye.pupil.multiple; if (m.count <= 1 || eye.pupil.visible === false) return [];
  const out: Check[] = []; const cs = pupilContours(eye.pupil, effectivePupilSize(eye.pupil), irisRx, irisRy, eye.seed).contours;
  out.push(check('geometry', 'multi-count', '==', cs.length, m.count, 'le nombre de contours ne vaut pas `multiple.count`'));
  out.push(check('geometry', 'multi-finite', '==', Number(cs.every((c) => c.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)))), 1, 'un contour de pupille n’est pas fini'));
  out.push(check('geometry', 'multi-inside-iris', '<=', Math.max(...cs.flatMap((c) => c.map((p) => Math.hypot(p.x / irisRx, p.y / irisRy)))), IRIS_FIT, 'une pupille sort de l’iris'));
  const eq = cs.map((c) => Math.sqrt(area(c) / Math.PI)); const ce = cs.map(centroid); let worst = Infinity;
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) worst = Math.min(worst, Math.hypot(ce[i]!.x - ce[j]!.x, ce[i]!.y - ce[j]!.y) / Math.max(1e-6, eq[i]! + eq[j]!));
  out.push(check('anatomy', 'multi-separated', '>=', worst, PUPIL49.separation, 'deux pupilles se touchent : elles se lisent comme une seule tache'));
  const round = eye.pupil.shape === 'round' && (m.satellite === 'same' || m.satellite === 'round');
  const organic = m.taper > 0 || m.scatter > 0 || m.satellite !== 'same' || (m.aim !== 0 && !round);
  out.push(check('style', 'multi-not-clones', '==', Number(organic), 1, 'les pupilles multiples sont des clones identiques (disques à même taille) : ni `taper`, ni `scatter`, ni `satellite`, ni `aim` sur une forme non ronde', 'warn'));
  if (m.taper > 0) out.push(check('style', 'multi-taper-visible', '<=', Math.min(...cs.slice(1).map(area)) / Math.max(1e-9, area(cs[0] as readonly Vec[])), PUPIL49.taperVisible, 'les satellites ne sont pas visiblement plus petits que la maîtresse (`taper` sans effet)', 'warn'));
  if (m.aim !== 0) out.push(check('style', 'multi-aim-visible', '==', Number(!round), 1, '`aim` n’a aucun effet sur un disque rond', 'warn'));
  const d = eye.pupil.depth; out.push(check('style', 'multi-depth', '==', Number(d.core !== null || d.rim !== null), 1, 'les pupilles multiples sont des aplats noirs : ni cœur teinté, ni liseré', 'warn'));
  return out;
}
