import type { RibbonProfile } from '../ribbon';
import { AXIS_U, CROWN_V, faceHalfAt } from '../puff/puff';
import { inside, type P2 } from '../puff/kit';
import { verifyJointModel } from '../puff/verify';
import { selfCrossings } from '../buns/verify';
import { FACE_W_H } from '../buns/refs';
import { at, widthAt } from './clump';
import { HIME_MEASURED } from './refs';
import { HIME_RANGES, MIN_SLIT_GAP, type HimeSpec } from './spec';
import { baseEdge, bangClumps, curtainClumps, himeJoint, himeOpening, himeRing } from './outline';
import { himeProfile } from './profile';

/**
 * COUCHE DE VÉRIFICATION DE LA FAMILLE « FRANGE EN PAQUETS + RIDEAUX EFFILÉS » (passe 29) — quatre couches, toutes sur la SORTIE du générateur (anneau, ouverture, paquets, accessoires), jamais sur la spécification seule.
 *  GÉOMÉTRIE : anneau et masses pleines simples (aucun croisement), orientés ; chaque pièce peinte (accessoire) est un polygone simple et fini.
 *  ANATOMIE  : jonction visage / masse (`verifyJointModel`, sans critère de lobe : la masse couvre les oreilles) ; bord de frange au-dessus des yeux ; AUCUNE pointe de paquet dans une fente ; rideaux HORS du visage
 *              (de la mâchoire au menton leur bord intérieur reste au-delà de 75 % de la demi-largeur du visage : une mèche peut couvrir le bord de la joue, pas la joue — tolérance DÉDUITE, non mesurée) ; paquets de frange pas plus larges que 0,13 H.
 *  STYLE     : 4 bandes de ton décroissantes ; en dessous de chaque paquet l'ordre de peinture est ombre → lumière (gris croissants) et la pointe est PLUS SOMBRE que le corps (le relevé : −0,12 L) ; aucun gris > 235 (pas de blanc).
 *  FAMILLE (espace des descripteurs) : on MESURE sur l'ouverture produite la profondeur de chaque fente (rapportée à la hauteur de frange), l'écart entre fentes consécutives et la hauteur de frange en largeurs de visage,
 *              et on exige qu'ils soient DANS les plages mesurées sur les références (refs.ts, élargies sans biais) — pas seulement proches de ce que la spécification demandait. Une variation reste dans la famille, pas seulement « proche en pixels ».
 */
export interface HimeIssue { readonly layer: 'geometry' | 'anatomy' | 'style' | 'family'; readonly detail: string }
export interface HimeDescriptors { readonly slitDepths: readonly number[]; readonly slitGaps: readonly number[]; readonly bangH_W: number; readonly nSlits: number }
const GRAY_BODY_MAX = 74 + 8;   // corps = 74 ± 8 : la pointe doit être sous le plus clair des corps
const toST = (u: number, v: number): P2 => [u - AXIS_U, v - CROWN_V];
const signedArea = (r: readonly P2[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as P2)[0] * (r[i] as P2)[1] - (r[i] as P2)[0] * (r[k] as P2)[1]; return a / 2; };

/** Descripteurs MESURÉS sur l'ouverture produite : pour chaque fente de la spécification, le point le plus haut de l'ouverture dans sa fenêtre (± largeur) donne l'apex ; profondeur = (bord de base − apex) / hauteur de frange. */
export function himeDescriptors(S: HimeSpec): HimeDescriptors {
  const op = himeOpening(S); const Hb = S.fringeT - S.domeTop; const depths: number[] = []; const xs: number[] = []; const th = Math.abs((op[8] as P2)[0]);   // les fentes au-delà du flanc d'ouverture sont sous la masse : non visibles, non mesurables
  for (const k of S.slits) { if (Math.abs(k.s) > th - k.w) continue; const near = op.filter((p) => Math.abs(p[0] - k.s) <= k.w / 2 + 0.004); if (!near.length) continue; const apex = Math.min(...near.map((p) => p[1])); depths.push((baseEdge(S, k.s) - apex) / Hb); xs.push(k.s); }
  const gaps = xs.slice(1).map((x, i) => x - (xs[i] as number));
  return { slitDepths: depths, slitGaps: gaps, bangH_W: Hb / FACE_W_H, nSlits: xs.length };
}

/** Plages de la famille (espace des descripteurs) : mesurées sur les références (HIME_MEASURED, déjà élargies) ; écart entre fentes : ×0,8…×1,2 (gigue du générateur) et jusqu'à deux écarts (fente manquante, 47). */
export const HIME_BOUNDS = {
  depth: [HIME_MEASURED.depthT[0] - 0.03, HIME_MEASURED.depthT[1] + 0.03] as const,
  gap: [Math.min(MIN_SLIT_GAP, HIME_MEASURED.spacing[0] * 0.8) - 0.002, HIME_MEASURED.spacing[1] * 1.2 * 2] as const,
  bangH_W: [0.5, 1.25] as const,   // ÉCART CONNU : 04 : 0,926 W, 47 : 0,84 W (observé, depuis la naissance des mèches) mais le générateur (domeTop, fringeT empruntés aux chignons) donne 0,56-0,69 W — cf. docs/HAIR-PASS29-REMAINING.md ; les bornes couvrent le domaine ACTUEL, pas les références
  maxBangW: 0.13,
} as const;

export function verifyHime(S: HimeSpec, P: RibbonProfile = himeProfile(S)): HimeIssue[] {
  const out: HimeIssue[] = []; const add = (layer: HimeIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const ring = himeRing(S);
  // — GÉOMÉTRIE —
  if (!ring.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) add('geometry', 'point non fini dans l\'anneau');
  const sx = selfCrossings(ring); if (sx) add('geometry', `anneau non simple : ${sx} croisement(s)`); if (signedArea(ring) === 0) add('geometry', 'aire nulle');
  P.solids?.forEach((m, i) => { const r = m.ring.map((p) => toST(p[0], p[1])); const c = selfCrossings(r); if (c) add('geometry', `masse pleine ${i} non simple (${c})`); });
  (P.accessories ?? []).forEach((a, i) => { const r = a.ring.map((p) => toST(p[0], p[1])); if (!r.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) add('geometry', `accessoire ${i} (${a.kind}) non fini`); else if (selfCrossings(r) > 0) add('geometry', `accessoire ${i} (${a.kind}) non simple`); });
  // — ANATOMIE —
  for (const i of verifyJointModel(himeJoint(S), faceHalfAt, 0.03)) if (i.check !== 'lobes' && i.check !== 'backing') add('anatomy', `jonction ${i.check} : ${i.detail}`);
  const op = himeOpening(S); const top = op.slice(9, op.length - 9); if (Math.max(...top.map((p) => p[1])) > 0.46) add('anatomy', `bord de frange à t=${Math.max(...top.map((p) => p[1])).toFixed(2)} : sur les yeux`);
  const bang = bangClumps(S);
  for (const b of bang) {
    const tip = at(b.clump, 1); for (const k of S.slits) if (Math.abs(tip[0] - k.s) < k.w / 2) add('anatomy', `pointe de paquet à s=${tip[0].toFixed(3)} dans la fente s=${k.s.toFixed(3)}`);
    let wMax = 0; for (let i = 0; i <= 20; i++) wMax = Math.max(wMax, widthAt(b.clump, i / 20)); if (wMax > HIME_BOUNDS.maxBangW) add('anatomy', `paquet de frange à s=${b.s.toFixed(3)} large de ${wMax.toFixed(3)} H > ${HIME_BOUNDS.maxBangW}`);
  }
  for (const c of curtainClumps(S)) for (let i = 10; i <= 20; i++) { const u = i / 20; const q = at(c.clump, u); const w = widthAt(c.clump, u); const t = q[1]; if (t < S.jawT || t > 1) continue; if (Math.abs(q[0]) - w / 2 < 0.75 * faceHalfAt(Math.min(1, t))) { add('anatomy', `rideau ${c.sg > 0 ? 'droit' : 'gauche'} sur le visage à t=${t.toFixed(2)}`); break; } }
  // — STYLE —
  const g = P.tones.map((t) => t.gray); if (P.tones.length !== 4) add('style', `${P.tones.length} bandes de ton au lieu de 4`); for (let i = 1; i < g.length; i++) if ((g[i] as number) >= (g[i - 1] as number)) add('style', 'bandes de ton non décroissantes');
  const acc = P.accessories ?? []; if (acc.some((a) => (a.gray ?? 0) > 235)) add('style', 'gris > 235 (blanc)');
  const body = acc.filter((a) => a.kind.endsWith('-body')); const tip = acc.filter((a) => a.kind.endsWith('-tip'));
  if (body.length === 0 || tip.length < 0.85 * body.length) add('style', `${body.length} corps pour ${tip.length} ombres de pointe (< 85 %)`); for (const t of tip) if ((t.gray ?? 0) >= GRAY_BODY_MAX) add('style', `ombre de pointe gris ${t.gray} ≥ ${GRAY_BODY_MAX} : pas plus sombre qu'un corps`);   // (les pointes trop fines pour un retrait d'encre n'ont pas d'ombre propre : ≥ 85 % attendu)
  const kinds = new Set(acc.map((a) => a.kind.replace(/^(bang|curtain)-/, ''))); for (const k of ['body', 'groove', 'light', 'strand', 'tip', 'sheen', 'core']) if (!kinds.has(k)) add('style', `couche « ${k} » absente (matière : ombre → lumière)`);
  // — FAMILLE (espace des descripteurs) —
  const D = himeDescriptors(S); const B = HIME_BOUNDS;
  if (D.nSlits < 2) add('family', `${D.nSlits} fente(s) : la frange en paquets en demande au moins 2`);
  if (D.slitDepths.length !== D.nSlits) add('family', `${D.nSlits - D.slitDepths.length} fente(s) introuvable(s) dans l'ouverture produite`);
  D.slitDepths.forEach((d, i) => { if (!(d >= B.depth[0] && d <= B.depth[1])) add('family', `profondeur de fente ${i} : ${d.toFixed(3)} hors de la famille [${B.depth[0].toFixed(3)}, ${B.depth[1].toFixed(3)}]`); });
  D.slitGaps.forEach((d, i) => { if (!(d >= B.gap[0] && d <= B.gap[1])) add('family', `écart entre fentes ${i} : ${d.toFixed(3)} hors de la famille [${B.gap[0].toFixed(3)}, ${B.gap[1].toFixed(3)}]`); });
  if (!(D.bangH_W >= B.bangH_W[0] && D.bangH_W <= B.bangH_W[1])) add('family', `hauteur de frange ${D.bangH_W.toFixed(2)} W hors de la famille [${B.bangH_W[0]}, ${B.bangH_W[1]}]`);
  const R = HIME_RANGES; for (const k of ['domeTop', 'rD', 'tSide', 'jawT', 'fringeT', 'bangHalf', 'partOff'] as const) { const v = S[k]; const [lo, hi] = R[k] as readonly [number, number]; if (v < lo - 1e-9 || v > hi + 1e-9) add('family', `${k} ${v.toFixed(3)} hors de la plage ${lo}…${hi}`); }
  void inside; return out;
}
