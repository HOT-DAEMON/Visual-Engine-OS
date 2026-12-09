import afro from '../profiles/curly_afro_crown.ribbons.json';
import type { Ribbon, RibbonProfile, SolidMass, ToneMass } from '../ribbon';
import { prng } from '../vec';
import { lerp, toUVOf, type P2 } from '../puff/kit';
import { AXIS_U, CROWN_V, MIN_LOBE, faceHalfAt, horseshoe, lobeThickness, jawBackingOf, openingRing, type PuffSpec } from '../puff/puff';
import type { JointModel } from '../puff/verify';
import { axisFromPolyline, makeAxis, plaitBody, plaitModel, plaitRibbons, type PlaitModel, type PlaitSpec } from './plait';
import { GRAY_HI, GRAY_LO } from '../repr/restitute';
import { LENGTH_LOWER_BOUND_H, GRAY_CONTOUR, GRAY_FILL, GRAY_LIGHT, PITCH_OVER_WIDTH, ROOT_SHADE, TAPER, TILT_DEG, WIDTH, span } from './refs';

/**
 * FAMILLE « LONGUE TRESSE » (passe 25, références 09, 33, 41 ; docs/HAIR-BRAID-FAMILY.md) : une calotte lisse (le fer à cheval de `puff.ts`, sans boucles) d'où pendent une ou deux longues tresses à 3 brins.
 * Les PLAGES ne sont pas écrites à la main : elles sortent des échantillons mesurés (`refs.ts`, règle `widenBounds` de la passe 24), bornées par la physique (une tresse ne dépasse pas 0,2 H de large, un pas reste ≥ 0,6 largeur).
 * Les paramètres contrôlés sont ceux que les descripteurs MESURENT : largeur, pas / largeur, inclinaison, resserrement, rangées, ombre de racine. Le reste (calotte, abscisse, longueur) est posé dans le repère de tête et ancré à la calotte.
 */
export interface BraidPlacement { readonly sg: 1 | -1; readonly s0: number; readonly t0: number; readonly len: number; readonly drift: number; readonly sway: number; readonly phase: number; readonly plait: PlaitSpec }
export interface BraidSpec { readonly cap: PuffSpec; readonly braids: readonly BraidPlacement[]; readonly cornrows: number; readonly cornW: number; readonly seed: number }

const clampR = (r: readonly [number, number], lo: number, hi: number): readonly [number, number] => [Math.max(lo, r[0]), Math.min(hi, r[1])];
/** Plages mesurées (refs.ts) puis bornées. `len` : borne basse 1,0 H connue (tresses coupées par le cadre), haut = 1,6 H (genou) — DÉDUIT, non mesuré. */
export const BRAID_RANGES = {
  w: clampR(span(WIDTH, 0.01), 0.07, 0.16), rho: clampR(span(PITCH_OVER_WIDTH, 0.05), 0.6, 0.92), tilt: clampR(span(TILT_DEG, 3), 24, 34), taper: clampR(span(TAPER, 0.05), 0.6, 1.0), rootShade: clampR(span(ROOT_SHADE, 0.03), 0, 0.25),
  len: [1.0, 1.6] as const, drift: [0, 0.07] as const, sway: [0, 0.012] as const, s0: [0.4, 0.48] as const, above: [0.05, 0.1] as const, rx: [0.46, 0.66] as const, jawT: [0.58, 0.74] as const, cornrows: [6, 9] as const, cornW: [0.04, 0.056] as const, hairlineT: [0.12, 0.28] as const, lean: [0, 0.05] as const,
};
/**
 * Gris du contour / remplissage / reflet = moyenne des p10 / p50 / p90 MESURÉS sur la bande d'axe de 09 (luminance papier : 1 = blanc), convertis en gris MOTEUR.
 * L'échelle du moteur n'est pas la luminance papier : g ∈ [GRAY_LO, GRAY_HI] est un ton relatif de la palette des cheveux, dont le haut est éclairci vers le blanc sur cheveux sombres (`darkLift`) ; un reflet
 * à 0,82 de papier devenait un blanc crème (fentes blanches vues au rendu). Gain 0,85 : le reflet reste dans la teinte des cheveux.
 */
const mean = (xs: readonly { readonly v: number }[]): number => xs.reduce((s, x) => s + x.v, 0) / xs.length;
export const GAIN = 0.85; const engineGray = (l: number): number => Math.round(GRAY_LO + (GRAY_HI - GRAY_LO) * GAIN * l);
export const BRAID_GRAY = { contour: engineGray(mean(GRAY_CONTOUR)), fill: engineGray(mean(GRAY_FILL)), light: engineGray(mean(GRAY_LIGHT)) } as const;

export const toUV = toUVOf({ axisU: AXIS_U, crownV: CROWN_V });
const INNER_CLEAR = 0.02;   // H : jeu minimal entre le bord intérieur de la tresse et le visage (`faceHalfAt`, enveloppe BASSE des visages)

/** Demi-largeur MAXIMALE du visage rendu sur la hauteur des tresses (t ∈ [0,45 ; 2]) : enveloppe de `faceHalfAt`. */
const FACE_MAX = Math.max(...Array.from({ length: 40 }, (_, i) => faceHalfAt(0.45 + (i * 1.55) / 39)));
/** Bord extérieur (côté +) d'un anneau (s, t) à la hauteur t : plus grande abscisse des arêtes qui coupent la droite. */
export function rimAt(ring: readonly P2[], t: number, sg: 1 | -1 = 1): number {
  let m = -Infinity; for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const a = ring[i] as P2; const b = ring[k] as P2; if ((a[1] > t) !== (b[1] > t)) m = Math.max(m, sg * (a[0] + ((t - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))); }
  return m;   // distance (≥ 0 si la tresse est du côté sg) du bord extérieur à l'axe du visage
}
export function sampleBraid(seed: number): BraidSpec {
  const g = prng(seed * 8191 + 41); const r = (k: keyof typeof BRAID_RANGES): number => lerp(BRAID_RANGES[k][0], BRAID_RANGES[k][1], g());
  const above = r('above'); const jawT = r('jawT'); const ry = (jawT + above) / 1.8; const side: 1 | -1 = g() < 0.5 ? -1 : 1;
  const w = r('w'); const lean = r('lean'); const rxNeed = (FACE_MAX + INNER_CLEAR + 0.25 * w + 0.03 + lean) / 0.92;   // la calotte doit être assez large pour que la tresse (largeur w) naisse d'elle sans toucher le visage (rim/rx ≈ 0,92 à t0, lu sur `horseshoe`)
  let cap: PuffSpec = { rx: Math.max(r('rx'), rxNeed), above, jawT, ry, cy: ry - above, lean: side * lean, skew: 0, scallops: 12, scallopAmp: 0.012, hairlineT: r('hairlineT'), curls: 0, curlR: [0.02, 0.04], turns: [1, 1.5], flyaways: 0, drops: [0, 0], dropLen: 0, seed };
  // contrainte d'anatomie de la couronne (`sampleSpec`, cale de la graine 7) : chaque lobe garde ≥ MIN_LOBE à la mâchoire ; on réduit d'abord la dissymétrie (lean), puis on ÉLARGIT la calotte (jamais on n'amincit la masse)
  for (let k = 0; k < 40; k++) { const th = lobeThickness(horseshoe(cap), jawT - 0.04); if (th && Math.min(th[0], th[1]) >= MIN_LOBE) break; cap = k < 12 ? { ...cap, lean: cap.lean * 0.78 } : { ...cap, rx: cap.rx + 0.008 }; }
  const two = g() < 0.7; const base: PlaitSpec = { w, taper: r('taper'), rho: r('rho'), tiltDeg: r('tilt'), rows: w >= 0.125 && g() < 0.5 ? 3 : 2, strands: 3, rootShade: r('rootShade'), tie: g() < 0.5, gray: BRAID_GRAY, seed };
  const one = (sg: 1 | -1, k: number): BraidPlacement => {
    const plait: PlaitSpec = k === 0 ? base : { ...base, w: base.w * lerp(0.9, 1, g()), tie: g() < 0.5, seed: seed + 17 };
    const t0 = jawT - 0.15; const len = Math.max(LENGTH_LOWER_BOUND_H, r('len') * (k === 0 ? 1 : lerp(0.85, 1, g()))) + 0.08;   /* départ SOUS la calotte (corps masqué par la masse), longueur visible inchangée (+0,08) */
    // abscisse : jamais contre le visage (bord intérieur ≥ visage le plus large sur la hauteur de la tresse + jeu) ET la tresse naît de la masse (le quart intérieur de son départ est SOUS la calotte : s0 ≤ bord de la calotte + w/4)
    const inner = FACE_MAX + INNER_CLEAR + plait.w / 2; const rim = rimAt(horseshoe(cap), t0, sg); const s0 = Math.max(inner, Math.min(r('s0'), rim + 0.25 * plait.w - 0.012));
    // t0 : la tresse sort de DESSOUS la calotte
    // dérive vers l'axe du visage : bornée pour que le bord intérieur reste à FACE_CLEAR du visage sur toute la longueur (la dérive est un tirage, pas un droit de passer sur la joue)
    let drift = r('drift'); const sway = r('sway'); const phase = g() * Math.PI * 2;
    const clear = (d: number): boolean => { const ax = makeAxis(sg * s0, t0, len, sg, d, sway, phase, 40); return ax.pts.every((p) => p[1] <= 0.45 || Math.abs(p[0]) - plait.w / 2 >= faceHalfAt(p[1]) + 0.02); };
    for (let n = 0; n < 8 && !clear(drift); n++) drift *= 0.6;
    if (!clear(drift)) drift = 0;
    return { sg, s0, t0, len, drift, sway, phase, plait };
  };
  const spec: BraidSpec = { cap, braids: two ? [one(1, 0), one(-1, 1)] : [one(side, 0)], cornrows: Math.round(r('cornrows')), cornW: r('cornW'), seed };
  // limite de style du moteur : ≤ 900 rubans. Les lignes de mèche (niveau fibre, NON mesuré) sont ce qu'on sacrifie d'abord, jamais les rangées de lentilles (mesurées).
  for (const strands of [3, 2, 1]) { const s2 = { ...spec, braids: spec.braids.map((b) => ({ ...b, plait: { ...b.plait, strands } })) }; if (braidProfile(s2).ribbons.length <= 880) return s2; }
  return { ...spec, braids: spec.braids.map((b) => ({ ...b, plait: { ...b.plait, strands: 1 } })) };
}

export const modelOf = (b: BraidPlacement): PlaitModel => plaitModel(makeAxis(b.sg * b.s0, b.t0, b.len, b.sg, b.drift, b.sway, b.phase), b.plait);

/**
 * NATTES COLLÉES (cornrows, visibles sur 09 et 33) : de la lisière (la même courbe que l'ouverture du visage) vers le contour de la calotte, en arc au-dessus du crâne ; chaque natte est un TRESSAGE à une rangée de lentilles en zigzag
 * (`plaitModel`, version légère). Largeur lue sur 09 (~14 px / 378 = 0,037 H) : DÉDUITE (lecture visuelle), plage [0,04 ; 0,056] (plancher du trait de style).
 */
/** Les nattes collées couvrent TOUT le crâne (09 : aucune plage lisse entre la lisière et le contour) : elles finissent au contour (0,97 du rayon de la calotte) et leur dernier arc descend sur le lobe latéral (angle négatif = sous l'équateur de la calotte). Avant la passe 26 : 78° → 14° à 0,9 du rayon — un « bol » noir lisse autour des nattes. */
export const CORN_ANGLE = [82, -38] as const; export const CORN_REACH = 0.95;
export function cornrowModels(S: PuffSpec, n: number, w: number): PlaitModel[] {
  const out: PlaitModel[] = []; const tT = Math.min(0.38, S.jawT);
  for (const sg of [-1, 1] as const) for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n; const sS = sg * lerp(0.03, 0.3, f); const tS = S.hairlineT + (tT - S.hairlineT) * Math.abs(sS / 0.34) ** 2.2 - 0.01;
    const al = ((lerp(CORN_ANGLE[0], CORN_ANGLE[1], f)) * Math.PI) / 180; const e: P2 = [S.lean + sg * S.rx * CORN_REACH * Math.cos(al), Math.min(S.jawT - 0.03, S.cy - S.ry * CORN_REACH * Math.sin(al))];
    const c: P2 = [lerp(sS, e[0], 0.4), Math.max(S.cy - S.ry * 0.92, Math.min(tS, e[1]) - 0.045 - 0.04 * (1 - f))]; const raw: P2[] = [];   /* le point de contrôle ne dépasse pas le sommet de la calotte (sinon l'arc déborde du contour) */
    for (let j = 0; j <= 24; j++) { const u = j / 24; raw.push([(1 - u) ** 2 * sS + 2 * u * (1 - u) * c[0] + u * u * e[0], (1 - u) ** 2 * tS + 2 * u * (1 - u) * c[1] + u * u * e[1]]); }
    out.push(plaitModel(axisFromPolyline(raw, 60), { w, taper: 1, rho: 0.85, tiltDeg: 35, rows: 1, strands: 1, rootShade: 0.1, tie: false, gray: BRAID_GRAY, seed: S.seed * 31 + i }));
  }
  return out;
}
/** Raie centrale : zigzag fin de la lisière vers le sommet. */
export function partLine(S: PuffSpec, firstId: number): Ribbon {
  const r4 = (x: number): number => Math.round(x * 1e4) / 1e4; const part: [number, number, number][] = []; const pg: number[] = [];
  for (let j = 0; j <= 14; j++) { const f = j / 14; const [u, v] = toUV(0.012 * (j % 2 ? 1 : -1), lerp(S.hairlineT - 0.13, S.hairlineT, f)); part.push([r4(u), r4(v), 0.014]); pg.push(j % 2 ? BRAID_GRAY.light - 30 : BRAID_GRAY.contour); }
  return { id: firstId, role: 'hair', p: part, g: pg };
}

export function braidProfile(S: BraidSpec): RibbonProfile {
  const A = afro as unknown as RibbonProfile; const uv = (ring: readonly P2[]): (readonly [number, number])[] => ring.map((p) => toUV(p[0], p[1]));
  const cap = horseshoe(S.cap); const models = S.braids.map(modelOf); const ribbons: Ribbon[] = [partLine(S.cap, 0)];
  for (const M of cornrowModels(S.cap, S.cornrows, S.cornW)) ribbons.push(...plaitRibbons(M, toUV, ribbons.length, true));
  for (const M of models) ribbons.push(...plaitRibbons({ ...M, lenses: M.lenses.filter((L) => !inRing(L.c, cap)) }, toUV, ribbons.length));   // les lentilles ne se posent que là où la tresse est HORS calotte ; le corps plein, lui, remonte sous la calotte (pas de fente blanche à la sortie)
  // tons : la calotte (4 niveaux emboîtés) + le corps de chaque tresse. Le ton d'une tresse démarre là où elle SORT de la calotte (évenodd : un recouvrement ferait un trou) :
  // dt = longueur d'axe jusqu'au dernier point de la silhouette de la tresse encore DANS la calotte (+ marge), mesuré par point-dans-polygone, pas une constante.
  const dtOf = (M: PlaitModel): number => { let dt = 0; for (const q of plaitBody(M)) if (inRing(q, cap)) dt = Math.max(dt, q[1] - (M.axis.pts[0] as P2)[1]); return dt > 0 ? dt + 0.012 : 0; };
  // la calotte est COLLÉE au crâne (lobe de 0,15-0,2 H) : réduire son bord extérieur comme pour une couronne (k jusqu'à 0,68) le fait passer SOUS le contour du visage (cale claire vue sur la joue) ; réduction faible, décalée vers le bas
  const lv = [{ level: 1, gray: 224, k: 1, dy: 0, kb: 1 }, { level: 2, gray: 190, k: 0.97, dy: 0.01, kb: 0.9 }, { level: 3, gray: 154, k: 0.94, dy: 0.02, kb: 0.74 }, { level: 4, gray: 122, k: 0.91, dy: 0.03, kb: 0.55 }];
  const tones: ToneMass[] = lv.map((l) => ({ level: l.level, gray: l.gray, rings: [uv(l.level === 1 ? cap : horseshoe(S.cap, l.k, l.dy)), ...models.map((M) => uv(plaitBody(M, l.kb, dtOf(M))))] }));
  // masses pleines peintes en remplissage NON NUL dans un seul chemin : deux anneaux de sens opposés qui se recouvrent s'ANNULENT (trou blanc à la sortie de la tresse) → même orientation partout
  const solids: SolidMass[] = [{ role: 'hair' as const, ring: uv(cap) }, ...models.map((M) => ({ role: 'hair' as const, ring: uv(plaitBody(M, 1.04)) }))].map((m) => ({ ...m, ring: area2(m.ring) > 0 ? [...m.ring].reverse() : m.ring }));
  const limits = { crown: [0, 1.5], overhang: [0, 1], width: [0.5, 3], fringe: [-1, 1], side: [-1, 1.8] } as const;
  return { frame: A.frame, landmarks: A.landmarks, protect: A.protect, limits: limits as never, styleLimits: A.styleLimits, countLimits: [40, 900], isoLimits: A.isoLimits, ribbons, solids, tones } as RibbonProfile;
}
/** Double de l'aire signée d'un anneau (formule du lacet). */
const area2 = (r: readonly (readonly [number, number])[]): number => { let a = 0; for (let i = 0, k = r.length - 1; i < r.length; k = i++) a += (r[k] as readonly [number, number])[0] * (r[i] as readonly [number, number])[1] - (r[i] as readonly [number, number])[0] * (r[k] as readonly [number, number])[1]; return a; };
/** Point dans un anneau (règle de parité). */
function inRing(q: P2, ring: readonly P2[]): boolean {
  let c = false; for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const a = ring[i] as P2; const b = ring[k] as P2; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }
  return c;
}
export const braidBackingOf = (S: BraidSpec): (readonly [number, number])[] => jawBackingOf(S.cap);
/** Jonction visage / masse de la calotte : mêmes invariants que la couronne (`verifyJointModel`). */
export const braidJoint = (S: BraidSpec): JointModel => ({ ring: horseshoe(S.cap), jawT: S.cap.jawT, opening: openingRing(S.cap), backing: jawBackingOf(S.cap) });
