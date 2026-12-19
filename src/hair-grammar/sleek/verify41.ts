import type { P2 } from '../puff/kit';
import { selfCrossings } from '../buns/verify';
import { at, slice, widthAt } from '../hime/clump';
import type { SleekBuild } from './build';
import { HEM_RANGES } from './hem';
import type { SleekSpec } from './spec';
import type { SleekIssue } from './verify';

/**
 * COUCHE DE VÉRIFICATION DE LA PASSE 41 (ourlet des rideaux du carré et des ondulés), branchée par `verifySleek`. N'agit QUE si `S.hem` est présent (sinon : passe 40, aucune exigence nouvelle).
 * Bornes tirées de MESURES (60 graines × carré / carré ondulé / long ondulé, `docs/HAIR-PASS41-MEASURE.md`), jamais d'une intuition :
 * — STYLE : le bout d'un rideau garde ≥ `TIP_ROUND_MIN` de sa largeur max à 97 % de sa longueur. Avec `hem` : p05 0,56 (carré), 0,75 (ondulés) ; sans `hem` (pointes fines de la passe 40) : médiane 0,22-0,39. Borne 0,40 : sépare les deux populations.
 * — GÉOMÉTRIE : contour de chaque rideau simple ; pointe sous la racine ; marche de longueur entre deux couches voisines ≤ `STEP_MAX` (max mesuré 0,080 H, borne = + 0,01). Garde-fou, pas une cible : la réf. 06 montre 0,012-0,030 H de marche visible (voir les restes).
 * — ANATOMIE : chaque rideau descend d'au moins `BELOW_JAW` sous la mâchoire (le retrait de l'ourlet ne doit jamais remonter une couche au-dessus de la mâchoire : une mèche qui s'arrête à la joue se lit comme une mèche coupée au hasard).
 * — FAMILLE : `cap`, `tail`, `stepAmp` dans `HEM_RANGES`.
 */
export const TIP_ROUND_MIN = 0.4;
export const STEP_MAX = 0.09;
export const BELOW_JAW = 0.1;

/** Largeur du bout à 97 % de la longueur, rapportée à la largeur maximale de la mèche. */
export function tipRoundness(c: Parameters<typeof widthAt>[0]): number {
  let wm = 0; for (let i = 0; i <= 20; i++) wm = Math.max(wm, widthAt(c, i / 20));
  return wm > 0 ? widthAt(c, 0.97) / wm : 0;
}

export function verifyPass41(S: SleekSpec, B: SleekBuild): SleekIssue[] {
  const out: SleekIssue[] = []; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const H = S.hem; if (!H) return out;
  const chk = (name: string, v: number, r: readonly [number, number]): void => { if (!(v >= r[0] - 1e-9 && v <= r[1] + 1e-9)) add('family', `hem.${name} ${Number.isFinite(v) ? v.toFixed(3) : v} hors de la plage ${r[0]}…${r[1]}`); };
  chk('cap', H.cap, HEM_RANGES.cap); chk('tail', H.tail, HEM_RANGES.tail); chk('stepAmp', H.stepAmp, HEM_RANGES.stepAmp);
  if (H.offs.some((side) => side.some((o) => !Number.isFinite(o)))) add('geometry', 'hem.offs contient une valeur non finie');
  for (const sg of [-1, 1] as const) {
    const side = sg > 0 ? 'droit' : 'gauche'; const L = B.curt.filter((c) => c.sg === sg).sort((a, b) => a.k - b.k); const tips: number[] = [];
    L.forEach((c) => {
      const r0 = at(c.clump, 0) as P2; const r1 = at(c.clump, 1) as P2; tips.push(r1[1]);
      if (!(r1[1] > r0[1])) add('geometry', `rideau ${side} ${c.k} : pointe au-dessus de la racine`);
      const sx = selfCrossings(slice(c.clump, 0, 1, 1, 0, 0) as P2[]); if (sx) add('geometry', `rideau ${side} ${c.k} : contour non simple (${sx})`);
      if (r1[1] < S.jawT + BELOW_JAW) add('anatomy', `rideau ${side} ${c.k} : s'arrête à ${(r1[1] - S.jawT).toFixed(3)} H sous la mâchoire (< ${BELOW_JAW}) : l'ourlet l'a remonté`);
      const rd = tipRoundness(c.clump); if (rd < TIP_ROUND_MIN) add('style', `rideau ${side} ${c.k} : bout à ${(rd * 100).toFixed(0)} % de la largeur max (< ${TIP_ROUND_MIN * 100} %) : pointe, pas un bout coupé arrondi`);
    });
    for (let i = 1; i < tips.length; i++) { const d = Math.abs((tips[i] as number) - (tips[i - 1] as number)); if (d > STEP_MAX) add('geometry', `rideau ${side} : marche de ${d.toFixed(3)} H entre deux couches voisines (> ${STEP_MAX})`); }
  }
  return out;
}
