import type { RibbonProfile } from '../ribbon';
import type { P2 } from '../puff/kit';
import { at } from '../hime/clump';
import { buildSleek } from '../sleek/build';
import { verifySleek } from '../sleek/verify';
import { bobProfileOf, napeRing } from '../bob/profile';
import { selfCrossings } from '../buns/verify';
import { faceHalfAt } from '../puff/puff';
import { STRAY_RANGES, strayPaths } from '../sleek/strays';

/** Nombre de croisements entre segments NON adjacents d'une polyligne OUVERTE (`selfCrossings` ferme le contour : le segment de fermeture ferait de fausses boucles). */
function openCrossings(p: readonly P2[]): number {
  let n = 0; const X = (a: P2, b: P2, c: P2, d: P2): boolean => { const o = (u: P2, v: P2, w: P2): number => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  for (let i = 0; i < p.length - 1; i++) for (let j = i + 2; j < p.length - 1; j++) if (X(p[i] as P2, p[i + 1] as P2, p[j] as P2, p[j + 1] as P2)) n++;
  return n;
}
import { WAVY_MEASURED as WM } from './refs';
import { WAVY_RANGES, wavyToSleek, type WavySpec } from './spec';

/**
 * COUCHE DE VÉRIFICATION DE LA FAMILLE « ONDULÉS À FRANGE RIDEAU » (passe 33). Quatre couches sur la SORTIE (mèches construites), jamais sur la spécification seule.
 * Les trois premières sont celles de `sleek` (`verifySleek`, avec les contrôles de frange DROITE désactivés quand `sweep` est présent : leur hauteur / écart de pointes n'ont pas de sens sur un rideau) ; propres à la famille :
 *  GÉOMÉTRIE : anneau de nuque simple ; AUCUNE mèche ne se recoupe elle-même (une onde trop forte fait une boucle : `maxSwingAmp` doit l'empêcher).
 *  ANATOMIE  : la frange COUVRE les tempes (pointe la plus externe de chaque aile ≥ 0,30 H de l'axe : sinon le crâne apparaît entre la frange et les rideaux, constaté sur le premier rendu) ; le bord de frange ne descend jamais sous 0,52 H (yeux) et reste ≤ 0,44 au centre.
 *  STYLE     : voir `verifySleek` (bandes de ton, reflets plus clairs que le corps).
 *  FAMILLE (espace des descripteurs) : on MESURE sur les mèches produites (a) le bord de frange au centre et à la tempe (le front est plus OUVERT au centre qu'aux tempes : écart ≥ 0,08 H, plages de `refs.ts`), (b) l'AMPLITUDE d'onde de l'axe des rideaux
 *     (écart quadratique à une parabole : l'onde seule, sans la dérive), (c) la raie, (d) l'ourlet. Un style ondulé doit AUSSI avoir des ondes : une amplitude mesurée presque nulle sort de la famille (c'est un carré lisse).
 */
export interface WavyIssue { readonly layer: 'geometry' | 'anatomy' | 'style' | 'family'; readonly detail: string }
export interface WavyDescriptors { readonly edgeCentre: number; readonly edgeTemple: number; readonly reach: readonly [number, number]; readonly partOff: number; readonly waveRms: number; readonly hemL: number; readonly hemR: number }
const rms = (a: readonly number[]): number => Math.sqrt(a.reduce((x, y) => x + y * y, 0) / (a.length || 1));
/** Écart quadratique (H) de l'axe d'une mèche à sa parabole des moindres carrés : l'onde seule. Axe paramétré par t (les mèches de rideau descendent). */
function waveResidual(pts: readonly P2[]): number {
  const n = pts.length; if (n < 8) return 0; const X = pts.map((p) => p[1]); const Y = pts.map((p) => p[0]);
  // moindres carrés d'une parabole y = a + b x + c x² (système 3×3 par Cramer)
  let s0 = n, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0; for (let i = 0; i < n; i++) { const x = X[i] as number; const y = Y[i] as number; s1 += x; s2 += x * x; s3 += x ** 3; s4 += x ** 4; t0 += y; t1 += x * y; t2 += x * x * y; }
  const det = (m: number[][]): number => (m[0] as number[])[0]! * ((m[1] as number[])[1]! * (m[2] as number[])[2]! - (m[1] as number[])[2]! * (m[2] as number[])[1]!) - (m[0] as number[])[1]! * ((m[1] as number[])[0]! * (m[2] as number[])[2]! - (m[1] as number[])[2]! * (m[2] as number[])[0]!) + (m[0] as number[])[2]! * ((m[1] as number[])[0]! * (m[2] as number[])[1]! - (m[1] as number[])[1]! * (m[2] as number[])[0]!);
  const A = [[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]]; const D = det(A); if (Math.abs(D) < 1e-12) return 0;
  const col = (k: number): number => det(A.map((r, i) => r.map((v, j) => (j === k ? [t0, t1, t2][i] as number : v))));
  const a = col(0) / D, b = col(1) / D, c = col(2) / D; return rms(pts.map((p) => p[0] - (a + b * p[1] + c * p[1] * p[1])));
}
export function wavyDescriptors(W: WavySpec): WavyDescriptors {
  const S = wavyToSleek(W); const B = buildSleek(S); const front = B.bang.filter((b) => b.layer === 0);
  const tips = front.map((b) => at(b.clump, 1) as P2);
  const near = tips.filter((p) => Math.abs(p[0] - S.partOff) < 0.16); const far = tips.filter((p) => Math.abs(p[0] - S.partOff) > 0.28);
  const side = (sg: number): number => Math.max(...front.filter((b) => b.sg === sg).map((b) => Math.abs((at(b.clump, 1) as P2)[0])));
  const lowest = (sg: number): number => Math.max(...B.curt.filter((c) => c.sg === sg).map((c) => (at(c.clump, 1) as P2)[1]));
  const res = B.curt.map((c) => { const pts: P2[] = []; for (let i = 3; i <= 40; i++) pts.push(at(c.clump, i / 40) as P2); return waveResidual(pts); });
  return { edgeCentre: near.length ? Math.max(...near.map((p) => p[1])) : NaN, edgeTemple: far.length ? Math.max(...far.map((p) => p[1])) : NaN, reach: [side(-1), side(1)], partOff: S.partOff, waveRms: res.reduce((a, b) => a + b, 0) / (res.length || 1), hemL: lowest(-1), hemR: lowest(1) };
}
/** Bornes de la famille. Chaque ligne dit d'où elle vient. */
export const WAVY_BOUNDS = {
  edgeCentre: [WM.open[0] - 0.04, WM.open[1] + 0.1] as const,   // bord au centre : `open` ± dents de pointes (0,04) ; haut +0,1 : les pointes de la mèche la plus proche de la raie sont rabaissées par `edgeJit` et la pente
  edgeTemple: [WM.edge[0] - 0.08, 0.5] as const,   // bord à la tempe ; 0,5 : sous les yeux = mèche sur le visage
  reach: 0.3,   // pointe la plus externe ≥ 0,30 H de l'axe (la frange couvre les tempes)
  open: 0.05,   // écart minimal bord tempe − bord centre : le front s'ouvre au centre (06 : 0,18 lu à l'œil ; `edge` ≥ `open` + 0,12 par construction, moins la gigue des pointes)
  waveRms: [0.002, 0.06] as const,   // l'axe d'une mèche ondule : ≥ 2 mm de H ; au-delà, boucle
  hem: [WM.hemBob[0] - 0.1, WM.hemLong[1] + 0.12] as const,
} as const;
export function verifyWavy(W: WavySpec, P?: RibbonProfile): WavyIssue[] {
  const out: WavyIssue[] = []; const add = (layer: WavyIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const S = wavyToSleek(W); const B = buildSleek(S); const prof = P ?? bobProfileOf(B);
  for (const i of verifySleek(S, prof)) add(i.layer, i.detail);
  const nape = napeRing(B); const nx = selfCrossings(nape); if (nx) add('geometry', `anneau de nuque non simple : ${nx} croisement(s)`);
  for (const L of [...B.bang, ...B.curt]) { const c = L.clump.c; const pts = c.map((p) => [p[0], p[1]] as P2); if (openCrossings(pts) > 0) { add('geometry', `mèche s=${L.s.toFixed(2)} : l'axe se recoupe (boucle d'onde)`); break; } }
  const D = wavyDescriptors(W); const K = WAVY_BOUNDS;
  if (!(D.reach[0] >= K.reach && D.reach[1] >= K.reach)) add('anatomy', `la frange ne couvre pas les tempes : portée ${D.reach[0].toFixed(2)} / ${D.reach[1].toFixed(2)} H (≥ ${K.reach})`);
  if (!(D.edgeTemple <= K.edgeTemple[1])) add('anatomy', `bord de frange à la tempe t=${D.edgeTemple.toFixed(2)} : sous les yeux`);
  if (!(D.edgeCentre >= K.edgeCentre[0] && D.edgeCentre <= K.edgeCentre[1])) add('family', `bord de frange au centre ${D.edgeCentre.toFixed(2)} hors de la famille [${K.edgeCentre[0].toFixed(2)}, ${K.edgeCentre[1].toFixed(2)}]`);
  if (!(D.edgeTemple >= K.edgeTemple[0])) add('family', `bord à la tempe ${D.edgeTemple.toFixed(2)} trop haut (< ${K.edgeTemple[0].toFixed(2)})`);
  if (!(D.edgeTemple - D.edgeCentre >= K.open)) add('family', `front pas ouvert au centre : écart bord tempe − centre ${(D.edgeTemple - D.edgeCentre).toFixed(2)} H (≥ ${K.open})`);
  if (!(D.waveRms >= K.waveRms[0] && D.waveRms <= K.waveRms[1])) add('family', `ondulation de l'axe ${D.waveRms.toFixed(4)} H hors de la famille [${K.waveRms[0]}, ${K.waveRms[1]}]`);
  for (const [n, h] of [['gauche', D.hemL], ['droit', D.hemR]] as const) if (!(h >= K.hem[0] && h <= K.hem[1])) add('family', `ourlet ${n} ${h.toFixed(3)} H hors de la famille [${K.hem[0].toFixed(2)}, ${K.hem[1].toFixed(2)}]`);
  const R = WAVY_RANGES; for (const k of ['partOff', 'open', 'angle', 'waveAmp', 'waveCycles', 'coherence', 'flick', 'cgrow', 'depth'] as const) { const v = W[k]; const [a, b] = R[k] as readonly [number, number]; if (v < a - 1e-9 || v > b + 1e-9) add('family', `${k} ${v.toFixed(3)} hors de la plage ${a}…${b}`); }
  // — OMBRE PORTÉE (passe 34) — espace des descripteurs : les grandeurs restent dans les plages de la famille ; sortie peinte : chaque ombre est découpée, semi-transparente, plus sombre que le corps des mèches, et il y en a (une tête ondulée sans aucune ombre est plate).
  const C = W.cast;
  for (const [v, [a, b], n] of [[C.d, R.castD, 'd'], [C.a, R.castA, 'a'], [C.gray, R.castGray, 'gris'], [C.max, R.castMax, 'max']] as const) if (v < a - 1e-9 || v > b + 1e-9) add('family', `ombre portée ${n} ${v.toFixed(3)} hors de la plage [${a}, ${b}]`);
  const shadows = (prof.accessories ?? []).filter((x) => x.kind.endsWith('-cast'));
  if (shadows.length === 0) add('style', 'aucune ombre portée entre mèches : la coiffure est plate');
  for (const x of shadows) { if (!x.clip || x.clip.length < 3) { add('geometry', `ombre ${x.kind} sans découpage : elle déborderait de la silhouette`); break; } if (!(x.opacity !== undefined && x.opacity > 0 && x.opacity <= 1)) { add('style', `ombre ${x.kind} : opacité ${x.opacity} hors de ]0, 1]`); break; } }
  const bodyG = (prof.accessories ?? []).filter((x) => x.kind.endsWith('-band')).map((x) => x.gray ?? 0); const bodyMean = bodyG.length ? bodyG.reduce((a, b) => a + b, 0) / bodyG.length : 60;
  if (shadows.some((x) => (x.gray ?? 255) >= bodyMean)) add('style', `ombre portée plus claire que le corps des mèches (gris moyen ${bodyMean.toFixed(0)}) : elle éclaircirait au lieu d'assombrir`);
  // — FILS VOLANTS (passe 35) — espace des descripteurs + sortie : les cinq grandeurs restent dans les plages MESURÉES (élargies) de `strays.ts` ; les tracés produits sont lus tels quels.
  const Y = W.strays;
  for (const [v, [a, b], n] of [[Y.n, STRAY_RANGES.n, 'n'], [Y.len, STRAY_RANGES.len, 'len'], [Y.curl, STRAY_RANGES.curl, 'curl'], [Y.skew, STRAY_RANGES.skew, 'skew'], [Y.hem, STRAY_RANGES.hem, 'hem']] as const) if (v < a - 1e-9 || v > b + 1e-9) add('family', `fils volants ${n} ${v.toFixed(3)} hors de la plage [${a}, ${b}]`);
  const paths = strayPaths(S, B.curt, [...B.crown, ...B.bang]);
  if (paths.length < 3) add('style', `silhouette fermée : ${paths.length} fil(s) volant(s) émis (≥ 3 attendus ; la référence 06 en porte 17) — la coiffure se lit comme un casque`);
  for (const q of paths) {
    if (q.some((c) => !Number.isFinite(c[0]) || !Number.isFinite(c[1]))) { add('geometry', 'fil volant : point non fini'); break; }
    if (openCrossings(q) > 0) { add('geometry', 'fil volant : l\'axe se recoupe (boucle)'); break; }
    const ext = Math.hypot((q[q.length - 1] as P2)[0] - (q[0] as P2)[0], (q[q.length - 1] as P2)[1] - (q[0] as P2)[1]);
    if (ext > 0.2) { add('anatomy', `fil volant de ${ext.toFixed(2)} H d'étendue : une mèche, pas un fil (max mesuré 0,154 H)`); break; }
    if (q.some((c) => Math.abs(c[0]) < faceHalfAt(Math.min(1, Math.max(0, c[1]))) * 0.98 && c[1] > 0.3 && c[1] < 1)) { add('anatomy', 'fil volant sur le visage'); break; }
  }
  // — REFLETS LE LONG DE LA MÈCHE (passe 36) — espace des descripteurs : `gloss` reste dans ses plages ; sortie peinte : il y a des reflets, plus clairs que le corps, et un cœur plus clair que son halo.
  const G = W.gloss;
  for (const [v, [a, b], n] of [[G.len, R.glossLen, 'len'], [G.kw, R.glossKw, 'kw'], [G.step, R.glossStep, 'step']] as const) if (v < a - 1e-9 || v > b + 1e-9) add('family', `reflet ${n} ${v.toFixed(3)} hors de la plage [${a}, ${b}]`);
  const acc = prof.accessories ?? []; const hl = acc.filter((x) => x.kind.endsWith('-hl')); const core = acc.filter((x) => x.kind.endsWith('-core')); const halo = acc.filter((x) => x.kind.endsWith('-halo'));
  const mean = (a: readonly { gray?: number }[]): number => (a.length ? a.reduce((x, y) => x + (y.gray ?? 0), 0) / a.length : 0);
  if (hl.length === 0) add('style', 'aucun reflet : la matière est mate, la coiffure se lit comme du feutre');
  else if (!(mean(hl) > bodyMean + 20)) add('style', `reflets trop discrets : gris moyen ${mean(hl).toFixed(0)} pour un corps à ${bodyMean.toFixed(0)}`);
  if (core.length && halo.length && !(mean(core) > mean(halo))) add('style', 'le cœur du reflet n\'est pas plus clair que son halo : le reflet n\'a pas de gradation');
  return out;
}
