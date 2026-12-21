import type { SleekSpec } from './spec';
import type { SleekBuild } from './build';
import type { SleekIssue } from './verify';
import { ROUGH_RANGES } from './rough';
import { slitSeries } from './verify39';
import { TIPW_MAX } from './cut';

/**
 * FORME DES FENTES DE LA SORTIE (passe 40), mesurée comme sur la réf. 60 (`scripts/hair-grammar/measure-pass40.py`) : largeur de chaque fente à 10 % et à 50 % de sa profondeur (colonnes contiguës autour du sommet),
 * rapport w50 / w10 (V parfait ≈ 0,5 ; U ≈ 1), part du bord occupée par les fentes (profondeur > 0,0047 H = 2 px de la 60). Le pas d'échantillonnage du bord est 0,004 H (2 px de la 60 = 0,005 H) : une largeur n'est donc connue qu'à ± 0,004 H.
 */
export interface SlitShape { readonly n: number; readonly depths: readonly number[]; readonly w10: readonly number[]; readonly w50: readonly number[]; readonly share: number; readonly shapeMed: number; readonly wMed: number; readonly depthMed: number; readonly realN: number; readonly realWMed: number }   // `real*` : fentes de profondeur ≥ REAL_DEPTH (au-dessous, la largeur à 10 % est sous le bruit : docs/HAIR-PASS40-MEASURE.md)
export const REAL_DEPTH = 0.01;
const DX = 0.004;
const med = (a: readonly number[]): number => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] as number) : NaN; };
export function slitShape(op: readonly (readonly number[])[]): SlitShape {
  const { ts } = slitSeries(op); const W = 18; const TH = 0.0047;   // même méthode que measure-pass40.py : bord plat = médiane glissante de 61 px = 0,144 H (37 échantillons de 0,004 H), seuil 2 px de la réf. 60 (0,0047 H), léger lissage (σ ≈ 1 px)
  const raw = ts.map((t, i) => { const w = ts.slice(Math.max(0, i - W), i + W + 1).sort((a, b) => a - b); return (w[w.length >> 1] as number) - t; });
  const depth = raw.map((_, i) => 0.25 * (raw[Math.max(0, i - 1)] as number) + 0.5 * (raw[i] as number) + 0.25 * (raw[Math.min(raw.length - 1, i + 1)] as number));
  const pk: number[] = []; for (let i = 1; i < depth.length - 1; i++) if ((depth[i] as number) > TH && (depth[i] as number) >= (depth[i - 1] as number) && (depth[i] as number) > (depth[i + 1] as number) && (pk.length === 0 || i - (pk[pk.length - 1] as number) >= 3)) pk.push(i);
  const run = (i: number, lv: number): number => { let a = i; while (a > 0 && (depth[a - 1] as number) > lv) a--; let b = i; while (b < depth.length - 1 && (depth[b + 1] as number) > lv) b++; return (b - a + 1) * DX; };
  const depths = pk.map((i) => depth[i] as number); const w10 = pk.map((i) => run(i, 0.1 * (depth[i] as number))); const w50 = pk.map((i) => run(i, 0.5 * (depth[i] as number)));
  const share = depth.filter((d) => d > TH).length / Math.max(1, depth.length);
  return { n: pk.length, depths, w10, w50, share, shapeMed: med(w50.map((w, i) => w / Math.max(1e-9, w10[i] as number))), wMed: med(w10), depthMed: med(depths), realN: depths.filter((d) => d >= REAL_DEPTH).length, realWMed: med(w10.filter((_, i) => (depths[i] as number) >= REAL_DEPTH)) };
}

/** Bornes de la coupe franche (passe 40), calibrées sur la SORTIE du moteur (60 graines, mèche longue et carré : docs/HAIR-PASS40-MEASURE.md) et rapprochées de la réf. 60 (n = 9, une image : les bornes sont donc larges). */
export const CUT40 = { share: [0.03, 0.42], shape: [0.2, 0.97], bluntRatio: 0.25, bluntShare: 0.6, wisp: 0.15, minN: 3 } as const;

/** Couche de vérification passe 40 : la frange est une coupe franche (pointes tronquées, pas de dents), les fentes ont la forme observée, les paramètres `cut` sont dans leurs plages. */
export function verifyPass40(S: SleekSpec, B: SleekBuild, tipRatios: readonly number[]): SleekIssue[] {
  const out: SleekIssue[] = []; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const C = S.p39?.cut; if (!C) return out; const K = ROUGH_RANGES;
  const chk = (name: string, v: number, r: readonly [number, number]): void => { if (!(v >= r[0] - 1e-9 && v <= r[1] + 1e-9)) add('family', `p39.cut.${name} ${v.toFixed(4)} hors de la plage ${r[0].toFixed(4)}…${r[1].toFixed(4)}`); };
  chk('gapMed', C.gapMed, K.gapMed); chk('gapSig', C.gapSig, K.gapSig); chk('flat', C.flat, K.flat); chk('jit', C.jit, K.jit);
  if (S.sweep || S.wavy || S.panel45) return out;
  const blunt = tipRatios.filter((r) => r >= CUT40.bluntRatio).length; const wisps = tipRatios.filter((r) => r < CUT40.wisp).length;
  if (tipRatios.length && blunt / tipRatios.length < CUT40.bluntShare) add('style', `frange coupée : ${blunt} mèche(s) sur ${tipRatios.length} à bout franc (≥ ${CUT40.bluntRatio * 100} % de la largeur) : moins de ${CUT40.bluntShare * 100} %, ce sont des pointes, pas une coupe`);
  tipRatios.forEach((r, i) => { if (r > TIPW_MAX + 0.05) add('family', `mèche ${i} : bout à ${(r * 100).toFixed(0)} % de la largeur (> ${(TIPW_MAX + 0.05) * 100} %) : un bloc carré, pas une mèche`); });
  if (wisps > Math.max(2, 0.3 * tipRatios.length)) add('style', `${wisps} mèche(s) effilée(s) sur ${tipRatios.length} : la coupe franche n'en a que quelques-unes (réf. 60 : aucune)`);
  const H = slitShape(B.op);
  if (H.share < CUT40.share[0] || H.share > CUT40.share[1]) add('style', `fentes sur ${(H.share * 100).toFixed(0)} % du bord (borne ${CUT40.share[0] * 100}…${CUT40.share[1] * 100} % ; réf. 60 : 18 %)`);
  if (H.n >= CUT40.minN && (H.shapeMed < CUT40.shape[0] || H.shapeMed > CUT40.shape[1])) add('style', `forme de fente w50 / w10 = ${H.shapeMed.toFixed(2)} hors de ${CUT40.shape[0]}…${CUT40.shape[1]} (réf. 60 : 0,56, V)`);
  return out;
}
