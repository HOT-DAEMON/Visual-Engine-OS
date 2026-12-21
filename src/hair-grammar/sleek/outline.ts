import { prng } from '../vec';
import { AXIS_U, CROWN_V, faceHalfAt, openingRing } from '../puff/puff';
import { clamp, crossings, lerp, toUVOf, type P2 } from '../puff/kit';
import type { JointModel } from '../puff/verify';
import { at, slice, widthAt, type Clump } from '../hime/clump';
import { FAN_TIP, FAN_TOP } from '../hime/refs';
import { makeLock, type SwingOpts } from '../strand/geometry';
import { selfCrossings } from '../buns/verify';
import type { SleekSpec, SweepSpec } from './spec';
import { hemRetreat } from './hem';
import { slitDepth, slitTailOf, smoothNoise, swayOuter } from './rough';
import { CUT_RAISE, cutGauss, cutRow } from './cut';
import { panelBangs } from './panel45';

/**
 * GÉOMÉTRIE DE LA FAMILLE « LONGS LISSES À MÈCHES FUSELÉES » (passe 30), repère (s, t) de la tête. Ce qui change par rapport à la hime (passe 29) :
 *  - l'OUVERTURE du visage n'est plus découpée par des fentes posées : son bord haut est l'ENVELOPPE BASSE des mèches de frange (deux plans : avant et arrière) ; les espaces négatifs entre pointes sont ce que les mèches laissent ;
 *  - toutes les mèches sont FUSELÉES (`makeLock` : tête étroite, corps, queue effilée en pointe franche) ;
 *  - la calotte est portée par des mèches de couronne qui partent de la raie et épousent le dôme (plus de casque plat) ;
 *  - les rideaux naissent SOUS la calotte à hauteur de tempe, la pointe seule est repoussée hors du visage (la racine reste attachée : plus de « saucisse détachée »).
 */
export const toUV = toUVOf({ axisU: AXIS_U, crownV: CROWN_V });
const EDGE_MAX = 0.415;   // H : la frange touche les cils au plus (vérifié sur le rendu en passe 29)
const SIDE_FREE = 0.27;   // H : au-delà (coin externe de l'œil) le bord peut descendre vers la tempe
const sm = (x: number): number => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
export const NECK_CLEAR = 0.24;

export const domeAt = (S: SleekSpec, x: number): number => S.tSide - (S.tSide - S.domeTop) * Math.sqrt(Math.max(0, 1 - (x / S.rD) ** 2));
/** Bord bas de la frange SANS pointes : plat au centre (mesuré : ± 0,05 W), descend vers les tempes (mesuré : 0,15-0,25 W au-delà de 0,36 W), incliné de `bevel`. */
export function baseEdge(S: SleekSpec, s: number): number { const a = Math.abs(s); return Math.min(EDGE_MAX, S.fringeT + S.bevel * clamp(s, -0.3, 0.3)) + S.edgeDrop * sm((a - SIDE_FREE) / 0.07); }

export interface Lock { readonly clump: Clump; readonly layer: 0 | 1; readonly s: number; readonly sg: 1 | -1; readonly split?: boolean }
/** Mèches de frange, deux plans : `layer` 1 = arrière (plus larges, pointes plus HAUTES de `backUp`), 0 = avant (pointes dentées de `edgeJit`, une mèche longue de temps en temps). Racine près de la raie, éventail mesuré (hime/refs). */
/** Réduction de l'écart entre paquets de mèches de frange (passe 39), étalonnée sur la profondeur de fente de la sortie (cf. docs/HAIR-PASS39.md). */
export const GAP39 = 0.75;
export const WISP_KEEP = 0.3;   // part des « mèches longues » conservées en mode coupe (passe 40)
interface BangPlan { readonly s: number; readonly sg: 1 | -1; readonly root: P2; readonly tip: P2; readonly fanTop: number; readonly fanTip: number; readonly peakW: number; readonly tail: number; readonly tail0: number; readonly wave: number; readonly wavePhase: number; readonly hook: number; readonly same: boolean; readonly d: number; readonly D: number; readonly wisp: boolean }
export function bangLocks(S: SleekSpec): Lock[] {
  if (S.panel45 && S.blade45 && !S.sweep) return panelBangs(S);   // passe 45 : frange en panneaux (réf. 04) ; sans `panel45` la coupe franche de la 60 (passe 40)
  if (S.sweep) return sweepLocks(S);   // passe 33 : frange rideau (le tirage `seed × 211 + 5` n'est pas touché : les graines sans `sweep` gardent leurs octets)
  const g = prng(S.seed * 211 + 5); const out: Lock[] = []; const gf = S.p39 ? prng(S.seed * 8191 + 53) : null;   // passe 39 : flux NEUF pour la profondeur des fentes (aucun tirage de `g` n'est déplacé)
  const C = S.p39?.cut; const gc = C ? prng(S.seed * 9173 + 811) : null; const slow = C ? smoothNoise(S.seed * 31 + 17, 0.35) : null;   // passe 40 : flux NEUF pour le bout coupé ; `C` absent ⇒ sortie de la passe 39 octet pour octet
  for (const layer of [1, 0] as const) {
    const sp = S.tipSp * (layer ? 1.2 : 1); let s = -S.bangHalf + g() * sp * 0.5;
    // GROUPES (déduit : sur la réf. 60 les pointes sont plus nombreuses que les mèches larges ; une frange réelle se sépare en paquets de 2-4 pointes) : écart serré dans un paquet, large entre paquets, longueur de queue et hauteur de pointe communes au paquet + petit écart propre
    let inGroup = 0; let gTail = 1; let gDrop = 0; let spPrev = sp * 1.8;    // passe 39 : écart nominal avec la voisine de gauche (aucun tirage)
    const plans: BangPlan[] = [];
    while (s < S.bangHalf) {
      if (inGroup <= 0) { inGroup = 2 + Math.floor(g() * 3); gTail = 0.7 + 0.7 * g(); gDrop = (g() - 0.4) * S.edgeJit * 1.6; }
      inGroup--;
      const sg: 1 | -1 = Math.sign(s - S.partOff) < 0 ? -1 : 1; const k = clamp(Math.abs(s - S.partOff) / S.bangHalf, 0.2, 1);
      const rootS = S.partOff + (s - S.partOff) * 0.35; const rootT = domeAt(S, rootS) + 0.03 + 0.02 * g(); const tipS = s + S.asym * 0.012;
      let wisp = false;
      const tooth = layer ? -S.backUp * (0.7 + 0.6 * g()) : ((): number => { if (g() < 0.08) { wisp = true; return (S.p39 ? 0.45 : 1) * (0.03 + 0.025 * g()); } return gDrop + S.edgeJit * 0.5 * g(); })();
      if (gc && wisp && gc() >= WISP_KEEP) wisp = false;   // passe 40 : les mèches longues (8 % : DÉDUIT en passe 30) sont absentes du bord de la réf. 60 (bord plat à ≤ 0,005 H hors fentes) : on n'en garde que WISP_KEEP, la mèche perd sa sortie de ligne
      const toothC = gc && C && slow && !layer && !wisp ? (C.flat / 0.4) * slow(tipS) + C.jit * cutGauss(gc) - CUT_RAISE : tooth;   // passe 40 : coupe FRANCHE = ondulation lente (observé 0,007 H) + grain (≤ 0,005 H), au lieu de pointes à hauteurs aléatoires ni de marches par paquet
      const tipT = clamp(baseEdge(S, tipS) + toothC, S.domeTop + 0.1, Math.abs(tipS) < SIDE_FREE ? EDGE_MAX + 0.012 : 0.5);
      const peakW = S.tipSp * S.bangPeak * (layer ? 1.25 : 1) * (0.85 + 0.3 * g()); const tail0 = S.bangTail * (layer ? 1.1 : 1) * gTail * (0.85 + 0.3 * g());
      const spNext = sp * (inGroup > 0 ? 0.77 : 1.8); const D = gf && S.p39 ? slitDepth(S.p39.fringe, gf) : 0; const tail = gf && S.p39 ? slitTailOf(D, tail0, peakW, (spPrev + spNext) / 2) : tail0; spPrev = spNext;   // passe 39 : fentes à queue lourde (mesuré sur 60) au lieu de dents toutes semblables
      const fanTip = -sg * FAN_TIP * k * (0.6 + 0.4 * g()); const wave = 0.004 * (g() - 0.5); const wavePhase = g() * 6.28; const hook = layer ? 0 : (g() - 0.5) * 0.014;   // mêmes tirages, même ordre qu'avant (ils étaient dans l'appel de `makeLock`)
      const step = sp * (inGroup > 0 ? 0.62 + 0.3 * g() : (1.5 + 0.6 * g()) * (S.p39 ? GAP39 : 1));   // passe 39 : l'écart entre paquets (déduit) laissait voir le plan arrière sur 0,08-0,2 H : bien plus profond que les fentes mesurées sur 60 (max 0,049 H)
      plans.push({ s, sg, root: [rootS, rootT], tip: [tipS, tipT], fanTop: sg * FAN_TOP * k, fanTip, peakW, tail, tail0, wave, wavePhase, hook, same: inGroup > 0, d: step, D, wisp }); s += step;
    }
    // passe 40 : bouts coupés. Les largeurs de bout dépendent de l'écart aux voisines : on les résout une fois toute la rangée planifiée (même rangée, mêmes tirages de `g`).
    const cuts = C && gc ? cutRow(plans.map((p, i) => ({ peakW: p.peakW, tail0: p.tail0, d: i < plans.length - 1 ? p.d : null, same: p.same, D: p.D, wisp: p.wisp })), C, gc) : null;
    plans.forEach((p, i) => { const ct = cuts?.[i]; out.push({ layer, s: p.s, sg: p.sg, clump: makeLock({ root: p.root, tip: p.tip, fanTop: p.fanTop, fanTip: p.fanTip, peakW: p.peakW, tail: ct ? ct.tail : p.tail, uPeak: 0.28, rootK: 0.62, wave: p.wave, wavePhase: p.wavePhase, hook: p.hook, ...(ct && ct.tipW > 0 ? { tipW: ct.tipW } : {}) }) }); });
  }
  return out;
}


/**
 * ONDES D'UNE MÈCHE tirées dans un flux à part (`seed × 5003 + 77`) : ajouter des ondes ne déplace aucun tirage des passes 30-32. La PHASE vient en grande part de la POSITION de la racine (`coherence`) : des mèches voisines sont presque en phase, donc l'œil lit une vague qui s'écoule
 * et non un bruit par mèche (constaté en cherchant pourquoi un tirage indépendant par mèche faisait « des fils de fer tordus »). `flick` : positif = pointe vers l'extérieur ; le déplacement est le long de la NORMALE, qui pointe vers −s pour une mèche qui descend : d'où le signe −sg.
 */
function swingFor(S: SleekSpec, gw: () => number, sg: 1 | -1, rootS: number, scale = 1): SwingOpts | undefined {
  const W = S.wavy; if (!W) return undefined;
  return { amp: W.amp * scale * (0.7 + 0.6 * gw()) * (gw() < 0.5 ? -1 : 1), cycles: W.cycles * (0.85 + 0.3 * gw()), phase: W.coherence * 2 * Math.PI * 2.6 * rootS + (1 - W.coherence) * 2 * Math.PI * gw(), from: W.from, flick: -sg * W.flick * (0.55 + 0.9 * gw()) };
}
/** Bord de frange (t) à la distance d de la raie, côté sg : de `open` (à la raie) à `edge` (au bout de l'aile), profil légèrement convexe (le bord descend plus vite près des tempes : lu sur 06). */
export function sweepEdgeT(S: SleekSpec, sg: 1 | -1, d: number): number { const w = S.sweep as SweepSpec; const k = sg < 0 ? 0 : 1; const f = clamp(d / (w.wing[k] as number), 0, 1); return w.open + ((w.edge[k] as number) - w.open) * f ** 1.25; }

/**
 * FRANGE RIDEAU (passe 33), deux plans comme `bangLocks`. Les mèches naissent à la RAIE, près de la ligne des cheveux (t = open − 0,065), et filent en diagonale vers la tempe : départ très incliné (jusqu'à `angle`), pointe presque verticale puis retournée par l'onde.
 * Les pointes s'étagent de la raie (bord à `open`) vers le bout de l'aile (bord à `edge`) : le front s'ouvre au centre, comme sur 06. Mèches LARGES (panneaux de 0,07-0,17 H : « de grandes nappes frontales », note de la 06) qui se recouvrent ; plan arrière plus large, pointes plus hautes.
 * STATUT : géométrie d'ensemble OBSERVÉE (06 : bord 0,22 → 0,40, raie à +0,08 H) lue à l'œil ±0,03 ; nombre de mèches par aile, largeur, retournement DÉDUITS.
 */
export function sweepLocks(S: SleekSpec): Lock[] {
  const sw = S.sweep as SweepSpec; const g = prng(S.seed * 223 + 9); const gw = prng(S.seed * 5003 + 77); const out: Lock[] = [];
  for (const layer of [1, 0] as const) for (const sg of [-1, 1] as const) {
    const k = sg < 0 ? 0 : 1; const wing = sw.wing[k] as number; const n = clamp(Math.round(wing / (layer ? 0.085 : 0.07)), 3, 7);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5 + (g() - 0.5) * 0.3) / n; const d = wing * (0.1 + 0.9 * f); const tipS = S.partOff + sg * d + (layer ? sg * 0.015 : 0);
      const tooth = layer ? -S.backUp * (0.8 + 0.6 * g()) : (g() - 0.4) * S.edgeJit * 1.4; const tipT = clamp(sweepEdgeT(S, sg, d) + tooth, S.domeTop + 0.12, Math.abs(tipS) < SIDE_FREE ? EDGE_MAX + 0.03 : 0.52);
      const rootS = S.partOff + sg * (0.008 + 0.02 * f); const rootT = domeAt(S, rootS) + 0.03 + 0.02 * g();   // la mèche naît au SOMMET, à la raie, et descend en arc sur le dôme (06 : la raie court du sommet au front)
      const peakW = clamp((wing / n) * (layer ? 1.7 : 1.45) * (0.9 + 0.2 * g()), 0.07, 0.17);
      const tail = Math.min(S.bangTail * (layer ? 1.1 : 1) * (0.8 + 0.5 * g()), 0.4 * Math.hypot(tipS - rootS, tipT - rootT)); const fanTop = sg * sw.angle * (0.45 + 0.55 * f); const fanTip = sg * (-6 + 16 * g());
      out.push({ layer, s: tipS, sg, clump: makeLock({ root: [rootS, rootT], tip: [tipS, tipT], fanTop, fanTip, peakW, tail, uPeak: 0.25, rootK: 0.5, wave: 0.004 * (g() - 0.5), wavePhase: g() * 6.28, hook: layer ? 0 : (g() - 0.5) * 0.014, swing: swingFor(S, gw, sg, rootS, 0.6), n: S.wavy ? 40 : 28 }) });
    }
  }
  return out;
}

/** Mèches de COURONNE : partent de la raie, longent le dôme (départ presque horizontal) puis tombent le long du flanc ; ce qui donne la structure de la calotte (elles sont en grande partie sous la frange). Passe 31 : leur POINTE reste dans l'anneau (0,8-0,93 rD ; avant 0,9-1,03 : une pointe qui dépassait par mèche faisait les dents de scie des tempes, constaté à 2000 px). */
export function crownLocks(S: SleekSpec): Lock[] {
  const g = prng(S.seed * 307 + 9); const out: Lock[] = [];
  for (const sg of [-1, 1] as const) for (let i = 0; i < S.crownN; i++) {
    const f = (i + 0.5) / S.crownN; const rootS = S.partOff + sg * (0.01 + 0.02 * f); const rootT = S.domeTop + 0.012 + 0.02 * g();
    const tipS = sg * S.rD * (0.8 + 0.13 * f + 0.03 * (g() - 0.5)); const tipT = lerp(S.tSide - 0.05, S.jawT - 0.06, f ** 1.1) + 0.03 * (g() - 0.5);
    out.push({ layer: 1, s: rootS, sg, clump: makeLock({ root: [rootS, rootT], tip: [tipS, tipT], fanTop: sg * (62 + 16 * g()), fanTip: sg * (-4 + 8 * g()), peakW: 0.085 + 0.04 * g(), tail: 0.1 + 0.07 * g(), uPeak: 0.2, rootK: 0.7, wave: 0.004 * (g() - 0.5), wavePhase: g() * 6.28 }) });
  }
  return out;
}

/** Rideaux : mèches fuselées qui naissent à hauteur de tempe, longent le visage puis le cou. Seule la POINTE est repoussée hors du visage (bord intérieur ≥ 0,8 de la demi-largeur du visage ; sous le menton, hors du cou) : la racine reste accrochée à la calotte. Angles optionnels (`fanTop`, `fanTip`, `rootStep`, `lenStep` : famille `bob`) : les tirages sont TOUJOURS consommés (même flux qu'avant, graines `sleek` inchangées) ; un angle imposé garde un petit écart propre à la mèche. */
export function curtainLocks(S: SleekSpec): (Lock & { k: number })[] {
  const g = prng(S.seed * 317 + 11); const gw = prng(S.seed * 5003 + 177); const out: (Lock & { k: number })[] = []; const ge = S.p39 ? prng(S.seed * 6007 + 3511) : null;   // passe 39 : flux NEUF pour le contour extérieur
  ([-1, 1] as const).forEach((sg, side) => {
    const C = S.curtains[side] as SleekSpec['curtains'][number];
    // passe 41 : ourlet en paquets (`hem.ts`) ; sans `S.hem` aucune de ces valeurs n'est lue (octets de la passe 40)
    const hemFull = Array.from({ length: C.n }, (_, k) => Math.min(1.62, S.jawT + C.len * (1 + (C.lenStep ?? 0.1) * k))); const hemOff = S.hem ? hemRetreat(S.hem, side as 0 | 1, hemFull) : null;
    for (let k = C.n - 1; k >= 0; k--) {
      const w = C.w * (1 - 0.12 * k); const rootT = S.tSide - 0.1 + k * 0.025; const rootS0 = S.rD - 0.045 - k * (C.rootStep ?? 0.05);
      // passe 35 : RACINE ACCROCHÉE AU CRÂNE (ondulés) ; passe 36 : étendue à `sleek` et `bob` via `rootFit` (même coin carré aux tempes, constaté au rendu, graine 3 ; `rootFit` absent = rejeu de la passe 30). Le centre de la racine de la mèche externe était à rD − 0,045 alors que sa demi-largeur (rootK·w/2 = 0,041 H) dépasse encore : coin carré qui sortait du crâne de ≈ 0,024 H
      // aux tempes (constaté au rendu, seed 3). Le bord EXTÉRIEUR de la racine doit rester dans l'ellipse du crâne à sa hauteur (marge 0,006 H) ; sous l'équateur la mèche s'évase librement, comme les cheveux réels.
      const domeHalf = S.rD * Math.sqrt(Math.max(0, 1 - ((S.tSide - rootT) / Math.max(0.05, S.tSide - S.domeTop)) ** 2));
      const rootS = S.wavy || S.rootFit ? Math.min(rootS0, domeHalf - (0.7 * w) / 2 - 0.006) : rootS0; const tipT = hemOff ? (hemFull[k] as number) - (hemOff[k] as number) : Math.min(1.62, S.jawT + C.len * (1 + (C.lenStep ?? 0.1) * k));
      let tipS = Math.max(faceHalfAt(Math.min(1, tipT)) + 0.05 + w * 0.35, rootS + C.drift * (1 + 0.5 * k) + (g() - 0.5) * 0.03); const dTop = 4 + 6 * g(); const dTip = 3 + 6 * g(); const fanTop = sg * (C.fanTop === undefined ? dTop : C.fanTop + (dTop - 7) * 0.5); const fanTip = sg * (C.fanTip === undefined ? -dTip : C.fanTip + (dTip - 6) * 0.5); const wave = sg * C.wave * (0.7 + 0.6 * g()); const phase = g() * 6.28; const tail0 = lerp(0.2, 0.42, g()); const tail = S.hem ? S.hem.tail : (C.tail ?? tail0); const hook = sg * (g() - 0.3) * 0.03;
      const swing = swingFor(S, gw, sg, sg * rootS);   // tiré UNE fois par mèche : la boucle de repoussage de la pointe ci-dessous refait la mèche avec les MÊMES ondes
      const mk = (ts: number): Clump => makeLock({ root: [sg * rootS, rootT], tip: [sg * ts, tipT], fanTop, fanTip, peakW: w, tail, tipShape: S.hem?.cap, uPeak: 0.3, rootK: 0.7, wave, wavePhase: phase, hook, swing, n: swing ? 44 : 28 });
      let clump = mk(tipS);
      for (let it = 0; it < 6; it++) {
        let need = 0; for (let i = 8; i <= 28; i++) { const u = i / 28; const q = at(clump, u); if (q[1] < S.jawT) continue; const inner = Math.abs(q[0]) - widthAt(clump, u) / 2; need = Math.max(need, q[1] <= 1 ? 0.8 * faceHalfAt(q[1]) - inner : NECK_CLEAR - inner); }
        if (need <= 0) break; tipS += need; clump = mk(tipS);
      }
      if (ge && S.p39 && !S.wavy) { const ph = [ge(), ge(), ge()]; for (const f of [1, 0.55, 0.25]) { const t = swayOuter(clump, sg, { ...S.p39.edge, amp: S.p39.edge.amp * f }, ph); if (selfCrossings(slice(t, 0, 1, 1, 0, 0) as P2[]) === 0 && selfCrossings(slice(t, 0, 1, 1.04, 0, 0) as P2[]) === 0) { clump = t; break; } } }   // passe 39 : bord extérieur vivant (valide par construction : amplitude pleine, réduite, puis mèche d'origine ; anneau simple aussi à l'élargissement 1,04 de la masse pleine), bord intérieur (dégagement du visage) inchangé
      out.push({ layer: 0, s: sg * rootS, sg, k, clump });
    }
  });
  return out;
}

const ringOf = (cl: Clump): P2[] => slice(cl, 0, 1, 1, 0, 0);
/** Ordonnée la plus basse du polygone à l'abscisse s (null : la verticale ne le coupe pas). */
const bottomAt = (poly: readonly P2[], s: number): number | null => { const xs = crossings(poly.map((p) => [p[1], p[0]] as P2), s); return xs.length ? (xs[xs.length - 1] as number) : null; };

/** Ouverture du visage : flancs de `openingRing`, bord haut = ENVELOPPE BASSE des mèches de frange (avant et arrière), échantillonné aussi à chaque pointe. Là où aucune mèche ne passe : bord de base remonté de 0,1 H (espace négatif franc). */
export function sleekOpening(S: SleekSpec, bang: readonly Lock[] = bangLocks(S)): P2[] {
  const base = openingRing({ jawT: S.jawT, hairlineT: S.fringeT }); const nL = 9; const th = Math.abs((base[nL - 1] as P2)[0]); const polys = bang.map((b) => ringOf(b.clump));
  const xs = new Set<number>(); const N = 120; for (let i = 0; i <= N; i++) xs.add(Math.round((-th + (2 * th * i) / N) * 1e4) / 1e4);
  for (const b of bang) { const tip = at(b.clump, 1); if (Math.abs(tip[0]) < th - 0.004) xs.add(Math.round(tip[0] * 1e4) / 1e4); }
  const top: P2[] = [...xs].sort((a, b) => a - b).map((s) => {
    let e = -Infinity; for (const p of polys) { const b = bottomAt(p, s); if (b !== null && b > e) e = b; }
    return [s, clamp(Number.isFinite(e) ? e : baseEdge(S, s) - 0.1, S.domeTop + 0.06, 0.5)] as P2;
  });
  // raccord des flancs : le flanc de base reprend au premier point plus HAUT que la dernière arête (sinon l'enveloppe, qui peut dépasser le départ du flanc, le recoupe : graine 37 de la passe 30) ; si le fer à cheval se recoupe encore
  // (graine 72, ~1 %), on retire une arête extrême de chaque côté (la pointe la plus latérale, sous le flanc) jusqu'à ce qu'il soit simple
  const tail = base.slice(nL + 41); const first = base.slice(0, nL);
  const assemble = (trim: number): P2[] => {
    const tp = top.slice(trim, top.length - trim); const last = tp[tp.length - 1] as P2; let a = first.length; while (a > 0 && (first[a - 1] as P2)[1] < (tp[0] as P2)[1]) a--;
    let b = 0; while (b < tail.length - 1 && ((tail[b] as P2)[1] < last[1] + 0.004 || Math.abs((tail[b] as P2)[0]) < Math.abs(last[0]) - 1e-6)) b++;
    return [...first.slice(0, a), ...tp, ...tail.slice(b)];
  };
  let op = assemble(0); for (let trim = 1; trim <= 8 && selfCrossings(sleekRing(S, 1, 0, op)) > 0; trim++) op = assemble(trim);
  return op;
}

function half(S: SleekSpec, sg: 1 | -1): P2[] {
  const out: P2[] = []; const N = 24;
  for (let i = 0; i <= N; i++) { const a = (i / N) * (Math.PI / 2); out.push([sg * S.rD * Math.sin(a), S.tSide - (S.tSide - S.domeTop) * Math.cos(a)]); }
  for (let i = 1; i <= 8; i++) { const f = i / 8; out.push([sg * (S.rD + 0.025 * f + (S.sideFlare ?? 0) * sm(f)), lerp(S.tSide, S.jawT, f)]); }
  return out;
}
export const sleekOuter = (S: SleekSpec): P2[] => { const R = half(S, 1).reverse(); const L = half(S, -1).slice(1); return [...R, ...L]; };
const corner = (a: P2, b: P2, k = 0.4): P2[] => { const h = clamp(0.35 * Math.hypot(b[0] - a[0], b[1] - a[1]), 0.02, 0.08); return [[lerp(a[0], b[0], 0.5), Math.max(a[1], b[1]) + h * k]]; };
/** Fer à cheval (contour extérieur + ouverture). `k`, `dy` : variante réduite du contour extérieur seul (bandes de ton) ; l'ouverture ne bouge JAMAIS. */
export function sleekRing(S: SleekSpec, k = 1, dy = 0, op: readonly P2[] = sleekOpening(S)): P2[] {
  let outer = sleekOuter(S); if (k !== 1 || dy !== 0) { const cy = S.domeTop + 0.25; outer = outer.map((p) => [p[0] * k, cy + (p[1] - cy) * k + dy] as P2); }
  const mk = (k: number): P2[] => [...outer, ...corner(outer[outer.length - 1] as P2, op[0] as P2, k), ...op, ...corner(op[op.length - 1] as P2, outer[0] as P2, k)];
  let ring = mk(0.4); for (const k of [0, 1, 1.8, -0.5]) { if (selfCrossings(ring) === 0) break; ring = mk(k); }   // raccords : si le premier coin recoupe l'anneau (graine 72 de la passe 30, ~1 %), on essaie d'autres hauteurs de coin
  return ring;
}
/** Fond sous le visage : l'ouverture élargie de 0,015 H, plafonnée au bord extérieur de la masse (même règle que les autres familles). */
export function sleekBackingOf(S: SleekSpec, op: readonly P2[] = sleekOpening(S)): (readonly [number, number])[] {
  const ring = sleekRing(S, 1, 0, op);
  return op.map((p) => { const sg = p[0] < 0 ? -1 : 1; const xs = crossings(ring, p[1]); const w = xs.length ? (sg < 0 ? -(xs[0] as number) : (xs[xs.length - 1] as number)) : null; const s = Math.abs(p[0]) + 0.015; return toUV(sg * (w === null || w <= 0 ? s : Math.min(s, Math.max(Math.abs(p[0]), w - 0.03))), p[1]); });
}
export const sleekJoint = (S: SleekSpec, op: readonly P2[] = sleekOpening(S)): JointModel => ({ ring: sleekRing(S, 1, 0, op), jawT: S.jawT, opening: op, backing: sleekBackingOf(S, op) });

/** Masse pleine DERRIÈRE le visage, par côté : du bord du visage au milieu de la première mèche du rideau, de sa naissance au menton (sans elle : trou de fond entre la joue et le rideau, trouvé en passe 29 sur 8 graines sur 24). */
export function sideBacking(S: SleekSpec, curt: readonly (Lock & { k: number })[] = curtainLocks(S)): { sg: 1 | -1; ring: P2[] }[] {
  const out: { sg: 1 | -1; ring: P2[] }[] = [];
  for (const sg of [-1, 1] as const) {
    const c = curt.filter((x) => x.sg === sg).sort((a, b) => a.k - b.k)[0]; if (!c) continue;
    const t0 = S.jawT - 0.12; const t1 = Math.min(1, (at(c.clump, 1) as P2)[1]); const inner: P2[] = []; const outer: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = lerp(t0, t1, i / 12); inner.push([sg * (faceHalfAt(Math.min(1, t)) - 0.012), t]); }
    for (let i = 24; i >= 0; i--) { const q = at(c.clump, i / 24); if (q[1] >= t0 && q[1] <= t1 + 1e-9) outer.push([q[0], q[1]]); }
    const ring = [...inner, ...outer]; if (ring.length >= 4) out.push({ sg, ring });
  }
  return out;
}
