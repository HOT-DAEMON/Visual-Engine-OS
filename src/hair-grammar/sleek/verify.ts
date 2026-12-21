import type { RibbonProfile } from '../ribbon';
import { AXIS_U, CROWN_V, faceHalfAt } from '../puff/puff';
import type { P2 } from '../puff/kit';
import { verifyJointModel } from '../puff/verify';
import { selfCrossings } from '../buns/verify';
import { at, widthAt, type Clump } from '../hime/clump';
import { lockLength } from '../strand/geometry';
import { SLEEK_MEASURED as MS } from './refs';
import { SLEEK_RANGES, type SleekSpec } from './spec';
import { buildSleek } from './build';
import { sleekProfileOf } from './profile';
import { hlContinuity } from './continuity';
import { verifyPass39 } from './verify39';
import { verifyPass40 } from './verify40';
import { CUT_RAISE } from './cut';
import { verifyPass38 } from './verify38';
import { verifyPass41 } from './verify41';
import { verifyPass42 } from './verify42';
import { verifyPass43 } from './verify43';
import { verifyPass45 } from './verify45';
import { verifyPass46 } from './verify46';

/**
 * COUCHE DE VÉRIFICATION DE LA FAMILLE « LONGS LISSES À MÈCHES FUSELÉES » (passe 30) — quatre couches, toutes sur la SORTIE du générateur (mèches, ouverture, anneau, pièces peintes), jamais sur la spécification seule.
 *  GÉOMÉTRIE : anneau et masses pleines simples ; chaque pièce peinte est un polygone simple et fini ; chaque mèche est finie et sa largeur n'est jamais négative.
 *  ANATOMIE  : jonction visage / masse ; bord de frange au-dessus des yeux ; rideaux HORS du visage (bord intérieur > 75 % de la demi-largeur du visage entre mâchoire et menton, hors du cou en dessous : tolérance DÉDUITE) ;
 *              aucune mèche plus large que 0,2 H (une mèche plus large est un paquet, pas une mèche).
 *  STYLE     : 4 bandes de ton décroissantes ; aucun gris > 235 ; chaque mèche a un corps (`-band`) ; les reflets sont PLUS CLAIRS que le corps de leur mèche (≥ +20 de gris) ; les couches matière (band, lit, rim, hl, core) sont toutes présentes ;
 *              les mèches de frange finissent en POINTE (largeur de pointe ≤ 15 % de la largeur max : mesuré 1 px).
 *  FAMILLE (espace des descripteurs) : on MESURE sur les mèches produites la hauteur de frange, l'écart moyen entre pointes, la longueur de queue de chaque mèche de frange et la matière (position, largeur, ombre du reflet),
 *              et on exige qu'ils soient dans les plages mesurées sur les références (refs.ts), élargies des gigues DÉCLARÉES du générateur (paquets : écart ×0,62…2,1, queue ×0,6…1,6). Une variation reste dans la famille, pas seulement « proche en pixels ».
 */
export interface SleekIssue { readonly layer: 'geometry' | 'anatomy' | 'style' | 'family'; readonly detail: string }
export interface SleekDescriptors { readonly bangH: number; readonly tipGap: number; readonly tails: readonly number[]; readonly tipRatios: readonly number[]; readonly nFront: number }
const toST = (u: number, v: number): P2 => [u - AXIS_U, v - CROWN_V];
const signedArea = (r: readonly P2[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as P2)[0] * (r[i] as P2)[1] - (r[i] as P2)[0] * (r[k] as P2)[1]; return a / 2; };
const median = (a: readonly number[]): number => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] as number) : NaN; };
const mean = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0) / (a.length || 1);

/** Longueur (H) de la queue d'une mèche : de l'endroit où la largeur est maximale (premier point à ≥ 97 % du max, côté pointe) à la pointe. */
function tailOf(cl: Clump): number {
  const n = cl.c.length - 1; let wMax = 0; for (let i = 0; i <= n; i++) wMax = Math.max(wMax, widthAt(cl, i / n)); let k = n; for (let i = n; i >= 0; i--) if (widthAt(cl, i / n) >= 0.97 * wMax) { k = i; break; }
  let s = 0; for (let i = k + 1; i <= n; i++) s += Math.hypot((cl.c[i] as P2)[0] - (cl.c[i - 1] as P2)[0], (cl.c[i] as P2)[1] - (cl.c[i - 1] as P2)[1]); return s;
}
export function sleekDescriptors(S: SleekSpec): SleekDescriptors {
  const B = buildSleek(S); const front = B.bang.filter((b) => b.layer === 0).sort((a, b) => (at(a.clump, 1) as P2)[0] - (at(b.clump, 1) as P2)[0]);
  const tips = front.map((b) => at(b.clump, 1)); const centre = tips.filter((p) => Math.abs(p[0]) < 0.27);
  const gaps = centre.slice(1).map((p, i) => p[0] - (centre[i] as P2)[0]);
  const wMaxOf = (c: Clump): number => { let m = 0; for (let i = 0; i <= 20; i++) m = Math.max(m, widthAt(c, i / 20)); return m; };
  return { bangH: median(centre.map((p) => p[1])) - S.domeTop, tipGap: mean(gaps), tails: front.map((b) => tailOf(b.clump)), tipRatios: front.map((b) => widthAt(b.clump, 1) / Math.max(1e-9, wMaxOf(b.clump))), nFront: front.length };
}

/** Plages de la famille (espace des descripteurs). `bangH` : mesuré 0,56-0,70 H (réf. 60), élargi de 0,05 par le dôme relevé (`lift`, déduit). */
export const SLEEK_BOUNDS = {
  bangH: [MS.bangH[0] - 0.05, MS.bangH[1] + 0.12] as const,   // ÉCART CONNU : `fringeT` est emprunté aux chignons (même cadre de calotte) ; `lift` relève le dôme (déduit) → la hauteur de frange dépasse la plage mesurée : cf. docs/HAIR-SLEEK-FAMILY.md
  tipGap: [MS.tipSpacing[0] * 0.62, MS.tipSpacing[1] * 2.1] as const,
  tail: [MS.tail[0] * 0.6 * 0.85, MS.tail[1] * 1.6 * 1.15] as const,
  tipRatio: 0.15, maxLockW: 0.2, minFront: 6,
  curtainHlAspect: 1.0,   // passe 37 : rapport largeur / hauteur moyen des reflets de rideau (finition). MESURÉ sur 120 graines par famille : rubans 0,05-0,70 (sleek) et 0,06-0,49 (carré) ; lentille en travers 1,52-5,01 (sleek) et 1,56-4,59 (carré). Borne = 1,0 : plus large que haut = en travers de la mèche
  hlAlign39: 0.34,   // passe 39 : même descripteur, bornes élargies par l'ondulation voulue de la bande (`cap.wobble`). MESURÉ sur 80 graines : max 0,273 (médiane 0,095) ; lentilles par mèche médiane 0,282. Borne = max mesuré + 0,07.
  hlAlign: 0.28,   // passe 32 : alignement des morceaux de reflet de calotte (écart à une parabole / épaisseur). MESURÉ sur 60 graines : bande commune max 0,247 (médiane 0,031) ; lentilles par mèche médiane 0,317, min 0,080. Borne = max mesuré + 0,03.
} as const;

export function verifySleek(S: SleekSpec, P: RibbonProfile = sleekProfileOf(buildSleek(S))): SleekIssue[] {
  const out: SleekIssue[] = []; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); }; const B = buildSleek(S);
  // — GÉOMÉTRIE —
  if (!B.ring.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) add('geometry', 'point non fini dans l\'anneau');
  const sx = selfCrossings(B.ring); if (sx) add('geometry', `anneau non simple : ${sx} croisement(s)`); if (signedArea(B.ring) === 0) add('geometry', 'aire nulle');
  P.solids?.forEach((m, i) => { const c = selfCrossings(m.ring.map((p) => toST(p[0], p[1]))); if (c) add('geometry', `masse pleine ${i} non simple (${c})`); });
  (P.accessories ?? []).forEach((a, i) => { const r = a.ring.map((p) => toST(p[0], p[1])); if (!r.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) add('geometry', `accessoire ${i} (${a.kind}) non fini`); else if (selfCrossings(r) > 0) add('geometry', `accessoire ${i} (${a.kind}) non simple`); });
  for (const L of [...B.bang, ...B.crown, ...B.curt]) for (let i = 0; i <= 10; i++) if (!(widthAt(L.clump, i / 10) >= 0) || !Number.isFinite(widthAt(L.clump, i / 10))) { add('geometry', `mèche s=${L.s.toFixed(3)} : largeur invalide`); break; }
  // — ANATOMIE —
  for (const i of verifyJointModel(B.joint, faceHalfAt, 0.03)) if (i.check !== 'lobes' && i.check !== 'backing') add('anatomy', `jonction ${i.check} : ${i.detail}`);
  const top = B.op.slice(9, B.op.length - 9); const lo = Math.max(...top.filter((p) => Math.abs(p[0]) < 0.27).map((p) => p[1])); if (lo > 0.44) add('anatomy', `bord de frange à t=${lo.toFixed(2)} : sur les yeux`);   // au centre (au-dessus des yeux) ; au-delà de 0,27 H le bord descend vers la tempe (mesuré : 0,15-0,25 W) mais reste au-dessus de 0,52
  const side = Math.max(...top.map((p) => p[1])); if (side > 0.52) add('anatomy', `bord de frange à t=${side.toFixed(2)} sur la tempe : trop bas`);
  for (const L of [...B.bang, ...B.crown, ...B.curt]) { let w = 0; for (let i = 0; i <= 20; i++) w = Math.max(w, widthAt(L.clump, i / 20)); if (w > SLEEK_BOUNDS.maxLockW) add('anatomy', `mèche s=${L.s.toFixed(3)} large de ${w.toFixed(3)} H : un paquet, pas une mèche`); }
  for (const c of B.curt) for (let i = 10; i <= 20; i++) { const u = i / 20; const q = at(c.clump, u); const w = widthAt(c.clump, u); if (q[1] < S.jawT || q[1] > 1) continue; if (Math.abs(q[0]) - w / 2 < 0.75 * faceHalfAt(Math.min(1, q[1]))) { add('anatomy', `rideau ${c.sg > 0 ? 'droit' : 'gauche'} sur le visage à t=${q[1].toFixed(2)}`); break; } }
  // — STYLE —
  const g = P.tones.map((t) => t.gray); if (P.tones.length !== 4) add('style', `${P.tones.length} bandes de ton au lieu de 4`); for (let i = 1; i < g.length; i++) if ((g[i] as number) >= (g[i - 1] as number)) add('style', 'bandes de ton non décroissantes');
  const acc = P.accessories ?? []; if (acc.some((a) => (a.gray ?? 0) > 235)) add('style', 'gris > 235 (blanc)');
  const kinds = new Set(acc.map((a) => a.kind.replace(/^(bang-back|bang|crown|curtain)-/, ''))); for (const k of ['band', 'lit', 'rim', 'hl', 'core']) if (!kinds.has(k)) add('style', `couche « ${k} » absente`);
  const gr = (k: string): number[] => acc.filter((a) => a.kind.endsWith(`-${k}`)).map((a) => a.gray ?? 0); const hlG = mean(gr('hl')); const bandG = mean(gr('band')); if (gr('hl').length && !(hlG >= bandG + 20)) add('style', `reflets (gris ${hlG.toFixed(0)}) pas plus clairs que le corps (${bandG.toFixed(0)}) de +20`);
  if (S.finish) {   // passe 37 : sur un rideau, le reflet suit la mèche (plus haut que large : mesuré 0,19 sur 60 carrés contre 2,36 pour la lentille en travers) ; un reflet de rideau plus large que haut est la pointe horizontale à hauteur d'oreille de la passe 36
    const cur = acc.filter((a) => a.kind === 'curtain-hl'); const ar = cur.map((a) => { const xs = a.ring.map((q) => q[0]); const ys = a.ring.map((q) => q[1]); return (Math.max(...xs) - Math.min(...xs)) / Math.max(1e-9, Math.max(...ys) - Math.min(...ys)); });
    if (ar.length && mean(ar) > SLEEK_BOUNDS.curtainHlAspect) add('style', `reflets de rideau en travers de la mèche : rapport largeur / hauteur moyen ${mean(ar).toFixed(2)} (> ${SLEEK_BOUNDS.curtainHlAspect})`);
  }
  const hc = hlContinuity(S, P); if (!S.wavy && Number.isFinite(hc.alignment) && hc.alignment > (S.p39 ? SLEEK_BOUNDS.hlAlign39 : SLEEK_BOUNDS.hlAlign))   // ondulés (passe 33) : pas de bande commune, chaque mèche porte son filet de reflet (look.ts) : l'alignement en bande n'a plus de sens
    add('style', `reflets de calotte désalignés : écart ${hc.alignment.toFixed(2)} × l'épaisseur (> ${S.p39 ? SLEEK_BOUNDS.hlAlign39 : SLEEK_BOUNDS.hlAlign}) : un chapelet de pastilles, pas une bande`);
  // — FAMILLE (espace des descripteurs) —
  const D = sleekDescriptors(S); const K = SLEEK_BOUNDS;
  if (D.nFront < K.minFront) add('family', `${D.nFront} mèche(s) de frange avant : au moins ${K.minFront}`);
  if (!S.sweep && !(D.bangH >= K.bangH[0] - (S.p39?.cut ? CUT_RAISE : 0) && D.bangH <= K.bangH[1]))   // passe 40 : la coupe franche remonte la ligne de pointes de CUT_RAISE pour que le bord garde la hauteur de la passe 39 ; la borne basse du descripteur suit   // frange rideau (passe 33) : sa hauteur est un profil (open → edge), vérifié par `wavy/verify.ts`
    add('family', `hauteur de frange ${D.bangH.toFixed(3)} H hors de la famille [${K.bangH[0].toFixed(3)}, ${K.bangH[1].toFixed(3)}]`);
  if (!S.sweep && !S.panel45 && !(D.tipGap >= K.tipGap[0] && D.tipGap <= K.tipGap[1])) add('family', `écart moyen entre pointes ${D.tipGap.toFixed(3)} H hors de la famille [${K.tipGap[0].toFixed(3)}, ${K.tipGap[1].toFixed(3)}]`);
  if (S.p39 && !S.sweep && !(S.bangTail >= MS.tail[0] * 0.6 * 0.85 && S.bangTail <= MS.tail[1] * 1.6 * 1.15)) add('family', `queue nominale ${S.bangTail.toFixed(3)} H hors de la famille`);   // passe 39 : la queue de chaque mèche est tirée à queue lourde (fentes mesurées, verify39) : on borne le descripteur NOMINAL, la sortie l'est par les fentes
  if (!S.p39) D.tails.forEach((t, i) => { if (!(t >= K.tail[0] && t <= K.tail[1])) add('family', `queue de la mèche ${i} : ${t.toFixed(3)} H hors de la famille [${K.tail[0].toFixed(3)}, ${K.tail[1].toFixed(3)}]`); });
  // passe 40 : le plafond « pointe franche » (≤ 15 %) venait de mèches isolées effilées, pas du bord de la frange (réf. 60 : bout coupé, largeur à 0,3-0,9 de la mèche) ; en coupe franche il ne vaut plus que pour les mèches qui restent effilées et la couche verify40 contrôle la part de bouts francs
  D.tipRatios.forEach((r, i) => { if (!S.p39?.cut && !S.panel45 && r > K.tipRatio) add('family', `mèche ${i} : pointe à ${(r * 100).toFixed(0)} % de la largeur max (> ${K.tipRatio * 100} %) : pas une pointe franche`); });
  const m = S.mat; const chk = (name: string, v: number, r: readonly [number, number]): void => { if (v < r[0] - 1e-9 || v > r[1] + 1e-9) add('family', `matière ${name} ${v.toFixed(3)} hors de la plage ${r[0].toFixed(3)}…${r[1].toFixed(3)}`); };
  chk('hlU', m.hlU, MS.hlU); chk('hlW', m.hlW, MS.hlW); chk('troughAfter', m.troughAfter, MS.troughAfter); chk('recovery', m.recovery, MS.recovery); chk('trough', 1 - m.trough, MS.troughRatio);
  if (S.finish) { chk('finish.len', S.finish.len, SLEEK_RANGES.finLen); chk('finish.kw', S.finish.kw, SLEEK_RANGES.finKw); chk('finish.step', S.finish.step, SLEEK_RANGES.finStep); }
  const R = SLEEK_RANGES; for (const k of ['rD', 'tSide', 'jawT', 'fringeT', 'bangHalf', 'partOff'] as const) { const v = S[k]; const [a, b] = R[k] as readonly [number, number]; if (v < a - 1e-9 || v > b + 1e-9) add('family', `${k} ${v.toFixed(3)} hors de la plage ${a}…${b}`); }
  out.push(...verifyPass40(S, B, D.tipRatios));   // passe 40 : coupe franche de la frange (verify40.ts)
  out.push(...verifyPass39(S, B, P));   // passe 39 : fentes de frange, fragmentation du reflet, ombre sur la peau, plages p39 (verify39.ts)
  out.push(...verifyPass38(S, B, P));   // passe 38 : modelé continu et retombée fourchue (verify38.ts)
  out.push(...verifyPass41(S, B));   // passe 41 : ourlet des rideaux du carré / des ondulés (verify41.ts) ; sans `S.hem`, aucune exigence
  out.push(...verifyPass42(S, P));   // passe 42 : tranches à coins vifs et glissement de ton (verify42.ts) ; sans `S.crisp`, aucune exigence
  out.push(...verifyPass45(S, B));   // passe 45 : frange en panneaux et lames à largeur variable (verify45.ts) ; sans `S.panel45`, aucune exigence
  out.push(...verifyPass46(S, B));   // passe 46 : ourlet de nuque en grands lobes irréguliers (verify46.ts) ; sans `S.nape46`, aucune exigence
  out.push(...verifyPass43(S, B, P));   // passe 43 : contenance de la calotte dans le dôme (verify43.ts) ; sans `S.contain`, aucune exigence
  void lockLength; return out;
}
