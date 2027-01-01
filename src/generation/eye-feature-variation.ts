import { mix } from '../core/color';
import { mulberry32 } from '../core/prng';
import { microLod } from '../geometry/eye';
import { agingOf } from './persona';
import { WEAR_JITTER, WEAR_RANGES } from './eye-wear-ranges';
import { richFeaturePatch } from './eye-feature-variation-rich';
import type { EyeInput } from './random-eye-helpers';

/**
 * Variation COUPLÉE des paramètres que les yeux exposent et que la génération ne faisait jamais bouger (passe 45, `docs/EYES-PASS-45.md`) : microdétails de la sclère et des tissus (07), pupille (05),
 * cils (06), paupière (01), caroncule (02). Mesure (`scripts/eye-variety45.ts`, galerie `extended4`) : 188 feuilles sur 428 constantes à l'échelle 3 (184 à 1,6) ; avec la variation, 186 sur 466 : +40 feuilles variées (le reste : atomes d'iris propres aux recettes, `appearance`, sourcil, cils du bas, `pupil.response` / `lobes` / `multiple`).
 * Variation = deux LATENTS, pas des tirages indépendants (sinon la richesse serait du bruit incohérent : un œil jeune à vaisseaux saillants, un œil sec et très humide) :
 *   `wear`  (0 → 1, fatigue / âge) : densité et visibilité des vaisseaux, chaleur de la sclère, irrégularité du bord libre, ridules des canthi et de la peau, marbrures, petites marques ;
 *   `moist` (0 → 1, humidité)      : film lacrymal, ménisque, brillance de la cornée, épaisseur de la ligne humide.
 * Le reste (pupille, cils, relief de la caroncule) est tiré à part, dans des plages humaines (décentrage pupillaire nasal 0,02–0,07 du rayon d'iris).
 * `persona.age` pilote `wear` quand il est connu (60 % âge, 40 % tirage) ; sinon `wear` = tirage biaisé vers « frais » (u^1,6).
 * Flux DÉRIVÉ (`seed ^ SALT`), ordre FIXE (ajout en fin seulement), MÊME tirage pour les deux yeux (une paire est symétrique ; seul le côté du décentrage nasal est miroir). Tout est opt-in :
 * `eyeFeatureVariation` absent ou `null` → yeux inchangés octet pour octet. Fini : seuls les microdétails que le rendu dessine dans ce fini sont posés (probe passe 45 : en `cel` et `flat`, seules les ridules des canthi).
 * LOD : les feuilles que `microLod(eyePx)` retirerait ne sont pas posées (paramètres orphelins) ; `pruneLidDetail` remet à zéro ce que `verifyEye` déclare encore invisible.
 */
export type FeatureVariationMode = 'auto' | 'rich' | null;   // 'rich' (passe 46) = 'auto' + plages élargies + leviers ajoutés (`eye-feature-variation-rich.ts`)
export const FEATURE_VARIATION_SALT = 0x5ea71c45;
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const r2 = (n: number): number => Math.round(n * 100) / 100;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Plages (bas, haut) des feuilles pilotées par `wear` : partagées avec la vérification (`eye-variation45.ts`), qui lit la cohérence inverse. */
export { WEAR_RANGES };
export interface EyeLatents { readonly wear: number; readonly moist: number }

/** Latents d'une paire : même graine, même âge → mêmes valeurs. Exportée pour les preuves (tests, artefacts). */
export function eyeLatents(seed: number, age?: number): EyeLatents {
  const rnd = mulberry32((seed ^ FEATURE_VARIATION_SALT) >>> 0); const uw = rnd() ** 1.6; const moist = rnd();
  return { wear: age === undefined ? uw : clamp01(0.6 * agingOf(age) + 0.4 * uw), moist };
}

export function featureVariationPatch(seed: number, finish: 'shaded' | 'flat' | 'cel', eye: Pick<EyeInput, 'kind'> & Obj, eyePx: number, age?: number, latentsOverride?: Partial<EyeLatents>, mode: FeatureVariationMode = 'auto', familySwap: boolean | 'historic' = true): Obj {
  const rnd = mulberry32((seed ^ FEATURE_VARIATION_SALT) >>> 0); rnd(); rnd();   // 2 premiers tirages = latents (voir eyeLatents)
  const lat = { ...eyeLatents(seed, age), ...latentsOverride }; const { wear, moist } = lat;
  const j = Array.from({ length: 16 }, () => rnd() - 0.5);   // jitters des feuilles pilotées par les latents, ordre FIXE
  const u = Array.from({ length: 24 }, () => rnd());         // tirages indépendants (un indice par feuille : aucune corrélation fortuite), ordre FIXE
  const I = { thick: 0, branch: 1, chroma: 2, imp: 3, edgeGrain: 4, contact: 5, bump: 6, count: 7, spread: 8, sign: 9, nasal: 10, inferior: 11, skew: 12, tilt: 13, soft: 14, softAmt: 15, irr: 16, irrAmt: 17, lashThick: 18, lashCurl: 19, peak: 20, archW: 21, archS: 22, relief: 23 } as const;
  if (eye.kind !== 'eye') return {};
  const shaded = finish === 'shaded'; const lod = microLod(eyePx); const jit = (i: number, amp: number): number => j[i]! * 2 * amp;
  const lerpR = (r: readonly [number, number], t: number, i: number): number => r2(clamp01(lerp(r[0], r[1], clamp01(t)) + jit(i, WEAR_JITTER * (r[1] - r[0]))));
  const patch: Obj = {};

  // --- 07 Microdétails (si l'identité n'en porte pas déjà) ---
  if (eye.microdetail == null) {
    const vd = lerpR(WEAR_RANGES.vesselDensity, wear, 0);
    const md: Obj = { vessels: null, chroma: null, tearFilm: null, occlusion: 0.4, imperfections: 0, edge: null, canthusLines: null, lidContact: null, surface: null, skinRelief: null, scleraTexture: null, lod: { eyePixels: null } };
    if (shaded) {
      if (lod.vessels >= 0.3 && vd >= 0.12) md.vessels = { density: vd, thickness: r2(lerp(0.25, 0.5, u[I.thick]!)), tint: mix('#c4574e', '#9c3a3d', wear), visibility: r2(lerp(0.3, 0.7, wear) + jit(1, 0.06)), branching: r2(lerp(0.35, 0.8, u[I.branch]!)) };
      md.chroma = { warm: r2(lerp(0.15, 0.5, wear) + jit(2, 0.06)), cool: r2(lerp(0.15, 0.4, u[I.chroma]!)) };
      md.tearFilm = { wetness: r2(lerp(0.3, 0.8, moist)), meniscus: r2(lerp(0.3, 0.7, moist) + jit(3, 0.05)), ridge: moist > 0.55 && lod.fine >= 0.3 ? r2(lerp(0.15, 0.4, (moist - 0.55) / 0.45)) : 0 };
      md.occlusion = r2(lerp(0.3, 0.6, wear) + jit(4, 0.05));
      md.imperfections = lod.fine >= 0.3 ? (wear > 0.55 ? 1 + Math.floor(u[I.imp]! * 3) : u[I.imp]! < 0.2 ? 1 : 0) : 0;
      if (lod.fine >= 0.3) {
        md.edge = { irregularity: r2(lerp(0.15, 0.55, wear) + jit(5, 0.05)), grain: r2(lerp(0.3, 0.7, u[I.edgeGrain]!)) };
        md.lidContact = { depth: r2(lerp(0.3, 0.7, u[I.contact]!)), lower: r2(lerp(0.15, 0.5, wear) + jit(6, 0.05)), softness: r2(lerp(0.3, 0.7, moist)) };
        md.skinRelief = { pores: r2(lerp(0.25, 0.6, wear) + jit(7, 0.06)), lines: lerpR(WEAR_RANGES.skinLines, wear, 8), bump: r2(lerp(0.3, 0.6, u[I.bump]!)) };
        md.scleraTexture = { grain: r2(lerp(0.2, 0.36, wear) + jit(9, 0.03))   /* `sclera-stays-white` (0,06) : grain 0,42–0,45 → 0,062–0,065 mesuré (graines 41 et 60) ; 0,36 garde de la marge */, mottling: lerpR(WEAR_RANGES.mottling, wear, 10) };
      }
      md.surface = { gloss: r2(lerp(0.4, 0.9, moist)), wear: r2(Math.max(0, lerp(0, 0.4, wear) * (1 - moist))) };
    }
    if (lod.fine >= 0.3) md.canthusLines = { outer: Math.min(lerpR(WEAR_RANGES.canthusOuter, wear, 11), shaded ? 1 : 0.5),   // trait d'encre (flat / cel) : au plus 0,5 (règle `canthus-flat-subtle` : 0,7)
      count: 2 + Math.floor(u[I.count]! * 3), spread: r2(lerp(0.3, 0.7, u[I.spread]!)), inner: r2(lerp(0.2, 0.6, wear) + jit(12, 0.05)) };
    patch.microdetail = md;
  }

  // --- 05 Pupille : décentrage nasal et irrégularité humains, fente légèrement inclinée ; bord adouci (fini ombré seulement) ---
  const pupil = obj(eye.pupil); const shape = String(pupil.shape ?? 'round'); const isRound = shape === 'round'; const isSlit = shape === 'slit_vertical' || shape === 'slit_horizontal';
  const dfm = obj(pupil.deform); const free = !Number(obj(pupil.edge).softness ?? 0) && JSON.stringify(pupil.center ?? {}) === '{}' && !dfm.skew && !dfm.irregularity && !pupil.orientationDeg;   // l'identité de galerie pose déjà un `squash` : conservé
  if ((isRound || isSlit) && pupil.visible !== false && free) {
    const side = obj(eye.shape).outerSide === 'left' ? 1 : obj(eye.shape).outerSide === 'right' ? -1 : 0;   // vers le nez : x local positif quand le canthus externe est à gauche
    const sgn = u[I.sign]! < 0.5 ? -1 : 1;
    patch.pupil = {
      ...pupil,
      ...(side !== 0 && isRound ? { center: { x: r2(side * lerp(0.02, 0.07, u[I.nasal]!)), y: r2(lerp(0.005, 0.025, u[I.inferior]!)) } } : {}),
      deform: isSlit ? { ...dfm, skew: r2(sgn * lerp(0.04, 0.16, u[I.skew]!)) } : { ...dfm, irregularity: u[I.irr]! < 0.35 ? r2(lerp(0.05, 0.18, u[I.irrAmt]!)) : 0 },
      ...(isSlit ? { orientationDeg: r2(sgn * lerp(2, 9, u[I.tilt]!)) } : {}),
      ...(shaded && eyePx >= 90 && u[I.soft]! < 0.4 ? { edge: { ...obj(pupil.edge), softness: r2(lerp(0.12, 0.35, u[I.softAmt]!)) } } : {}),
    };
  }

  // --- 06 Cils : dispersion d'épaisseur / de courbure du haut, arc de répartition du bas ---
  const lashes = obj(eye.lashes); const up = obj(lashes.upper); const lo = obj(lashes.lower);
  patch.lashes = {
    ...lashes,
    upper: Number(up.count ?? 14) > 0 ? { ...up, thicknessVariation: r2(lerp(0.1, 0.38, u[I.lashThick]!)), curlVariation: r2(lerp(0.1, 0.38, u[I.lashCurl]!)) } : up,
    lower: Number(lo.count ?? 0) >= 3 ? { ...lo, arch: { peak: r2(lerp(0.5, 0.82, u[I.peak]!)), width: r2(lerp(0.26, 0.5, u[I.archW]!)), strength: r2(lerp(0.3, 0.8, u[I.archS]!)) } } : lo,
  };

  // --- 01 Paupière / 02 Caroncule : ligne humide (épaisseur ↔ humidité), relief de la caroncule (fini ombré, caroncule présente) ---
  if (shaded) {
    patch.lids = { ...obj(eye.lids), waterline: r2(lerp(0.28, 0.6, clamp01(moist + jit(13, 0.1)))) };
    const canthi = obj(eye.canthi); const inner = obj(canthi.inner);
    if (Number(inner.caruncle ?? 0.5) > 0.2 && lod.fine >= 0.3) patch.canthi = { ...canthi, inner: { ...inner, relief: r2(lerp(0.15, 0.6, u[I.relief]!)) } };
  }
  return mode === 'rich' ? richFeaturePatch(seed, finish, eye, eyePx, lat, patch, familySwap) : patch;
}
