import afro from '../profiles/curly_afro_crown.ribbons.json';
import type { Ribbon, RibbonProfile, SolidMass, ToneMass } from '../ribbon';
import { prng } from '../vec';
import { clamp, crossings, edgeDist, inside, lerp, ringlet, spiral, toUVOf, type P2 } from './kit';

/**
 * FAMILLE « COURONNE BOUCLÉE » (afro, puff) : générateur PARAMÉTRIQUE dans la représentation riche (`RibbonProfile` : masse pleine + bandes de ton + rubans de boucles), pas en lames de mèches.
 * Pourquoi pas `LockSpec` : essayé en premier (profil `CURLY_PUFF`, abandonné) — des lames en « feuille » ne font pas un volume bouclé, le haut du crâne devient un gribouillis noir (docs/HAIR-FAMILY-GAPS.md).
 * La masse est un FER À CHEVAL festonné autour du visage (bord extérieur : scallops ; bord intérieur : lisière haute + tempes), les boucles sont des spirales à largeur décroissante posées par rejet de collision.
 *
 * PARAMÉTRÉ PAR LES DESCRIPTEURS (passe 24, docs/HAIR-PUFF-REALISM.md) : les contrôles sont des grandeurs que la famille MESURE (`above` = mass.above, `jawT` = fin des lobes, `lean`/`skew` = mass.symmetry et mass.balance),
 * l'ellipse (`ry`, `cy`) en est DÉDUITE. Avant, `ry` et `cy` étaient libres et la contrainte de mâchoire poussait `ry` jusqu'à 1,04 H : `above` montait à 0,74 H, hors de toute référence (0,30-0,44).
 * Dissymétrie : les trois références mesurent une symétrie de 0,72-0,82 et une balance jusqu'à −0,14 ; le fer à cheval miroir donnait 0,93-0,99. L'OUVERTURE du visage ne bouge pas : seule la masse extérieure se décale et se déséquilibre.
 */
export interface PuffSpec {
  readonly rx: number; readonly above: number; readonly jawT: number;      // demi-largeur (H), hauteur au-dessus du crâne (H), t où les lobes finissent
  readonly ry: number; readonly cy: number;                                // DÉDUITS de above et jawT (ellipse de la couronne)
  readonly lean: number; readonly skew: number;                            // décalage latéral de la masse extérieure (H) et dissymétrie relative des demi-largeurs
  readonly scallops: number; readonly scallopAmp: number; readonly hairlineT: number;
  readonly curls: number; readonly curlR: readonly [number, number]; readonly turns: readonly [number, number];
  readonly flyaways: number; readonly drops: readonly [number, number]; readonly dropLen: number;   // boucles échappées du contour ; boucles pendantes (gauche, droite) et leur longueur
  readonly seed: number;
}
type RangeKey = 'rx' | 'above' | 'jawT' | 'scallops' | 'scallopAmp' | 'hairlineT' | 'curls' | 'flyaways' | 'dropLen' | 'lean' | 'skew';
export type PuffRanges = { readonly [K in RangeKey]: readonly [number, number] };
/** Plages de la famille. `lean` et `skew` sont des MODULES (le signe est tiré). Bornes tirées des descripteurs mesurés sur h14, h08, h16 UNIQUEMENT (h43, touffes jumelles, est hors famille : docs/HAIR-FAMILY-VALIDATION.md). */
export const PUFF_RANGES: PuffRanges = { rx: [0.62, 0.96], above: [0.28, 0.46], jawT: [0.62, 0.9], scallops: [9, 16], scallopAmp: [0.03, 0.058], hairlineT: [0.1, 0.3], curls: [110, 260], flyaways: [0, 12], dropLen: [0.14, 0.3], lean: [0.04, 0.085], skew: [0, 0.05] };

export const AXIS_U = -0.162; export const CROWN_V = -0.5;   // axe du visage déduit de h14 ; sommet du crâne (unité = hauteur de tête)
const toUV = toUVOf({ axisU: AXIS_U, crownV: CROWN_V });
const JAW_SIN = 0.8;           // l'ellipse finit à sin a = 0,8 : les lobes se terminent en arrondi sous l'oreille, pas en bande
export const MIN_LOBE = 0.13;         // H : épaisseur minimale d'un lobe de mâchoire (cale de la graine 7 : bande plate sous la tempe)

/** Épaisseur (H) des deux lobes de mâchoire à l'ordonnée t : [gauche, droite], ou null si un côté n'a pas deux bords (masse interrompue). */
export function lobeThickness(ring: readonly P2[], t: number): readonly [number, number] | null {
  const xs = crossings(ring, t); const L = xs.filter((x) => x < 0); const R = xs.filter((x) => x > 0); if (L.length < 2 || R.length < 2) return null;   // chaque côté doit avoir un bord extérieur ET un bord intérieur (le nombre exact de traversées varie avec les festons)
  return [Math.max(...L) - (xs[0] as number), (xs[xs.length - 1] as number) - Math.min(...R)];   // du bord extérieur (extrême) au bord intérieur le plus proche de l'axe : robuste aux festons (plusieurs traversées du même bord)
}

export function sampleSpec(seed: number): PuffSpec {
  const g = prng(seed * 7919 + 13); const r = (k: RangeKey): number => lerp(PUFF_RANGES[k][0], PUFF_RANGES[k][1], g());
  const rx = r('rx'); const above = r('above'); const jawT = r('jawT'); const ry = (jawT + above) / (1 + JAW_SIN);
  const side: 1 | -1 = g() < 0.5 ? -1 : 1;   // lean et skew du MÊME signe : l'asymétrie se cumule au lieu de se compenser (graine 124 : symétrie 0,95 malgré lean +0,06)
  const hasDrop = (): number => (g() < 0.45 ? 0 : g() < 0.6 ? 1 : 2);
  let spec: PuffSpec = { rx, above, jawT, ry, cy: ry - above, lean: side * r('lean'), skew: side * r('skew'), scallops: Math.round(r('scallops')), scallopAmp: r('scallopAmp'), hairlineT: r('hairlineT'),
    curls: Math.round(r('curls')), curlR: [0.022, 0.05 + 0.02 * g()] as const, turns: [1.0, 1.5 + 0.4 * g()] as const, flyaways: Math.round(r('flyaways')), drops: [hasDrop(), hasDrop()] as const, dropLen: r('dropLen'), seed };
  // Contrainte d'anatomie (cale de la graine 7) : chaque lobe garde ≥ MIN_LOBE de masse à la mâchoire. La dissymétrie est réduite (jamais la masse) jusqu'à ce que les DEUX côtés la respectent.
  for (let k = 0; k < 14; k++) { const th = lobeThickness(horseshoe(spec), jawT - 0.04); if (th && Math.min(th[0], th[1]) >= MIN_LOBE) break; spec = { ...spec, lean: spec.lean * 0.78, skew: spec.skew * 0.78 }; }
  return spec;
}

/** Festons du bord extérieur : amplitudes par feston, phase, et le générateur déjà avancé (les arrondis de bas de flanc tirent la suite). Partagé par `horseshoe` et par l'ombrage des boucles. */
function scallopOf(S: PuffSpec): { amp: number[]; ph: number; g: () => number } {
  const g = prng(S.seed * 31 + 5); const amp = Array.from({ length: S.scallops }, () => 0.7 + 0.6 * g()); const ph = g(); return { amp, ph, g };
}
const a0Of = (S: PuffSpec): number => Math.asin(clamp((S.cy - S.jawT) / S.ry, -0.95, 0.95));

/** Fer à cheval : bord extérieur festonné (de bas droite à bas gauche en passant par le haut), puis bord intérieur (face) de bas gauche à bas droite. */
export function horseshoe(S: PuffSpec, k = 1, dy = 0): P2[] {
  const { amp, ph, g } = scallopOf(S); const a0 = a0Of(S); const N = 28 * S.scallops; const out: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N; const a = lerp(a0, Math.PI - a0, f); const kk = f * S.scallops + ph; const idx = Math.floor(kk) % S.scallops; const x = kk - Math.floor(kk);
    const arch = Math.sin(Math.PI * x) ** 0.6 - 0.62;                        // arche arrondie, creux pincé entre deux festons
    const m = 1 + S.scallopAmp * (amp[idx] as number) * arch; const c = Math.cos(a);
    out.push([S.rx * (1 + S.skew * Math.sign(c)) * c * m + S.lean, S.cy - S.ry * Math.sin(a) * m]);
  }
  // bandes de ton : seul le bord EXTÉRIEUR est réduit autour du centre (k) et décalé (dy) ; l'ouverture du visage ne bouge pas (sinon la bande recouvre le front)
  if (k !== 1 || dy !== 0) { const cyc = S.cy + 0.05; for (let i = 0; i < out.length; i++) { const p = out[i] as P2; out[i] = [p[0] * k, cyc + (p[1] - cyc) * k + dy]; } }
  const inner = openingRing(S); const lo = out[out.length - 1] as P2; const ro = out[0] as P2; const il = inner[0] as P2; const ir = inner[inner.length - 1] as P2;
  // bas des flancs : un afro finit en BULBE, pas en coupe plate. Demi-ellipse dont la hauteur suit la largeur du lobe (0,42 × portée) : avec l'ouverture qui suit le visage, la portée atteint 0,3 H et un renflement fixe de 0,03-0,08 H se lisait comme un coup de ciseaux.
  const corner = (a: P2, b: P2, jitter: number): P2[] => { const h = clamp(0.42 * Math.hypot(b[0] - a[0], b[1] - a[1]), 0.04, 0.17) * jitter; return Array.from({ length: 11 }, (_, i) => { const x = (i + 1) / 12; return [lerp(a[0], b[0], x), lerp(a[1], b[1], x) + h * Math.sin(Math.PI * x) ** 0.75] as P2; }); };
  return [...out, ...corner(lo, il, 0.9 + 0.2 * g()), ...inner, ...corner(ir, ro, 0.9 + 0.2 * g())];
}

/**
 * ENVELOPPE INFÉRIEURE de la demi-largeur (H) du visage rendu, par ordonnée t (0 = sommet, 1 = menton) : minimum, sur 12 visages tirés par `generateRandomFace` (graines 321 et 1-11), de `halfWidthAt(outline, y) / H`
 * (`scripts/hair-grammar/_faces.ts` → docs/HAIR-PUFF-REALISM.md). Elle varie beaucoup d'un visage à l'autre (à t = 0,65 : 0,27 à 0,43 ; la tête par défaut donne 0,41) : une ouverture calée sur la tête par défaut laissait, pour les visages
 * étroits, une bande de fond plate entre la joue et le lobe. L'ouverture doit être CACHÉE derrière n'importe quel visage : elle suit l'enveloppe inférieure ; un visage plus large recouvre simplement un peu plus de cheveux.
 */
export const FACE_LOW: readonly (readonly [number, number])[] = [[0.02, 0.12], [0.06, 0.19], [0.1, 0.24], [0.15, 0.29], [0.2, 0.32], [0.25, 0.33], [0.3, 0.34], [0.38, 0.34], [0.45, 0.35], [0.55, 0.31], [0.65, 0.26], [0.75, 0.23], [0.85, 0.17], [0.92, 0.115], [1, 0.06]];
export const faceHalfAt = (t: number): number => {
  if (t <= (FACE_LOW[0] as readonly [number, number])[0]) return (FACE_LOW[0] as readonly [number, number])[1];
  for (let i = 1; i < FACE_LOW.length; i++) { const a = FACE_LOW[i - 1] as readonly [number, number]; const b = FACE_LOW[i] as readonly [number, number]; if (t <= b[0]) return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); }
  return (FACE_LOW[FACE_LOW.length - 1] as readonly [number, number])[1];
};
const TEMPLE = 0.34; const TEMPLE_T = 0.38; const NECK_HALF = 0.06;   // largeur de l'ouverture au temple ; ordonnée du temple ; plancher (demi-menton)
/** Largeur de l'ouverture à t : 95 % de l'enveloppe inférieure des visages (les cheveux passent DERRIÈRE le visage), plafonnée au temple. */
const openHalf = (t: number): number => Math.max(NECK_HALF, Math.min(TEMPLE, 0.95 * faceHalfAt(t)));

/**
 * Ouverture du visage (bord intérieur du fer à cheval) : mâchoire gauche → tempe → lisière → tempe → mâchoire droite, SUIVANT LE CONTOUR DU VISAGE. Avant, une largeur constante de 0,24 H : correcte à t = 0,8, mais à t = 0,95
 * le visage ne mesure plus que ±0,08 H et tout l'écart devenait une dalle de fond plate sans boucle (le « bavoir » des graines à lobes bas, vu sur le rendu et non sur les mesures). Fermée par le bas, elle sert aussi de `jawBacking`.
 */
export function openingRing(S: Pick<PuffSpec, 'jawT' | 'hairlineT'>): P2[] {
  const tT = Math.min(TEMPLE_T, S.jawT); const th = tT >= TEMPLE_T ? TEMPLE : openHalf(tT);   // famille à bas de masse AU-DESSUS de la tempe (touffes jumelles) : le visage est encore en dôme, l'ouverture le suit
  const steps = 8; const side = (sg: 1 | -1, down: boolean): P2[] => Array.from({ length: steps + 1 }, (_, i) => { const t = lerp(S.jawT, tT, down ? 1 - i / steps : i / steps); return [sg * openHalf(t), t] as P2; });
  const inner: P2[] = [...side(-1, false)];
  for (let i = -20; i <= 20; i++) { const s = (i / 20) * th; inner.push([s, S.hairlineT + (tT - S.hairlineT) * Math.abs(s / th) ** 2.2]); }
  return [...inner, ...side(1, true)];
}
/**
 * `jawBacking` de la représentation : l'ouverture elle-même, à peine élargie (liseré de 0,015 H), jamais décalée vers le bas. Avant : ouverture gonflée de 18 % avec un bord inférieur plat à jawT + 0,02 ; comme l'ouverture était plus large que
 * le visage, le fond dépassait sous le contour de la masse aux deux coins du bas (biais diagonal = la « cale » de la graine 7, retrouvée sur les graines 103-106 au rendu, que géométrie / anatomie / style ne voyaient pas : ce polygone n'est pas dans le profil).
 * Maintenant que l'ouverture suit le contour du visage (92 %), le fond est contenu dans le trou de la masse par construction ; le plafond côté par côté (bord extérieur − 0,03) reste une garde pour un visage plus étroit que celui du moteur par défaut.
 */
export const jawBackingOf = (S: PuffSpec): (readonly [number, number])[] => {
  const ring = horseshoe(S);
  return openingRing(S).map((p) => {
    const sg = p[0] < 0 ? -1 : 1; const xs = crossings(ring, p[1]); const w = xs.length ? (sg < 0 ? -(xs[0] as number) : (xs[xs.length - 1] as number)) : null; const s = Math.abs(p[0]) + 0.015;
    return toUV(sg * (w === null || w <= 0 ? s : Math.min(s, Math.max(Math.abs(p[0]), w - 0.03))), p[1]);
  });
};

/**
 * Boucles : spirales d'Archimède (rayon décroissant) à largeur décroissante ; rejet si une spirale sort de la masse ou chevauche une voisine.
 * Gris modulé (volume) : lumière du HAUT (+22 au sommet, −22 en bas) et, près du bord, crête de feston plus claire / creux entre deux festons plus sombre — sans cela toutes les boucles ont le même contraste (effet « décalque »).
 */
export function curlRibbons(S: PuffSpec, ring: readonly P2[]): Ribbon[] {
  const g = prng(S.seed * 17 + 3); const placed: { c: P2; r: number }[] = []; const out: Ribbon[] = [];
  const xs = ring.map((p) => p[0]); const ys = ring.map((p) => p[1]); const x0 = Math.min(...xs); const x1 = Math.max(...xs); const y0 = Math.min(...ys); const y1 = Math.max(...ys);
  const { ph } = scallopOf(S); const a0 = a0Of(S);
  const shadeAt = (c: P2): number => {
    const top = 22 * (1 - 2 * clamp((c[1] - y0) / (y1 - y0), 0, 1));
    const a = Math.atan2((S.cy - c[1]) / S.ry, (c[0] - S.lean) / S.rx); const f = clamp((a - a0) / (Math.PI - 2 * a0), 0, 1);
    const kk = f * S.scallops + ph; const arch = Math.sin(Math.PI * (kk - Math.floor(kk))) ** 0.6; const rim = clamp(1 - edgeDist(ring, c) / 0.16, 0, 1);
    return top + (arch - 0.55) * 46 * rim;
  };
  for (let tries = 0; tries < S.curls * 40 && out.length < S.curls; tries++) {
    const c: P2 = [lerp(x0, x1, g()), lerp(y0, y1, g())]; const r = lerp(S.curlR[0], S.curlR[1], g() ** 1.5);
    if (!inside(ring, c) || edgeDist(ring, c) < r * 0.9) continue;
    if (placed.some((q) => Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < (q.r + r) * 0.85)) continue;
    const turns = lerp(S.turns[0], S.turns[1], g()); const dir = g() < 0.5 ? 1 : -1; const a = g() * Math.PI * 2;
    out.push(spiral(out.length, toUV, c, r, turns, dir, a, shadeAt(c))); placed.push({ c, r });
  }
  return out;
}

/** Boucles ÉCHAPPÉES : petites spirales posées à cheval sur le bord extérieur (centre légèrement dehors) — le contour d'un afro dessiné n'est jamais une courbe lisse (mass.outline des références 1,9-2,6). */
export function escapedCurls(S: PuffSpec, ring: readonly P2[], firstId: number): Ribbon[] {
  const g = prng(S.seed * 53 + 11); const N = 28 * S.scallops; const out: Ribbon[] = []; const placed: P2[] = [];
  for (let i = 0; i < S.flyaways; i++) {
    const f = g() < 0.5 ? lerp(0.07, 0.34, g()) : lerp(0.66, 0.93, g());   // flancs seulement : sur le haut du crâne, une échappée fait un sommet (mass.peaks)
    const p = ring[Math.round(f * N)] as P2; const r = lerp(0.015, 0.026, g()); const d = Math.hypot(p[0] - S.lean, p[1] - S.cy) || 1;
    const c: P2 = [p[0] + ((p[0] - S.lean) / d) * r * 0.55, p[1] + ((p[1] - S.cy) / d) * r * 0.55];
    if (placed.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < r * 2.2)) continue;
    out.push(spiral(firstId + out.length, toUV, c, r, lerp(1.0, 1.6, g()), g() < 0.5 ? 1 : -1, g() * Math.PI * 2, 14)); placed.push(c);
  }
  return out;
}

/** Boucles PENDANTES : hélices amorties qui sortent du bas des lobes de mâchoire (retombée sous le menton des références h08 et h14 : mass.below 0,24-0,26 H). */
export function dropRibbons(S: PuffSpec, ring: readonly P2[], firstId: number): Ribbon[] {
  const g = prng(S.seed * 71 + 19); const out: Ribbon[] = []; const th = crossings(ring, S.jawT - 0.04);
  if (th.length !== 4) return out;
  for (const side of [0, 1] as const) {
    const [a, b] = side === 0 ? [th[0] as number, th[1] as number] : [th[2] as number, th[3] as number];
    for (let j = 0; j < S.drops[side]; j++) {
      const s0 = lerp(a, b, 0.3 + 0.4 * g()); const len = S.dropLen * (0.8 + 0.4 * g()); const amp = 0.02 + 0.012 * g(); const turns = 2.4 + 1.4 * g();
      out.push(ringlet(firstId + out.length, toUV, s0, S.jawT, len, amp, turns, g() * Math.PI * 2, -4));
    }
  }
  return out;
}

export function puffProfile(S: PuffSpec): RibbonProfile {
  const ring = horseshoe(S); const uv = (r: readonly P2[]): (readonly [number, number])[] => r.map((p) => toUV(p[0], p[1]));
  const solids: SolidMass[] = [{ role: 'hair', ring: uv(ring) }];
  // Bandes de ton EMBOÎTÉES (lumière du haut : le cœur sombre est plus petit et plus bas que la masse) : bord extérieur réduit et décalé vers le bas, ouverture du visage inchangée.
  const tones: ToneMass[] = [{ level: 1, gray: 224, rings: [uv(ring)] }, { level: 2, gray: 190, rings: [uv(horseshoe(S, 0.93, 0.02))] }, { level: 3, gray: 154, rings: [uv(horseshoe(S, 0.82, 0.045))] }, { level: 4, gray: 122, rings: [uv(horseshoe(S, 0.68, 0.07))] }];
  const A = afro as unknown as RibbonProfile; const curls = curlRibbons(S, ring); const esc = escapedCurls(S, ring, curls.length); const drops = dropRibbons(S, ring, curls.length + esc.length);
  return { frame: A.frame, landmarks: A.landmarks, protect: A.protect, limits: A.limits, styleLimits: A.styleLimits, countLimits: A.countLimits, isoLimits: A.isoLimits, ribbons: [...curls, ...esc, ...drops], solids, tones } as RibbonProfile;
}
