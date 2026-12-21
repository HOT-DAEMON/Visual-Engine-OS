import { prng } from '../vec';
import { clamp, type P2 } from '../puff/kit';
import { at, widthAt, type Clump } from '../hime/clump';
import { FAN_TIP, FAN_TOP } from '../hime/refs';
import { makeLock } from '../strand/geometry';
import { baseEdge, domeAt, type Lock } from './outline';
import { bladeOps, bladeSafe, fitCap, pickTip, simpleLock, tipOpts, type BladeSpec, type TipKind } from './blade45';
import type { SleekSpec } from './spec';

/**
 * FRANGE EN PANNEAUX (passe 45, régime de la réf. 04). La passe 40 a établi que la frange de la réf. 60 est une COUPE FRANCHE (bord plat à ≤ 0,005 H, fines fentes) : ce régime reste celui de `bob` et des anciennes graines.
 * La réf. 04 montre une AUTRE grammaire (atlas 04 § 2.3 et § 4.3, gros plans) : des panneaux de largeur et de direction variables, épais à la racine, dont le contour se subdivise en sous-mèches ; pointes de longueur inégale, « ni toutes aiguës ni toutes arrondies » ;
 * le bord bas « n'est pas une ligne bruitée : ses pointes résultent des terminaisons de mèches, de leurs longueurs, de leur effilement et de leurs recouvrements ». Ce module construit donc des MÈRES (panneaux, lames à largeur variable) puis des SOUS-MÈCHES nées SUR la mère ; l'ouverture du visage suit l'enveloppe des deux.
 * STATUT : nombre et largeur des panneaux OBSERVÉS à l'œil (8-10 sur la largeur de frange ; ≈ 0,06-0,085 H de corps, 0,078-0,1 ici car le renflement de la lame s'ajoute) ; cv des largeurs 0,3-0,48 DÉDUIT d'un cv 0,55 mesuré sur les fragments de reflet de 04 (n = 8, une image : un MAJORANT de la largeur des panneaux) ; longueurs terminales, part des mèches longues et des divisions DÉDUITES.
 */
export interface Panel45Spec { readonly w: number; readonly wCv: number; readonly spread: number; readonly longP: number; readonly kidP: number }
export const PANEL_RANGES = { w: [0.078, 0.1], wCv: [0.36, 0.5], spread: [0.04, 0.07], longP: [0.1, 0.22], kidP: [0.3, 0.5] } as const;
type R = readonly [number, number];
export function samplePanel45(seed: number): Panel45Spec {
  const g = prng(seed * 6007 + 6101); const u = (r: R): number => r[0] + g() * (r[1] - r[0]); const K = PANEL_RANGES;
  return { w: u(K.w), wCv: u(K.wCv), spread: u(K.spread), longP: u(K.longP), kidP: u(K.kidP) };
}
const EDGE_MAX = 0.415; const SIDE_FREE = 0.27;
const tCap = (s: number): number => (Math.abs(s) < SIDE_FREE ? EDGE_MAX + 0.012 : 0.5);
const ringCap = (s: number): number => { const k = clamp((Math.abs(s) - SIDE_FREE) / 0.07, 0, 1); return EDGE_MAX + 0.016 + 0.09 * k * k * (3 - 2 * k); };   // plafond du CONTOUR (largeur de bout et crochet compris), sous le seuil 0,44 de `verifySleek` ; continu (comme `edgeDrop` : lissage de 0,27 à 0,34 H) pour qu'un bord oblique de mèche latérale ne le franchisse pas
const gauss = (g: () => number): number => (g() + g() + g() - 1.5) * 2;   // ≈ N(0, 1)
/** Mère de frange ; `split` : elle portera des sous-mèches (son profil de largeur s'étrangle avant). */
export type Mother = Lock & { readonly split?: boolean };
export interface Kid extends Lock { readonly mother: Lock }

/** Frange de la réf. 04 : deux plans de panneaux (arrière : plus courts, plus larges) ; chaque panneau = une lame à largeur variable, longueur terminale tirée dans un mélange (courts, médians, quelques longs). */
export function panelBangs(S: SleekSpec): Mother[] {
  const P = S.panel45 as Panel45Spec; const B = S.blade45 as BladeSpec; const g = prng(S.seed * 7001 + 45); const out: Mother[] = []; let nSplit = 0; const wFit = Math.min(1, (2 * S.bangHalf) / 7 / P.w);  /* au moins 6 panneaux avant même sur une frange étroite (borne de famille de `verifySleek`) */ const cnt: Record<TipKind, number> = { needle: 0, blade: 0, cut: 0 };
  for (const layer of [1, 0] as const) {
    let s = -S.bangHalf + g() * P.w * 0.4;
    while (s < S.bangHalf) {
      const peakW = clamp(P.w * wFit * (layer ? 0.85 : 1) * Math.exp(P.wCv * gauss(g)), 0.045, layer ? 0.1 : 0.125); const sg: 1 | -1 = Math.sign(s - S.partOff) < 0 ? -1 : 1; const k = clamp(Math.abs(s - S.partOff) / S.bangHalf, 0.2, 1);
      const rootS = S.partOff + (s - S.partOff) * 0.35; const rootT = domeAt(S, rootS) + 0.03 + 0.02 * g(); const tipS = s + S.asym * 0.012 + sg * 0.01 * g();
      const r = g(); const dl = layer ? -Math.min(S.backUp, 0.04) * (0.7 + 0.6 * g()) : r < P.longP ? P.spread * (0.8 + 0.5 * g()) : r < P.longP + 0.25 ? -P.spread * (0.25 + 0.25 * g()) : gauss(g) * P.spread * 0.3;
      const tipT = clamp(Math.min(baseEdge(S, tipS) + 0.012, tCap(tipS) - 0.02) + dl, S.domeTop + 0.1, layer ? Math.min(tCap(tipS), baseEdge(S, tipS) - 0.01) : tCap(tipS));  /* plan arrière : jamais sous le bord de base (sinon une mèche latérale arrière descend hors de la masse d'encre) */ let kind = pickTip(B, g); { const n = cnt.needle + cnt.blade + cnt.cut; if (!layer && n >= 3 && cnt[kind] / n >= 0.6) { const alt = (['needle', 'blade', 'cut'] as const).filter((k) => k !== kind).sort((a, b) => cnt[a] - cnt[b])[0] as TipKind; kind = g() < 0.7 ? alt : kind; } if (!layer) cnt[kind]++; } const split = !layer && (g() < P.kidP || (nSplit === 0 && s > S.bangHalf * 0.2)) && peakW > 0.055; if (split) nSplit++;
      const to = tipOpts(kind, S.bangTail * (layer ? 1.1 : 1) * (0.85 + 0.3 * g()), g, sg); const fanTip = -sg * FAN_TIP * k * (0.6 + 0.4 * g()); const wv = 0.004 * (g() - 0.5); const wp = g() * 6.28;
      const side: 1 | -1 = g() < 0.7 ? sg : (-sg as 1 | -1); const ops = bladeOps(B, g, split); const e = B.edge * (0.8 + 0.2 * g());
      const clump = fitCap((dt) => bladeSafe(makeLock({ root: [rootS, rootT], tip: [tipS, tipT - dt], fanTop: sg * FAN_TOP * k, fanTip, peakW, tail: to.tail, uPeak: 0.28, rootK: 0.62, wave: wv, wavePhase: wp, hook: to.hook, ...(to.tipW ? { tipW: to.tipW, tipShape: to.tipShape } : {}) }), ops, side, e), ringCap);
      out.push({ layer, s, sg, split, clump });
      s += peakW * (0.78 + 0.3 * g());
    }
  }
  return out;
}

const angleAt = (cl: Clump, u: number): number => { const a = at(cl, Math.max(0, u - 0.03)); const b = at(cl, Math.min(1, u + 0.03)); return (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI; };
const wMaxOf = (cl: Clump): number => { let m = 0; for (let i = 0; i <= 20; i++) m = Math.max(m, widthAt(cl, i / 20)); return m; };

/**
 * SOUS-MÈCHES : chaque mère `split` donne 1-2 fils nés SUR son chemin central (u ∈ 0,42-0,68), qui divergent de 5-14° ; fils plus fins (0,38-0,63 de la largeur max de la mère), bout tiré dans le mélange (le premier fils est une aiguille une fois sur deux : une mèche qui se détache).
 * Leur pointe peut dépasser celle de la mère (de −0,025 à +0,065 H) : le bord bas devient l'union des terminaisons. Peints DERRIÈRE la mère : seule la partie qui diverge se voit. Même plafond anatomique que les mères.
 */
export function panelKids(S: SleekSpec, bang: readonly Mother[]): Kid[] {
  const B = S.blade45 as BladeSpec; const out: Kid[] = [];
  bang.forEach((m, idx) => {
    if (!m.split) return; const g = prng(S.seed * 7001 + 300 + idx); const nK = g() < 0.25 ? 2 : 1; const tip = at(m.clump, 1); const uS = 0.42 + 0.26 * g(); const root = at(m.clump, uS); const a0 = angleAt(m.clump, uS); let d: 1 | -1 = g() < 0.6 ? m.sg : (-m.sg as 1 | -1);
    for (let j = 0; j < nK; j++, d = -d as 1 | -1) {
      const div = d * (5 + 9 * g()); const tipS = tip[0] + d * (0.018 + 0.04 * g()); const tipT = clamp(tip[1] + (g() * 0.09 - 0.025), root[1] + 0.07, tCap(tipS));
      const kind = j === 0 && g() < 0.5 ? 'needle' : pickTip(B, g); const to = tipOpts(kind, S.bangTail * (0.85 + 0.3 * g()), g, d); const peakW = clamp(wMaxOf(m.clump) * (0.38 + 0.25 * g()), 0.022, 0.06);
      const ops = bladeOps(B, g, false); const e = B.edge * (0.8 + 0.2 * g());
      const clump = fitCap((dt) => bladeSafe(makeLock({ root: [root[0], root[1]] as P2, tip: [tipS, tipT - dt], fanTop: a0 + div, fanTip: a0 * 0.4 + div * 0.6, peakW, tail: to.tail, uPeak: 0.2, rootK: 0.9, hook: to.hook, ...(to.tipW ? { tipW: to.tipW, tipShape: to.tipShape } : {}) }), ops, d, e), ringCap);
      if (simpleLock(clump)) out.push({ layer: m.layer, s: m.s, sg: m.sg, mother: m, clump });
    }
  });
  return out;
}
