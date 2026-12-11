import afro from '../profiles/curly_afro_crown.ribbons.json';
import type { Ribbon, RibbonProfile, SolidMass, ToneMass } from '../ribbon';
import { prng } from '../vec';
import { clamp, crossings, inside, lerp, toUVOf, type P2 } from '../puff/kit';
import { AXIS_U, CROWN_V, faceHalfAt, openingRing } from '../puff/puff';
import type { JointModel } from '../puff/verify';
import { FACE_W_H, OBSERVED, SAMPLES, span } from './refs';
import { LOBE_AMP, LOBE_COUNTS, knotPaths, lobeEdges, lobeScale } from './knot';
import { highlightPieces, sampleHl, type HlSpec } from './highlights';
import { sampleTie, tieAccessories, type TieSpec } from './ties';

/**
 * FAMILLE « CHIGNONS JUMEAUX » (passe 27, références 04, 15, 47 ; docs/HAIR-BUNS-FAMILY.md) : une calotte lisse à raie centrale, deux chignons ronds posés AU NIVEAU DU SOMMET du crâne, éventuellement une frange franche et de longues mèches latérales.
 * Représentation riche (masse pleine + 4 bandes de ton + rubans), même repère de tête (s, t ; unité H) et mêmes primitives que les autres familles générées (`puff/kit.ts`, `openingRing`) : rien n'est un calque figé.
 * Les contrôles sont les grandeurs que la famille MESURE : rayon `r`, écartement `c`, hauteur `cy` du centre sous le sommet de la calotte (plages issues de 3 chignons OBSERVÉS, `refs.ts`). Tout le reste est DÉDUIT (lecture à l'œil) et marqué tel dans `BUNS_RANGES`.
 * Topologie ≠ touffes jumelles (`puff/twin.ts`, boules posées sur des jupes) : ici un DÔME porte deux disques qui le dépassent ; la masse est mince sur les tempes (tirée vers le haut), donc le critère de lobe de la couronne ne s'applique pas (`verify.ts`).
 */
export interface BunsSpec {
  readonly r: number; readonly c: number; readonly cy: number;             // rayon du chignon, |abscisse| du centre, ordonnée t du centre (H)
  readonly skew: number; readonly lean: number;                            // dissymétrie des rayons (signée) ; décalage latéral commun des deux centres
  readonly domeTop: number; readonly rD: number; readonly tSide: number;   // sommet de la calotte (t < 0 : au-dessus du crâne), demi-largeur du dôme, t où son flanc devient vertical
  readonly jawT: number; readonly hairlineT: number;                       // bas de la jupe de tempe ; lisière sans frange
  readonly fringe: 0 | 1; readonly fringeT: number;                        // 0 aucune (15), 1 franche à bord droit (04, 47) ; ordonnée du bas de la frange
  readonly arms: number; readonly turns: number; readonly twist: number; readonly strands: number; readonly lump: number;   // bras de spirale, tours, torsion de corde, brins par bras, irrégularité du contour
  readonly tie: boolean; readonly tieSpec: TieSpec; readonly lobes: number; readonly lobeAmp: number; readonly hl: HlSpec | null;   // lien (forme, couleur propre : `ties.ts`) ; touffes du contour (0 = lisse) et creux entre elles (`knot.ts`)
  readonly locks: readonly [number, number]; readonly lockLen: number; readonly lockW: number; readonly flyaways: number; readonly partOff: number; readonly seed: number;
}
type K = 'r' | 'c' | 'cy' | 'domeTop' | 'rD' | 'tSide' | 'jawT' | 'hairlineT' | 'fringeT' | 'arms' | 'turns' | 'twist' | 'lockLen' | 'lockW' | 'flyaways' | 'partOff' | 'skew' | 'lean' | 'lump';
/** r, c, cy : MESURÉS (3 chignons observés, `widenBounds` non biaisée ; r : borne HAUTE = maximum observé + 0,005, l'extrapolation vers de plus gros chignons a donné des « oreilles de souris » au contrôle visuel, passe 27). Les autres : DÉDUITS (lecture à l'œil ou contrainte du moteur) — `READ`/`UNKNOWN` de `refs.ts` disent lesquels. */
export const BUNS_RANGES: { readonly [k in K]: readonly [number, number] } = {
  r: [span(SAMPLES.r, 0.015)[0], Math.max(...SAMPLES.r) + 0.005], c: span(SAMPLES.c, 0.02), cy: span(SAMPLES.cy, 0.02),
  domeTop: [-0.05, -0.025], rD: [0.42, 0.47], tSide: [0.2, 0.3], jawT: [0.4, 0.52], hairlineT: [0.12, 0.26], fringeT: [0.36, 0.43],
  arms: [5, 9], turns: [0.55, 1.0], twist: [0, 1], lockLen: [0.5, 1.1], lockW: [0.09, 0.14], flyaways: [0, 10], partOff: [-0.03, 0.04], skew: [0, 0.08], lean: [0, 0.04], lump: [0, 0.03],
};
/** Garde-fous d'anatomie du profil (même rôle que `limits` des autres familles) : volume au-dessus du crâne, débord, largeur, frange, mèches latérales (/H). */
export const BUNS_LIMITS = { crown: [0.15, 0.62], overhang: [0.1, 0.95], width: [1.0, 2.3], fringe: [-1, 1], side: [-1, 1] } as const;
/** Hauteur du sommet du chignon au-dessus du sommet du crâne (r − cy, H) : plage des trois chignons observés (plancher 0,035 H = 0,05 W). Tirer r et cy indépendamment dans leurs plages donnait des coins (grand r, petit cy) jamais observés : cy est borné par cette plage CONJOINTE (relevé par `verify.ts`). */
export const TOP_H: readonly [number, number] = span(SAMPLES.top, 0.035);
/** (c est borné par OUTER_H[1] − 1,08·r − 0,045 : 1,08 et 0,045 = écarts maximaux de `skew` et `lean`.) Largeur hors tout (axe → bord extérieur du chignon, H) : plage des trois chignons observés (plancher 0,035 H). Même raison que `TOP_H` : borne CONJOINTE de c + r, qu'un tirage indépendant dépassait dans les coins. */
export const OUTER_H: readonly [number, number] = span(OBSERVED.map((b) => b.outer_W * FACE_W_H), 0.035);
export const MIN_TEMPLE = 0.05;   // H : épaisseur minimale de la jupe de tempe (cheveux tirés : plus mince qu'un lobe de couronne)
export const BACKING_PAD = 0.05;   // H : liseré du fond sous le visage (0,015 pour la couronne ; plus large ici : un visage plus étroit que l'enveloppe laissait une encoche de fond au temple, face 55)
export const MIN_VALLEY = 0.03;   // H : écart minimal entre les deux chignons (c − r) : sinon ils se touchent et le creux disparaît
const toUV = toUVOf({ axisU: AXIS_U, crownV: CROWN_V });
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;

export const xcOf = (S: BunsSpec, sg: 1 | -1): number => S.c + sg * S.lean;
export const rrOf = (S: BunsSpec, sg: 1 | -1): number => S.r * (1 + sg * S.skew);
/** Hauteur t du dôme à l'abscisse x (demi-ellipse : sommet en domeTop, flanc vertical à tSide). */
const domeH = (S: BunsSpec, x: number): number => { const u = Math.abs(x) / S.rD; return u >= 1 ? S.tSide : S.tSide - (S.tSide - S.domeTop) * Math.sqrt(1 - u * u); };

export function sampleBuns(seed: number): BunsSpec {
  const g = prng(seed * 7907 + 31); const R = BUNS_RANGES; const r = (k: K): number => lerp(R[k][0], R[k][1], g()); const side: 1 | -1 = g() < 0.5 ? -1 : 1;
  const rad = r('r'); const cy = clamp(r('cy'), rad - TOP_H[1], rad - TOP_H[0]); const cMin = rad + MIN_VALLEY + 0.005; const c = clamp(r('c'), cMin, Math.max(cMin, OUTER_H[1] - 1.08 * rad - 0.045)); const rD = Math.min(r('rD'), c + rad - 0.05);
  const fringe: 0 | 1 = g() < 0.34 ? 0 : 1; const lk = (): number => (g() < 0.4 ? 0 : 1);
  // passe 28 : tirages SÉPARÉS (générateur propre) — les graines de la passe 27 donnent le même chignon qu'avant, seuls le lien et les touffes s'ajoutent
  const g2 = prng(seed * 977 + 13); const tieOf = sampleTie(g2); const lobesOf = g2() < 0.34 ? (LOBE_COUNTS[Math.floor(g2() * LOBE_COUNTS.length)] as number) : 0; const lobeAmpOf = lobesOf ? lerp(LOBE_AMP[0], LOBE_AMP[1], g2()) : 0; const hlOf = sampleHl(g2);
  let S: BunsSpec = { r: rad, c, cy, skew: side * r('skew'), lean: side * r('lean'), domeTop: r('domeTop'), rD, tSide: r('tSide'), jawT: r('jawT'), hairlineT: r('hairlineT'), fringe, fringeT: r('fringeT'), arms: Math.round(r('arms')), turns: r('turns'), twist: r('twist'),
    strands: g() < 0.5 ? 2 : 3, lump: lobesOf ? Math.min(r('lump'), 0.15 * lobeAmpOf) : r('lump'), tie: g() < 0.9, tieSpec: tieOf, lobes: lobesOf, lobeAmp: lobeAmpOf, hl: hlOf, locks: [lk(), lk()], lockLen: r('lockLen'), lockW: r('lockW'), flyaways: Math.round(r('flyaways')), partOff: r('partOff'), seed };
  // la jupe de tempe finit SOUS la jonction chignon / flanc (sinon le chignon tombe en dehors de la masse) ; le chignon dépasse le dôme d'au moins 0,05 H
  for (let k = 0; k < 6; k++) { const need = Math.max(joinOf(S, 1).tJoin, joinOf(S, -1).tJoin) + 0.03; if (S.jawT >= need) break; S = { ...S, jawT: need }; }
  return S;
}

/** Jonction chignon / dôme du côté `sg` : abscisse x* où le haut du disque coupe le dôme, angles de début et de fin de l'arc, ordonnée de la jonction avec le flanc. */
export function joinOf(S: BunsSpec, sg: 1 | -1): { readonly xStar: number; readonly aStart: number; readonly aJoin: number; readonly tJoin: number } {
  const c = xcOf(S, sg); const r = rrOf(S, sg); const top = (x: number): number => S.cy - Math.sqrt(Math.max(0, r * r - (x - c) ** 2)); const f = (x: number): number => domeH(S, x) - top(x);
  let lo = Math.max(0, c - r); let hi = c; if (f(lo) > 0) hi = lo;   // pas de croisement : le dôme passe sous le disque, la jonction est son bord intérieur
  for (let i = 0; i < 40 && hi - lo > 1e-6; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
  const xStar = (lo + hi) / 2; let aStart = Math.atan2(domeH(S, xStar) - S.cy, xStar - c); if (aStart > 0) aStart = -Math.PI;   // dôme sous le disque : l'arc part du point le plus intérieur et passe PAR LE HAUT (sinon la masse exclut le chignon)
  const aJoin = Math.acos(clamp((S.rD - c) / r, -1, 1));
  return { xStar, aStart, aJoin, tJoin: S.cy + r * Math.sin(aJoin) };
}

/** Demi-contour extérieur du côté `sg`, du creux central (s = 0) vers l'extérieur puis le bas de la jupe (sg·rD, jawT). */
function half(S: BunsSpec, sg: 1 | -1): P2[] {
  const { xStar, aStart, aJoin, tJoin } = joinOf(S, sg); const c = xcOf(S, sg); const r = rrOf(S, sg); const g = prng(S.seed * 41 + (sg > 0 ? 3 : 9)); const ph = g() * Math.PI * 2; const lumps = 3 + Math.floor(g() * 3); const edges = lobeEdges(S.lobes, S.seed + (sg > 0 ? 0 : 1000));
  const out: P2[] = []; const N1 = 22; for (let i = 0; i <= N1; i++) { const x = lerp(0, xStar, i / N1); out.push([sg * x, domeH(S, x)]); }
  const NA = 56; for (let i = 1; i <= NA; i++) {
    const f = i / NA; const a = lerp(aStart, aJoin, f); const m = (1 + S.lump * Math.sin(lumps * a + ph) * Math.sin(Math.PI * f)) * lobeScale(f, edges, S.lobeAmp);   // contour dessiné à la main : l'écart s'annule aux deux bouts de l'arc (la jonction reste exacte)
    out.push([sg * (c + r * m * Math.cos(a)), S.cy + r * m * Math.sin(a)]);
  }
  const N2 = 8; for (let i = 1; i <= N2; i++) out.push([sg * (S.rD - 0.045 * (i / N2) ** 2), lerp(tJoin, S.jawT, i / N2)]);   // le flanc se resserre vers l'oreille : pas de bloc à fond plat
  return out;
}

/** Ouverture du visage : celle des autres familles (`openingRing`, suit le contour du visage) dont le haut est la lisière (sans frange) ou le bas droit de la frange. 59 points : 9 (flanc gauche) + 41 (haut) + 9 (flanc droit). */
export function bunOpening(S: BunsSpec): P2[] {
  const base = openingRing({ jawT: S.jawT, hairlineT: S.fringe ? S.fringeT : S.hairlineT }); if (!S.fringe) return base;
  const nL = 9; const th = Math.abs((base[nL - 1] as P2)[0]); const tT = (base[nL - 1] as P2)[1];   // th : abscisse où le flanc de l'ouverture commence (le haut de base déborde de 0,017 H en « bec » : il recoupait le flanc, anneau non simple relevé par `verify.ts`)
  return base.map((p, i) => (i >= nL && i < nL + 41 ? ([Math.sign(p[0]) * Math.min(Math.abs(p[0]), th), S.fringeT + (tT - S.fringeT) * (Math.min(Math.abs(p[0]), th) / th) ** 4] as P2) : p));   // bord de frange franc : plat au centre, remonte aux tempes
}
const corner = (a: P2, b: P2): P2[] => { const h = clamp(0.35 * Math.hypot(b[0] - a[0], b[1] - a[1]), 0.02, 0.08); return Array.from({ length: 9 }, (_, i) => { const x = (i + 1) / 10; return [lerp(a[0], b[0], x), lerp(a[1], b[1], x) + h * Math.sin(Math.PI * x) ** 0.75] as P2; }); };

/** Anneau complet : jupe droite → chignon droit → creux → chignon gauche → jupe gauche → ouverture du visage. `k`, `dy` : réduction autour du centre et décalage du seul bord EXTÉRIEUR (bandes de ton ; l'ouverture ne bouge pas). */
/** Contour EXTÉRIEUR seul (jupe droite → chignon droit → creux → chignon gauche → jupe gauche) : la grandeur que la vérification mesure en retour (`verify.ts`). */
export const bunsOuter = (S: BunsSpec): P2[] => { const R = half(S, 1).reverse(); const L = half(S, -1).slice(1); return [...R, ...L]; };
export function bunsRing(S: BunsSpec, k = 1, dy = 0): P2[] {
  let outer = bunsOuter(S);
  if (k !== 1 || dy !== 0) { const cyc = S.cy + 0.05; outer = outer.map((p) => [p[0] * k, cyc + (p[1] - cyc) * k + dy] as P2); }
  const op = bunOpening(S); return [...outer, ...corner(outer[outer.length - 1] as P2, op[0] as P2), ...op, ...corner(op[op.length - 1] as P2, outer[0] as P2)];
}
/** `jawBacking` : l'ouverture élargie d'un liseré de 0,015 H, plafonnée par l'extérieur de la masse (même règle que `twinBackingOf`). */
export const bunsBackingOf = (S: BunsSpec): (readonly [number, number])[] => { const ring = bunsRing(S); return bunOpening(S).map((p) => { const sg = p[0] < 0 ? -1 : 1; const xs = crossings(ring, p[1]); const w = xs.length ? (sg < 0 ? -(xs[0] as number) : (xs[xs.length - 1] as number)) : null; const s = Math.abs(p[0]) + BACKING_PAD; return toUV(sg * (w === null || w <= 0 ? s : Math.min(s, Math.max(Math.abs(p[0]), w - 0.01))), p[1]); }); };
export const bunsJoint = (S: BunsSpec): JointModel => ({ ring: bunsRing(S), jawT: S.jawT, opening: bunOpening(S), backing: bunsBackingOf(S) });

type W3 = readonly [number, number, number];
const rib = (id: number, pts: readonly (readonly [number, number, number])[], gray: readonly number[]): Ribbon => ({ id, role: 'hair', p: pts.map(([s, t, w]) => { const [u, v] = toUV(s, t); return [r4(u), r4(v), r4(w)] as const; }), g: gray.map((x) => Math.round(clamp(x, 25, 215))) });
const bez = (a: P2, c: P2, b: P2, u: number): P2 => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]];

/** Bras de spirale d'un chignon : `arms` bras (chacun `strands` brins parallèles) qui s'enroulent depuis l'attache ; rayon croissant, largeur en fuseau, corde torsadée si `twist` > 0. Gris : lumière du haut. */
export function bunStrands(S: BunsSpec, sg: 1 | -1, first: number): Ribbon[] {
  const g = prng(S.seed * 19 + (sg > 0 ? 7 : 11)); const c = xcOf(S, sg); const r = rrOf(S, sg); const dir: 1 | -1 = sg > 0 ? 1 : -1; const out: Ribbon[] = [];
  if (S.lobes > 0) { const j = joinOf(S, sg); for (const k of knotPaths(c, r, S.cy, sg, j.aStart, j.aJoin, lobeEdges(S.lobes, S.seed + (sg > 0 ? 0 : 1000)), S.seed)) out.push(rib(first + out.length, k.pts, k.gray)); return out; }   // chignon noué : spirales par touffe + cordes
  const base = Math.PI - 0.4 * sg + g() * 0.5;
  for (let a = 0; a < S.arms; a++) for (let b = 0; b < S.strands; b++) {
    const a0 = base + (2 * Math.PI * a) / S.arms + (b - (S.strands - 1) / 2) * 0.1; const ph = g() * 6.28; const pts: W3[] = []; const gr: number[] = []; const N = 26;
    for (let i = 0; i <= N; i++) {
      const f = i / N; const rho = r * (0.2 + 0.7 * f ** 0.85) + S.twist * 0.008 * Math.sin(ph + f * 22); const th = a0 + dir * S.turns * 2 * Math.PI * f; const x = c + rho * Math.cos(th); const y = S.cy + rho * Math.sin(th);
      const w = (0.012 + 0.012 * Math.sin(Math.PI * Math.min(1, f * 1.15))) * (0.85 + 0.3 * (r / 0.3)); pts.push([sg * x, y, Math.min(0.03, w)]); gr.push(lerp(58, 150, f) + 24 * (1 - 2 * clamp((y - (S.cy - r)) / (2 * r), 0, 1)) + (b - 1) * 6);
    }
    out.push(rib(first + out.length, pts, gr));
  }
  return out;
}
/** Raie centrale : zigzag fin de la lisière vers le sommet. */
export function bunPart(S: BunsSpec, id: number): Ribbon {
  const pts: W3[] = []; const gr: number[] = []; const t0 = S.fringe ? S.fringeT - 0.2 : S.hairlineT; for (let j = 0; j <= 14; j++) { const f = j / 14; pts.push([S.partOff + 0.011 * (j % 2 ? 1 : -1), lerp(t0, S.domeTop + 0.012, f), 0.012]); gr.push(j % 2 ? 175 : 70); }
  return rib(id, pts, gr);
}
/** Mèches de la calotte : de la raie vers l'attache de chaque chignon (arcs), côté par côté ; deux gris alternés. Avec frange, elles commencent AU-DESSUS d'elle (en passe 27 les « ailes » croisaient la frange). */
export function domeStrands(S: BunsSpec, first: number): Ribbon[] {
  const g = prng(S.seed * 53 + 5); const out: Ribbon[] = []; const n = 7;
  const bowl = bunOpening(S).slice(9, 50); const edgeAt = (x: number): number => { let b = bowl[0] as P2; for (const q of bowl) if (Math.abs(q[0] - x) < Math.abs(b[0] - x)) b = q; return b[1]; };   // lisière réelle : les mèches naissent DANS la masse
  for (const sg of [-1, 1] as const) for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n; const a: P2 = [S.partOff + sg * lerp(0.012, 0.05, f), S.fringe ? S.domeTop + 0.05 + 0.02 * g() : edgeAt(S.partOff + sg * lerp(0.012, 0.05, f)) - 0.02 - 0.03 * g()]; const e: P2 = [sg * xcOf(S, sg) * lerp(0.55, 0.9, f), S.cy + rrOf(S, sg) * lerp(0.05, 0.6, f)]; const ctl: P2 = [sg * xcOf(S, sg) * lerp(0.3, 0.7, f), S.domeTop + 0.02 + 0.05 * g()];
    const pts: W3[] = []; const gr: number[] = []; for (let j = 0; j <= 18; j++) { const u = j / 18; const q = bez(a, ctl, e, u); pts.push([q[0], q[1], 0.011 + 0.006 * Math.sin(Math.PI * u)]); gr.push(lerp(110, 60, u) + (i % 2 ? 14 : -10)); }
    out.push(rib(first + out.length, pts, gr));
  }
  return out;
}
/** Frange franche : mèches verticales du sommet au bord droit, léger balayage vers l'extérieur ; bout non effilé (coupe nette). Le bas de chaque mèche suit l'ouverture réelle (`bunOpening`), 0,012 H en retrait. */
export function fringeStrands(S: BunsSpec, first: number): Ribbon[] {
  if (!S.fringe) return []; const g = prng(S.seed * 67 + 9); const out: Ribbon[] = []; const n = 26; const th = 0.31; const bowl = bunOpening(S).slice(9, 50);
  const edgeAt = (s: number): number => { let best = bowl[0] as P2; for (const q of bowl) if (Math.abs(q[0] - s) < Math.abs(best[0] - s)) best = q; return best[1]; };
  for (let i = 0; i < n; i++) {
    const clump = Math.floor(i / 4); const s0 = lerp(-th, th, (i + 0.5) / n) + (g() - 0.5) * 0.014 + 0.004 * Math.sin(clump * 2.1); const tEnd = edgeAt(s0) - 0.01 - 0.014 * g(); const sg = s0 < 0 ? -1 : 1; const dx = Math.abs(s0) - xcOf(S, sg); const rr = rrOf(S, sg); const tTop = Math.abs(dx) < rr ? Math.max(S.domeTop + 0.07, S.cy + Math.sqrt(rr * rr - dx * dx) + 0.02) : S.domeTop + 0.07; if (tEnd - tTop < 0.05) continue; const w0 = 0.01 + 0.007 * g(); const pts: W3[] = []; const gr: number[] = [];   // paquets de 4 : coupe nette mais pas au cordeau
    for (let j = 0; j <= 14; j++) { const u = j / 14; pts.push([s0 * (1 + 0.05 * u) + Math.sign(s0 || 1) * 0.012 * u * u + 0.006 * Math.sin(clump + u * 3), lerp(tTop, tEnd, u), w0 + 0.004 * Math.sin(Math.PI * u)]); gr.push(lerp(62, 150, u) + (clump % 3) * 9 + 10 * g()); }
    out.push(rib(first + out.length, pts, gr));
  }
  return out;
}
/** Mèches folles (angles stratifiés : pas de grappe de traits parallèles) : fines courbes qui quittent le contour des chignons vers l'extérieur et le haut (04 et 15 en portent beaucoup). */
export function flyaways(S: BunsSpec, first: number): Ribbon[] {
  const g = prng(S.seed * 59 + 13); const out: Ribbon[] = [];
  for (let i = 0; i < S.flyaways; i++) {
    const sg: 1 | -1 = g() < 0.5 ? -1 : 1; const c = xcOf(S, sg); const r = rrOf(S, sg); const a = lerp(-2.6, 0.2, (i + g()) / Math.max(1, S.flyaways)); const p0: P2 = [c + r * Math.cos(a), S.cy + r * Math.sin(a)]; const len = lerp(0.1, 0.24, g()); const dirA = a + (g() - 0.5) * 0.9;
    const p2: P2 = [p0[0] + len * Math.cos(dirA), p0[1] + len * Math.sin(dirA)]; const ctl: P2 = [p0[0] + 0.5 * len * Math.cos(dirA + 0.5), p0[1] + 0.5 * len * Math.sin(dirA + 0.5)]; const pts: W3[] = []; const gr: number[] = [];
    for (let j = 0; j <= 10; j++) { const u = j / 10; const q = bez(p0, ctl, p2, u); pts.push([sg * q[0], q[1], 0.0095 - 0.001 * u]); gr.push(lerp(70, 140, u)); }
    out.push(rib(first + out.length, pts, gr));
  }
  return out;
}

/** Une mèche latérale : chemin (s, t, largeur) du bas de la jupe vers le bas, écarté du visage (`faceHalfAt`) ; `i` décale les mèches parallèles d'un même côté. */
export interface LockPath { readonly sg: 1 | -1; readonly pts: readonly W3[] }
export function lockPaths(S: BunsSpec): LockPath[] {
  const g = prng(S.seed * 83 + 17); const out: LockPath[] = [];
  ([-1, 1] as const).forEach((sg, side) => { const n = S.locks[side] as number; const ph = g() * 6.28; const len = S.lockLen * (0.8 + 0.4 * g());
    for (let i = 0; i < n; i++) { const pts: W3[] = []; const w0 = S.lockW * (i === 0 ? 1 : 0.8); const t0 = S.jawT - 0.1; const N = 18;
      for (let j = 0; j <= N; j++) { const f = j / N; const t = t0 + (len + 0.1) * f; const top = clamp(f / 0.14, 0, 1); const w = Math.max(0.03, w0 * (0.5 + 0.5 * top * top * (3 - 2 * top)) * (1 - 0.55 * f ** 1.6)); const wave = 0.04 * Math.sin(ph + f * 4.2) * (0.4 + f) + 0.012 * Math.sin(2.3 * ph + f * 9); const base = S.rD - 0.03 + 0.03 * f + wave + i * (S.lockW + 0.02) * 0.9;
        const s = Math.max(base, faceHalfAt(Math.min(1, t)) + (-0.06) + w / 2 + i * (S.lockW + 0.02) * 0.9); pts.push([sg * s, t, w]); }
      out.push({ sg, pts }); } });
  return out;
}
/** Contour fermé d'une mèche (bord gauche aller, bord droit retour) ; `kb` rétrécit la largeur, `tMin` coupe le haut (les bandes de ton ne recouvrent pas la jupe : évenodd). */
export function lockRing(L: LockPath, kb = 1, tMin = -Infinity): P2[] {
  const pts = L.pts.filter((p) => p[1] >= tMin); if (pts.length < 3) return []; const left: P2[] = []; const right: P2[] = [];
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)] as W3; const b = pts[Math.min(pts.length - 1, i + 1)] as W3; let dx = b[0] - a[0]; let dy = b[1] - a[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; const h = (p[2] * kb) / 2; left.push([p[0] - dy * h, p[1] + dx * h]); right.push([p[0] + dy * h, p[1] - dx * h]); });
  const tip = pts[pts.length - 1] as W3; const cap: P2[] = [-0.7, 0, 0.7].map((a) => [tip[0] + Math.sin(a) * (tip[2] * kb) / 2, tip[1] + 0.02 * Math.cos(a)] as P2);   // bout arrondi
  return [...left, ...cap, ...right.reverse()];
}
/** Masse pleine d'une mèche : son contour, dont le côté VISAGE est prolongé jusque sous le bord du visage (0,09 H) à hauteur de l'oreille (jawT → jawT + 0,2). Sans cela, un interstice de fond reste enclos entre joue, oreille et mèche (trou relevé au rendu, passe 27). Le visage est peint par-dessus : le prolongement ne se voit pas. */
export function lockSolid(S: BunsSpec, L: LockPath): P2[] {
  const mid = (t: number): number => { let b = L.pts[0] as W3; for (const q of L.pts) if (Math.abs(q[1] - t) < Math.abs(b[1] - t)) b = q; return Math.abs(b[0]); };
  return lockRing(L, 1.04).map((p) => { const a = Math.abs(p[0]); if (a >= mid(p[1]) || p[1] > S.jawT + 0.2) return p; const k = clamp((p[1] - (S.jawT + 0.08)) / 0.12, 0, 1); return [L.sg * lerp(Math.min(a, faceHalfAt(Math.min(1, p[1])) - 0.09), a, k), p[1]] as P2; });
}
export function lockRibbons(S: BunsSpec, first: number): Ribbon[] {
  const out: Ribbon[] = [];
  for (const L of lockPaths(S)) { const off = (k: number): readonly W3[] => L.pts.map((p) => [p[0] + L.sg * k * p[2] * 0.5, p[1], 0.0105] as const);
    out.push(rib(first + out.length, off(-0.8), L.pts.map((_, j) => 60 + j * 4)), rib(first + out.length, off(0.8), L.pts.map((_, j) => 60 + j * 4)));
    for (const k of [-0.4, 0, 0.4]) out.push(rib(first + out.length, off(k).map((q, j) => [q[0] + L.sg * 0.012 * Math.sin(j * 0.9 + k * 7), q[1], q[2]] as const).slice(2, -1), L.pts.slice(2, -1).map((_, j) => 110 + j * 3 + 20 * k))); }   // brins intérieurs : le sens de la chute se lit
  return out;
}

const area2 = (r: readonly (readonly [number, number])[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as readonly [number, number])[0] * (r[i] as readonly [number, number])[1] - (r[i] as readonly [number, number])[0] * (r[k] as readonly [number, number])[1]; return a; };

export function bunsProfile(S: BunsSpec): RibbonProfile {
  const A = afro as unknown as RibbonProfile; const uv = (ring: readonly P2[]): (readonly [number, number])[] => ring.map((p) => toUV(p[0], p[1]));
  const ring = bunsRing(S); const locks = lockPaths(S); const ribbons: Ribbon[] = [bunPart(S, 0)];
  for (const sg of [1, -1] as const) ribbons.push(...bunStrands(S, sg, ribbons.length));
  const tones0 = [1, 0.95, 0.9, 0.85].map((k, i) => ({ gray: [224, 190, 154, 122][i] as number, ring: i === 0 ? ring : bunsRing(S, k, [0, 0.012, 0.026, 0.04][i] as number) }));
  const hl = S.hl ? highlightPieces(S.hl, { discs: ([1, -1] as const).map((sg) => ({ c: xcOf(S, sg), r: rrOf(S, sg), cy: S.cy, sg })), mass: ring, area: Math.abs(area2(ring)) / 2, grayAt: (p) => { let gr = 224; for (const t of tones0) if (inside(t.ring, p)) gr = t.gray; return gr; }, domeR: S.rD, seed: S.seed, low: [S.cy + 0.3 * S.r, 1] }, toUV) : [];
  const ties0 = S.tie ? ([1, -1] as const).flatMap((sg) => tieAccessories(S.tieSpec, xcOf(S, sg), rrOf(S, sg), S.cy, sg, toUV)) : [];
  const accessories = [...hl, ...ties0];   // reflets d'abord, liens par-dessus
  ribbons.push(...domeStrands(S, ribbons.length), ...fringeStrands(S, ribbons.length), ...flyaways(S, ribbons.length), ...lockRibbons(S, ribbons.length));
  // bandes de ton emboîtées (lumière du haut) ; les mèches latérales commencent SOUS la jupe (évenodd : un recouvrement ferait un trou), leurs masses pleines (non nul) remontent sous elle
  const lv = [{ level: 1, gray: 224, k: 1, dy: 0, kb: 1 }, { level: 2, gray: 190, k: 0.95, dy: 0.012, kb: 0.9 }, { level: 3, gray: 154, k: 0.9, dy: 0.026, kb: 0.74 }, { level: 4, gray: 122, k: 0.85, dy: 0.04, kb: 0.55 }];
  const tones: ToneMass[] = lv.map((l) => ({ level: l.level, gray: l.gray, rings: [uv(l.level === 1 ? ring : bunsRing(S, l.k, l.dy)), ...locks.map((L) => uv(lockRing(L, l.kb, S.jawT + 0.05))).filter((r) => r.length)] }));
  const solids: SolidMass[] = [{ role: 'hair' as const, ring: uv(ring) }, ...locks.map((L) => ({ role: 'hair' as const, ring: uv(lockSolid(S, L)) }))].map((m) => ({ ...m, ring: area2(m.ring) > 0 ? [...m.ring].reverse() : m.ring }));
  return { frame: A.frame, landmarks: A.landmarks, protect: A.protect, limits: BUNS_LIMITS as never, styleLimits: A.styleLimits, countLimits: [40, 900], isoLimits: A.isoLimits, ribbons, solids, tones, ...(accessories.length ? { accessories } : {}) } as RibbonProfile;
}
