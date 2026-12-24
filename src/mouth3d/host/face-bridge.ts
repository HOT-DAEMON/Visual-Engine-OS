import type { FaceParams } from '../../schema';
import { clamp } from '../math';
import type { Mouth3DInput } from '../schema';

/**
 * Pont `FaceParams.mouth` (moteur 2D, inchangé) → moteur volumétrique : un SOUS-ENSEMBLE des champs (formes, denture, langue, couleur) est traduit.
 * Testé sur des visages du générateur, pas sur les variantes de la grammaire expressive. Correspondance assumée : largeur 0,30 W ↔ 50 mm ; épaisseurs 0–1 ↔ 4–14 mm (sup.) et 5–16 mm (inf.).
 */
export function fromFaceMouth(p: FaceParams, skin?: string): Mouth3DInput {
  const m = p.mouth, D = m.dentition, T = m.oral.tongue;
  return {
    lips: {
      width: clamp((50 * m.width) / 0.3, 36, 72), upper: clamp(4 + 10 * m.upperLip, 3, 14), lower: clamp(5 + 10.5 * m.lowerLip, 4, 16),
      cupid: m.cupid.depth, cupidWidth: m.cupid.width, tubercle: m.cupid.tubercle, curve: clamp(m.curve, -1, 1), asymmetry: m.cornerAsym,
      ...(m.color ? { color: m.color } : {}), eversion: clamp(-m.lips.roll, -1, 1), projection: m.lips.projection, furrows: m.lips.furrows.density,
    },
    jaw: { open: clamp(m.open * 0.85, 0, 1) },
    muscles: { smile: clamp(m.curve * 0.8, 0, 1), frown: clamp(-m.curve * 0.8, 0, 1), pucker: m.shape.pucker, lowerTuck: D.tuck, part: clamp(m.curve * m.open * 2, 0, 1), sneerL: clamp(p.deform.expression.grimace * 0.6, 0, 1) },
    teeth: { family: D.family, seed: D.seed, diastema: D.medianGap * 3, each: Object.fromEntries(D.missing.flatMap((s) => (Math.abs(s) <= 7 ? [[`${s < 0 ? 1 : 2}${Math.abs(s)}`, { missing: true }]] : []))) },
    tongue: { out: T.out, lift: T.lift, curl: T.curl, width: T.bodyWidth, thickness: T.thickness, groove: T.groove },
    ...(skin ? { look: { skin } } : {}),
  };
}
