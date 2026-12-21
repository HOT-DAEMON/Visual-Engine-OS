import { inside, type P2 } from '../puff/kit';
import { at, slice, widthAt, type Clump } from '../hime/clump';
import { selfCrossings } from '../buns/verify';
import type { SleekBuild } from './build';
import { BLADE_MAXW } from './blade45';
import type { SleekIssue } from './verify';
import type { SleekSpec } from './spec';

/**
 * COUCHE DE VÉRIFICATION DE LA PASSE 45 (frange en panneaux de la réf. 04, lames à largeur variable), branchée par `verifySleek`. N'agit QUE si `S.panel45` (sans : régime de la passe 44 inchangé ; le carré garde la coupe franche de la réf. 60). Sur la SORTIE (mèches construites), jamais sur la spécification.
 *  — GÉOMÉTRIE : le contour de chaque panneau, sous-mèche et lame de rideau est un polygone simple ; aucune largeur au-delà de `BLADE_MAXW` ; la racine de chaque sous-mèche est DANS le contour de sa mère (elle naît d'elle, elle ne flotte pas).
 *  — ANATOMIE : aucune pointe de frange / de sous-mèche sous la ligne des cils (0,427 H au centre, 0,5 H sur les côtés) ; une sous-mèche ne dépasse pas sa mère de plus de `P45.kidOver` H.
 *  — STYLE : (1) les largeurs de panneau ne sont pas égales (cv ≥ `P45.widthCv`, observé 0,55 sur les fragments de la 04 : borne basse très large) ; (2) les pointes sont de AU MOINS deux classes (aiguë / lame / coupée), aucune classe au-delà de `P45.classMax` des mèches avant ; (3) les hauteurs de pointe ne sont pas alignées (écart-type ≥ `P45.tipStd`, sinon c'est la coupe franche de la 60, pas le régime 04) ; (4) la frange a des sous-mèches (au moins une).
 * Bornes : DÉDUITES de l'observation à l'œil des gros plans de la 04 et calibrées sur la sortie du moteur (60 graines, docs/HAIR-PASS45-MEASURE.md) ; la 04 ne fournit qu'une image et n = 8 fragments mesurés.
 */
export const P45 = { widthCv: 0.12, classMax: 0.8, tipStd: 0.004, kidOver: 0.09, lash: 0.427, lashSide: 0.5, minKids: 1 } as const;
const EDGE = (s: number): number => (Math.abs(s) < 0.27 ? P45.lash : P45.lashSide);
const wMax = (c: Clump): number => { let m = 0; for (let i = 0; i <= 20; i++) m = Math.max(m, widthAt(c, i / 20)); return m; };
const mean = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const cvOf = (a: readonly number[]): number => { const m = mean(a); return m > 1e-9 ? Math.sqrt(mean(a.map((x) => (x - m) ** 2))) / m : 0; };
const stdOf = (a: readonly number[]): number => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
const ringOf = (c: Clump): P2[] => slice(c, 0, 1, 1, 0, 0) as P2[];
/** Classe de pointe d'après la largeur à 95 % de la mèche / largeur max (la largeur AU bout est nulle pour les aiguilles et les lames) : aiguille (< 0,12), lame (< 0,4), coupée. Mesuré sur 10 têtes : ≈ 20 % / 55 % / 25 %. */
export const tipClass = (c: Clump): 'needle' | 'blade' | 'cut' => { const r = widthAt(c, 0.95) / Math.max(1e-9, wMax(c)); return r < 0.12 ? 'needle' : r < 0.4 ? 'blade' : 'cut'; };

export interface Panel45Metrics { readonly widthCv: number; readonly classShare: number; readonly nClasses: number; readonly tipStd: number; readonly nKids: number; readonly maxW: number; readonly maxPanelW: number; readonly lashExcess: number; readonly kidOver: number; readonly kidOut: number; readonly nonSimple: number }
export function panel45Metrics(B: SleekBuild): Panel45Metrics {
  const front = B.bang.filter((b) => b.layer === 0); const all = [...B.bang, ...B.kids, ...B.curt, ...B.fork];
  const ws = front.map((b) => wMax(b.clump)); const cls = front.map((b) => tipClass(b.clump)); const cnt = new Map<string, number>(); cls.forEach((k) => cnt.set(k, (cnt.get(k) ?? 0) + 1));
  const tips = front.filter((b) => Math.abs((at(b.clump, 1) as P2)[0]) < 0.27).map((b) => (at(b.clump, 1) as P2)[1]);
  let lashExcess = 0; for (const L of [...B.bang, ...B.kids]) { const q = at(L.clump, 1) as P2; lashExcess = Math.max(lashExcess, q[1] - EDGE(q[0])); }
  let kidOver = 0; let kidOut = 0; for (const K of B.kids) { const m = K.mother.clump; kidOver = Math.max(kidOver, (at(K.clump, 1) as P2)[1] - (at(m, 1) as P2)[1]); if (!inside(ringOf(m), at(K.clump, 0) as P2)) kidOut++; }
  return {
    widthCv: cvOf(ws), classShare: Math.max(0, ...[...cnt.values()]) / Math.max(1, cls.length), nClasses: cnt.size, tipStd: stdOf(tips), nKids: B.kids.length, maxW: Math.max(0, ...all.map((b) => wMax(b.clump))),
    maxPanelW: Math.max(0, ...ws), lashExcess, kidOver, kidOut, nonSimple: all.filter((b) => selfCrossings(ringOf(b.clump)) > 0).length,
  };
}

export function verifyPass45(S: SleekSpec, B: SleekBuild): SleekIssue[] {
  const out: SleekIssue[] = []; if (!S.panel45) return out; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); }; const m = panel45Metrics(B); const K = P45;
  if (m.nonSimple > 0) add('geometry', `${m.nonSimple} mèche(s) de frange / de rideau au contour qui se recoupe`);
  if (m.maxW > BLADE_MAXW + 0.01) add('geometry', `mèche de ${m.maxW.toFixed(3)} H de large (> ${BLADE_MAXW + 0.01}) : un paquet, pas une lame`);
  if (m.kidOut > 0) add('geometry', `${m.kidOut} sous-mèche(s) dont la racine est hors du contour de sa mère : elle ne naît pas d'elle`);
  if (m.lashExcess > 0.012) add('anatomy', `pointe de frange ${m.lashExcess.toFixed(3)} H sous la ligne des cils (> 0,012)`);
  if (m.kidOver > K.kidOver) add('anatomy', `sous-mèche qui dépasse sa mère de ${m.kidOver.toFixed(3)} H (> ${K.kidOver})`);
  if (m.widthCv < K.widthCv) add('style', `panneaux de largeur presque égale (cv ${m.widthCv.toFixed(2)} < ${K.widthCv}) : des planches, pas des mèches (réf. 04 : cv ≈ 0,55)`);
  if (m.nClasses < 2 || m.classShare > K.classMax) add('style', `pointes d'une seule classe (${(100 * m.classShare).toFixed(0)} % de la même, ${m.nClasses} classe(s)) : la 04 mêle pointes aiguës et bouts coupés`);
  if (m.tipStd < K.tipStd) add('style', `pointes de frange alignées (écart-type ${m.tipStd.toFixed(4)} H < ${K.tipStd}) : c'est la coupe franche de la 60, pas les panneaux de la 04`);
  if (m.nKids < K.minKids) add('style', `aucune sous-mèche : les panneaux de la 04 se subdivisent`);
  return out;
}
