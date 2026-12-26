import { motifPupilRho, crescentOutline, motifReach, rosetteOutline, rosetteRadii, rosetteRadius } from '../render/eye/iris-motifs';
import { irisFrame } from '../render/eye/iris-strands';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 50 — VÉRIFICATION des motifs d'iris (`iris.detail.motifs`) : géométrie, anatomie, style. Mêmes fonctions que le rendu (`render/eye/iris-motifs.ts`).
 * Les bornes sont INTERPRÉTÉES (aucune référence ne les mesure).
 */
export const MOTIF50 = {
  /** Style : part maximale de la surface de l'iris couverte par les perles d'un même motif (au-delà l'iris se noie). */
  beadCoverMax: 0.45,
  /** Géométrie : sommets d'une rosace à `petals` pétales identiques à 1e-6 près après rotation de 2π / petals. */
  symTol: 1e-6,
} as const;


export function checkMotifs50(eye: EyeSpec): Check[] {
  const out: Check[] = [];
  const mot = eye.iris.detail?.motifs;
  if (mot?.length) {
    const rhoP = motifPupilRho(eye.pupil); const f = irisFrame({ x: 0, y: 0 }, 1, 1, null);
    mot.forEach((m, i) => {
      const tag = `motif-${i}`;
      out.push(check('geometry', `${tag}-in-iris`, '<=', motifReach(m, rhoP), 1.05, `le motif ${i} sort de l’iris (il serait rogné par le limbe)`));
      if (m.kind === 'rosette') {
        const { inner, outer } = rosetteRadii(m, rhoP); out.push(check('geometry', `${tag}-not-hidden`, '>=', outer, rhoP + 0.04, `la rosace ${i} est entièrement sous la pupille (orpheline)`));
        if (m.petals > 1) { let dev = 0; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; dev = Math.max(dev, Math.abs(rosetteRadius(m, rhoP, a) - rosetteRadius(m, rhoP, a + (2 * Math.PI) / m.petals))); } out.push(check('geometry', `${tag}-petal-symmetry`, '<=', dev, MOTIF50.symTol, `la rosace ${i} n’a pas ${m.petals} pétales identiques`)); }
        const pts = rosetteOutline(f, m, rhoP); out.push(check('geometry', `${tag}-outline-finite`, '==', Number(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) && outer > inner), 1, `le contour de la rosace ${i} n’est pas fini`));
      } else if (m.kind === 'crescent') {
        out.push(check('geometry', `${tag}-clear-of-pupil`, '>=', m.rho - m.width / 2, rhoP, `le croissant ${i} passe sous la pupille (la lumière réfléchie borde l’iris)`, 'warn'));
        const pts = crescentOutline(f, m); out.push(check('geometry', `${tag}-outline-finite`, '==', Number(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))), 1, `le contour du croissant ${i} n’est pas fini`));
        out.push(check('style', `${tag}-arc-reads`, '>=', (m.rho * m.span * Math.PI) / 180 / m.width, 3, `le croissant ${i} est trop court pour se lire comme un arc`, 'warn'));
      } else {
        const cover = (m.count * Math.PI * (m.size * m.size) * m.elong) * (1 - 0.3 * m.taper); out.push(check('style', `${tag}-not-flooding`, '<=', cover, MOTIF50.beadCoverMax, `les perles du motif ${i} couvrent plus de 45 % de l’iris (l’iris se noie)`, 'warn'));
      }
    });
  }
  return out;
}
