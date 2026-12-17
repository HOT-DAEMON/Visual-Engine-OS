import { applyArchetype } from '../archetypes';
import { applyExpression } from '../expressions';
import { followRho, followScale, irisPupilRho } from '../geometry/eye';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 43 — vérification du suivi de la pupille (`iris.pupilFollow`, EYE-05 × EYE-04) : géométrie, anatomie, style. Lit les mêmes valeurs que le rendu : `raw` = œil tel que demandé,
 * `eye` = œil effectif (`resolveEye`), dont les positions radiales ont déjà été déplacées par `followIris`. Rien n'est émis quand le suivi est absent ou nul.
 */
export const PUPIL_FOLLOW_MIN_SHIFT_PX = 0.5;   // déplacement radial minimal pour que le suivi se voie (en pixels d'iris : Δρ × rayon horizontal)

export function checkPupilFollow(raw: EyeSpec, eye: EyeSpec, irisRx: number): Check[] {
  const k = raw.iris.pupilFollow ?? 0; if (k <= 0) return [];
  const posed = applyExpression(applyArchetype(raw));
  const rest = irisPupilRho(posed.pupil.shape, posed.pupil.size); const now = irisPupilRho(eye.pupil.shape, eye.pupil.size);
  const out: Check[] = [];
  const rings = eye.iris.layers.map((l, i) => ({ a: raw.iris.layers[i]!, b: l })).filter((p) => p.a.mask !== 'full');
  const vals = rings.flatMap((p) => [p.b.inner, p.b.outer]);
  out.push(check('geometry', 'pupil-follow-finite', '==', Number(vals.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)), 1, 'une position radiale suivie n’est pas finie ou sort de [0, 1]'));
  out.push(check('geometry', 'pupil-follow-limbus-fixed', '==', followRho(1, rest, now, k), 1, 'le limbe a bougé : l’iris ne doit s’étirer qu’entre le bord de la pupille et le limbe'));
  out.push(check('geometry', 'pupil-follow-order', '==', rings.filter((p) => (p.a.inner <= p.a.outer) !== (p.b.inner <= p.b.outer) || (p.a.outer - p.a.inner > 1e-9 && p.b.outer - p.b.inner < -1e-9)).length, 0, 'l’ordre intérieur / extérieur d’une couche a été inversé par le suivi'));
  // Anatomie : un anneau dessiné au-delà du bord de la pupille au repos reste au-delà du bord de la pupille effective (le stroma ne passe pas sous le sphincter).
  const inside = rings.filter((p) => Math.min(p.a.inner, p.a.outer) >= rest - 1e-9 && Math.min(p.b.inner, p.b.outer) < now - 1e-6).length;
  out.push(check('anatomy', 'pupil-follow-rings-outside-pupil', '==', inside, 0, 'un anneau de couleur entre dans la pupille effective alors qu’il était hors de la pupille au repos'));
  // Passe 44 — largeurs radiales : la bande d'arcs et l'écart des braises prennent la pente locale du suivi ; la bande ne déborde pas sous la pupille effective si elle n'y était pas au repos.
  const sc = followScale(rest, now, k); const rd = raw.iris.detail; const ed = eye.iris.detail;
  const bands = [rd?.arcs && ed?.arcs ? { w0: rd.arcs.width, w1: ed.arcs.width, lo: 0.01, hi: 0.2, c0: rd.arcs.ringRho, c1: ed.arcs.ringRho } : null, rd?.embers && ed?.embers ? { w0: rd.embers.spread, w1: ed.embers.spread, lo: 0.02, hi: 0.5, c0: rd.embers.ringRho, c1: ed.embers.ringRho } : null].filter((b): b is NonNullable<typeof b> => b !== null);
  if (bands.length) {
    const wrong = bands.filter((b) => Math.abs(b.w1 - Math.min(b.hi, Math.max(b.lo, b.w0 * sc))) > 1e-9).length;
    out.push(check('geometry', 'pupil-follow-width-stretched', '==', wrong, 0, 'la largeur radiale d’une bande d’iris (arcs, braises) ne suit pas la pente locale du suivi de pupille'));
    const under = bands.filter((b) => b.c0 - b.w0 / 2 >= rest - 1e-9 && b.c1 - b.w1 / 2 < now - 1e-6 && b.w1 < b.hi && b.w1 > b.lo).length;   // bande bornée par le schéma : non évaluée (le plafond change sa largeur, pas le suivi)
    out.push(check('anatomy', 'pupil-follow-band-outside-pupil', '==', under, 0, 'une bande d’arcs ou de braises entre dans la pupille effective alors qu’elle était hors de la pupille au repos'));
  }
  if (Math.abs(now - rest) > 1e-6 && rings.length) {
    const shift = Math.max(...rings.map((p) => Math.abs(p.b.outer - p.a.outer))) * irisRx;
    out.push(check('style', 'pupil-follow-shift-visible', '>=', shift, PUPIL_FOLLOW_MIN_SHIFT_PX, 'le suivi déplace les anneaux de moins d’un demi-pixel (paramètre sans effet visible)', 'warn'));
  }
  return out;
}
