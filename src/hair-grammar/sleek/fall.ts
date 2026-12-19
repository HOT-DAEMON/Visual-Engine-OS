import { at, widthAt, type Clump } from '../hime/clump';
import { faceHalfAt } from '../puff/puff';
import type { P2 } from '../puff/kit';
import { makeLock } from '../strand/geometry';
import { prng } from '../vec';
import { NECK_CLEAR, type Lock } from './outline';
import type { SleekSpec } from './spec';

/**
 * RETOMBÉE FOURCHUE DES LONGS LISSES (passe 38). Constat de la passe 37 : la retombée d'un long `sleek` est un RECTANGLE à bords parallèles — chaque rideau est UNE mèche de largeur pleine du tiers haut jusqu'à une queue courte, donc deux bords verticaux et une pointe.
 * Un cheveu long droit ne tombe pas en une dalle : la masse se SCINDE en sous-mèches qui divergent (sous-groupes du TODO « disposition spatiale »), de longueurs inégales, dont les pointes dessinent un ourlet en dents irrégulières et dont le bord extérieur s'évase.
 * Ici chaque mèche de rideau assez longue (`tipT ≥ jawT + 0,28`) porte 1 ou 2 FOURCHES : une sous-mèche naît SUR la mèche mère (racine = point de la mère à `split`, direction = tangente de la mère : aucune couture), diverge vers l'extérieur (`spread`) ou l'intérieur (plus courte), est plus étroite (`childW` × largeur de la mère) et finit en queue longue.
 * Descripteurs (`FallSpec`), tous DÉDUITS (aucune référence de long lisse mesurée : seule 60, longs courts) : `split` (où la mère se scinde, fraction de sa longueur), `spread` (écartement des pointes, H), `drop` (raccourcissement des sous-mèches, fraction de la longueur restante), `childW`, `two` (probabilité d'une 2ᵉ fourche).
 * Même contraintes anatomiques que la mère : le bord intérieur de chaque sous-mèche reste hors du visage (0,8 × demi-largeur du visage) et du cou (`NECK_CLEAR`), par repoussage de la pointe. Flux aléatoire PROPRE (`seed × 7919 + 211`) : aucune graine existante ne bouge.
 * `FallSpec` et `FALL_RANGES` sont définis dans `spec.ts` (la spécification ne dépend pas du module de géométrie).
 */
const MIN_LONG = 0.28;   // la mère doit descendre de ≥ 0,28 H sous la mâchoire pour se scinder

/** Angle (° à la verticale, + vers la droite de l'image) de la tangente de la mère en u. */
const angleAt = (cl: Clump, u: number): number => { const a = at(cl, Math.max(0, u - 0.04)); const b = at(cl, Math.min(1, u + 0.04)); return (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI; };

export function forkLocks(S: SleekSpec, curt: readonly (Lock & { k: number })[]): Lock[] {
  const F = S.fall; if (!F || !S.finish || S.wavy || S.hem) return [];   // rejeu : sans `fall` (ou ondulés) aucune fourche ; passe 41 : pas non plus sur un carré à ourlet (`S.hem`) : un carré est COUPÉ net, la retombée fourchue est celle des longs (elle y faisait les pointes aiguës du bas : 47 % d'aigus mesurés)
  const g = prng(S.seed * 7919 + 211); const out: Lock[] = [];
  for (const par of curt) {
    const root0 = at(par.clump, 0) as P2; const tip0 = at(par.clump, 1) as P2; if (tip0[1] < S.jawT + MIN_LONG) continue;
    const nKid = g() < F.two ? 2 : 1; const rem = tip0[1] - root0[1]; const sg = par.sg; const w0 = Math.max(...Array.from({ length: 11 }, (_, i) => widthAt(par.clump, i / 10)));
    for (let j = 0; j < nKid; j++) {
      const out_ = j === 0;   // la 1ʳᵉ fourche s'ouvre vers l'extérieur, la 2ᵉ vers l'intérieur (plus courte)
      const ub = F.split + (g() - 0.5) * 0.1; const rt = at(par.clump, ub) as P2; const jit = g(); const spr = F.spread * (out_ ? 1 : 0.55) * (0.8 + 0.4 * jit);
      const tipT = tip0[1] - rem * F.drop * (out_ ? 0.5 + g() : 1.0 + g()) * 0.5; let tipS = tip0[0] + sg * (out_ ? spr : -spr * 0.8);
      const peakW = Math.max(0.018, F.childW * w0 * (0.85 + 0.3 * g())); const tail = Math.min(0.55 * (tipT - rt[1]), 0.22 + 0.2 * g()); const fanTop = angleAt(par.clump, ub); const fanTip = sg * (out_ ? 3 + 5 * g() : -(2 + 4 * g()));
      const mk = (ts: number): Clump => makeLock({ root: rt, tip: [ts, tipT], fanTop, fanTip, peakW, tail, uPeak: 0.22, rootK: 0.5, n: 28 });
      let clump = mk(tipS);
      for (let it = 0; it < 6; it++) {   // même repoussage que la mère : bord intérieur hors du visage et du cou
        let need = 0; for (let i = 8; i <= 28; i++) { const u = i / 28; const q = at(clump, u); if (q[1] < S.jawT) continue; const inner = Math.abs(q[0]) - widthAt(clump, u) / 2; need = Math.max(need, q[1] <= 1 ? 0.8 * faceHalfAt(q[1]) - inner : NECK_CLEAR - inner); }
        if (need <= 0) break; tipS += sg * need; clump = mk(tipS);
      }
      out.push({ layer: 0, s: rt[0], sg, clump });
    }
  }
  return out;
}
