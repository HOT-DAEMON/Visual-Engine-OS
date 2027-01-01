import { mulberry32 } from '../core/prng';
import { inkMixOf, type InkMix } from '../geometry/eye';
import { microLod } from '../geometry/eye';
import { WEAR_RANGES, WEAR_RANGES_RICH } from './eye-wear-ranges';
import type { EyeLatents } from './eye-feature-variation';
import type { EyeInput } from './random-eye-helpers';
import { pupilVariationPatch } from './eye-pupil-variation';
import { PHOTO5_IRIS_FAMILIES } from './eye-iris-families-photo5';
import { irisFamilySwap } from './eye-iris-swap49';

/**
 * Passe 46 — mode `eyeFeatureVariation: 'rich'` = les yeux de `'auto'` (passe 45) avec (1) des PLAGES ÉLARGIES pour les feuilles pilotées par `wear` / `moist` et (2) des leviers que la passe 45 ne faisait pas bouger.
 * Aucun nouveau moteur : on repart du patch de la passe 45 (latents, jitters, élagage) et on le RECALE (`REMAP` : ancienne plage → plage élargie) puis on ajoute des tirages issus d'un SECOND flux dérivé (`seed ^ SALT`), de sorte que les valeurs de `'auto'` ne bougent pas.
 * Plages élargies : mesure de marge (`scripts/eye-headroom46.ts`, `artefacts/eyes-pass46/headroom.json`) = AUCUNE règle de `verifyEye` ne limite ces feuilles jusqu'au maximum du schéma, sauf le grain de sclère (`sclera-stays-white`, 0,42). Les bornes hautes sont donc un choix de
 * plausibilité (INTERPRÉTÉ, pas mesuré sur référence : aucune référence ne montre de vaisseaux ni de ridules), borné par la cohérence entre feuilles (`feature-wear-coherent`, normalisée par `WEAR_RANGES_RICH`) et par l'élagage de `verifyEye`.
 * Leviers ajoutés — sonde de consommation en pixels (`scripts/eye-consume46.ts`, 2 visages × 3 finis) : réponse pupillaire 3–11 % des pixels, `appearance.reflection.{intensity,size}` 4–18 %, `shading.castShadow` 8–29 % (0 en `flat`), `shading.highlightBand` 10–12 %, liner 8–11 %, cils du bas 0,1–1,9 %.
 * NON variés, car sans effet mesuré : `iris.material.{roughness,clearcoat}` (0 % sur 3 finis), `appearance.{contrast,saturation,brightness,emission,glow}` (non lus par l'œil), `pupil.lobes` / `multiple` (pupilles non humaines : le pool n'en produit pas).
 * Couplages (tout est lié à `wear` / `moist` pour que la richesse reste cohérente) : œil humide → reflets plus forts et plus grands, bande de lumière ; œil fatigué → ombre de paupière plus creusée, limbe moins marqué (arc sénile), pupille plus petite (myosis de l'âge) ;
 * pupille : réponse lumineuse circulaire / à fente qui SUIT la lumière de la scène (`follow`), même tirage pour les deux yeux (réflexe consensuel). Ordre des tirages FIXE (ajout en fin seulement).
 */
export const RICH_SALT = 0x5ea71c46;
export { WEAR_RANGES_RICH };
type R = readonly [number, number]; type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const r2 = (n: number): number => Math.round(n * 100) / 100;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * clamp(t, 0, 1);

/** [feuille de `microdetail` (ou chemin complet), plage de la passe 45, plage élargie]. Une valeur nulle = feuille absente ou retirée : jamais recalée. */
const REMAP: readonly (readonly [string, R, R])[] = [
  ['microdetail.vessels.density', WEAR_RANGES.vesselDensity, WEAR_RANGES_RICH.vesselDensity], ['microdetail.vessels.visibility', [0.3, 0.7], [0.25, 0.95]],
  ['microdetail.chroma.warm', [0.15, 0.5], [0.1, 0.8]], ['microdetail.chroma.cool', [0.15, 0.4], [0.1, 0.7]], ['microdetail.occlusion', [0.3, 0.6], [0.2, 0.9]],
  ['microdetail.tearFilm.wetness', [0.3, 0.8], [0.25, 1]], ['microdetail.tearFilm.meniscus', [0.3, 0.7], [0.2, 0.95]], ['microdetail.tearFilm.ridge', [0.15, 0.4], [0.15, 0.7]],
  ['microdetail.edge.irregularity', [0.15, 0.55], [0.1, 0.9]], ['microdetail.edge.grain', [0.3, 0.7], [0.2, 0.95]],
  ['microdetail.lidContact.depth', [0.3, 0.7], [0.2, 0.95]], ['microdetail.lidContact.lower', [0.15, 0.5], [0.1, 0.85]], ['microdetail.lidContact.softness', [0.3, 0.7], [0.2, 0.95]],
  ['microdetail.skinRelief.pores', [0.25, 0.6], [0.2, 0.95]], ['microdetail.skinRelief.lines', WEAR_RANGES.skinLines, WEAR_RANGES_RICH.skinLines], ['microdetail.skinRelief.bump', [0.3, 0.6], [0.2, 0.9]],
  ['microdetail.scleraTexture.grain', [0.2, 0.36], [0.2, 0.4]], ['microdetail.scleraTexture.mottling', WEAR_RANGES.mottling, WEAR_RANGES_RICH.mottling],
  ['microdetail.surface.gloss', [0.4, 0.9], [0.25, 1]], ['microdetail.surface.wear', [0, 0.4], [0, 0.5]],
  ['microdetail.canthusLines.outer', WEAR_RANGES.canthusOuter, WEAR_RANGES_RICH.canthusOuter], ['microdetail.canthusLines.inner', [0.2, 0.6], [0.15, 0.9]], ['microdetail.canthusLines.spread', [0.3, 0.7], [0.25, 0.9]],
  ['lids.waterline', [0.28, 0.6], [0.2, 0.85]], ['canthi.inner.relief', [0.15, 0.6], [0.1, 0.9]],
];
const getP = (o: Obj, p: string): unknown => p.split('.').reduce<unknown>((a, k) => (a && typeof a === 'object' ? (a as Obj)[k] : undefined), o);
const setP = (o: Obj, p: string, v: unknown): Obj => { const [k, ...rest] = p.split('.'); return { ...o, [k!]: rest.length ? setP(obj(o[k!]), rest.join('.'), v) : v }; };

/** Bornes de plausibilité de l'humidité × usure de surface : maximum EXACT du générateur riche (wetness 0,25 → 1 × surface.wear ≤ 0,5 × (1 − moist)), partagé avec `eye-variation45.ts`. */
export const moistWetDryBoundRich = (): number => { let m = 0; for (let i = 0; i <= 200; i++) { const x = i / 200; m = Math.max(m, lerp(0.25, 1, x) * 0.5 * (1 - x)); } return r2(m + 0.005); };

/** Patch de la passe 46 : `base` = patch de la passe 45 (déjà posé sur `eye`), `lat` = latents. Retourne le patch complet (base recalé + leviers ajoutés). */
/**
 * Passe 49 — point d'entrée : une part des yeux reçoit un iris COMPLET d'une famille de référence à la place du sien (`irisFamilySwap`, aucune fusion) ; toute la variation (usure, pupille, cils, reflets, atomes d'iris de la famille)
 * est alors tirée sur l'œil échangé. Les autres yeux : chemin historique.
 */
export function richFeaturePatch(seed: number, finish: 'shaded' | 'flat' | 'cel', eye: Pick<EyeInput, 'kind'> & Obj, eyePx: number, lat: EyeLatents, base: Obj, familySwap: boolean | 'historic' = true): Obj {
  // `familySwap: false` : l'appelant a nommé sa famille d'iris (ou `eyeIris: null`) — rien ne la remplace. `'historic'` (`diversity: null`) : sans le flux de la photo 5.
  const swap = familySwap ? irisFamilySwap(seed, finish, eye) : null, added = swap && (PHOTO5_IRIS_FAMILIES as readonly string[]).includes(swap.family);
  const patch = richIris(seed, finish, eye, eyePx, lat, base, familySwap === 'historic' && added ? null : swap);
  if (!inkMixOf((eye as { shape?: { style: string; ink?: InkMix | null } }).shape ?? { style: 'almond' })) return patch;
  // Enveloppe encrée : la référence dessine déjà ses traits du bas — aucun pli inférieur procédural par-dessus (le volume de peau, lui, reste).
  const lids = { ...(eye as { lids?: Obj }).lids, ...(patch.lids as Obj | undefined) } as { lower?: Obj | null };
  return lids.lower ? { ...patch, lids: { ...lids, lower: { ...lids.lower, crease: null } } } : patch;
}

function richIris(seed: number, finish: 'shaded' | 'flat' | 'cel', eye: Pick<EyeInput, 'kind'> & Obj, eyePx: number, lat: EyeLatents, base: Obj, sw: ReturnType<typeof irisFamilySwap>): Obj {
  if (!sw) return richCore(seed, finish, eye, eyePx, lat, base);
  const e1 = sw.eye as unknown as Obj; const e1p = obj(e1.pupil); const bp = obj(base.pupil);
  const base1: Obj = Object.keys(bp).length ? { ...base, pupil: { ...bp, shape: e1p.shape, size: e1p.size, deform: { ...obj(bp.deform), ...obj(e1p.deform) }, ...(['visible', 'fill', 'lobes', 'orientationDeg'] as const).reduce<Obj>((a, k) => (e1p[k] !== undefined ? { ...a, [k]: e1p[k] } : a), {}), ...(e1p.depth ? { depth: { ...obj(bp.depth), ...obj(e1p.depth) } } : {}) } } : base;   // passe 50 : le style de pupille de la famille (visible, remplissage, lobes, profondeur) l'emporte sur celui de l'œil d'origine   // le décentrage / l'irrégularité tirés sur la pupille d'origine restent, forme et taille sont celles de la famille
  const out = richCore(seed, finish, e1 as Pick<EyeInput, 'kind'> & Obj, eyePx, lat, base1);
  return { ...out, archetype: null, finish: 'shaded', iris: out.iris ?? e1.iris, pupil: { ...e1p, ...obj(out.pupil) }, highlights: out.highlights ?? e1.highlights };
}

function richCore(seed: number, finish: 'shaded' | 'flat' | 'cel', eye: Pick<EyeInput, 'kind'> & Obj, eyePx: number, lat: EyeLatents, base: Obj): Obj {
  if (eye.kind !== 'eye') return base;
  const rnd = mulberry32((seed ^ RICH_SALT) >>> 0); const u = Array.from({ length: 40 }, () => rnd());
  const I = { ap: 0, repS: 1, repI: 2, band: 3, bandV: 4, resp: 5, light: 6, follow: 7, followOn: 8, ll: 9, lt: 10, ld: 11, lo: 12, lv: 13, lc: 14, lsw: 15, liner: 16, lth: 17, lwl: 18, lwa: 19, llift: 20, lcur: 21, lsh: 22, lreach: 23, lgloss: 24, lstart: 25, lpeak: 26, a0: 27 } as const;
  const shaded = finish === 'shaded'; const lod = microLod(eyePx); let patch: Obj = { ...base };
  // 1. plages élargies : on recale chaque feuille posée par la passe 45 (sa valeur relative dans l'ancienne plage = sa valeur relative dans la nouvelle)
  for (const [path, o, n] of REMAP) {
    const v = getP(patch, path); if (typeof v !== 'number' || v <= 0) continue;
    let nv = clamp(n[0] + ((v - o[0]) / (o[1] - o[0])) * (n[1] - n[0]), 0, 1); if (path === 'microdetail.canthusLines.outer' && !shaded) nv = Math.min(nv, 0.5);   // trait d'encre (flat / cel) : au plus 0,5
    patch = setP(patch, path, r2(nv));
  }
  const { wear, moist } = lat;
  // 2. Pupille ↔ lumière : réponse circulaire / à fente qui suit la lumière de la scène ; âge → pupille plus petite (myosis) ; même tirage pour les deux yeux
  const pupil = { ...obj(eye.pupil), ...obj(patch.pupil) }; const shape = String(pupil.shape ?? 'round'); const model = shape === 'round' ? 'circular' : shape === 'slit_vertical' ? 'vertical_slit' : shape === 'slit_horizontal' ? 'horizontal_slit' : null;
  const resp = obj(pupil.response);
  if (model && pupil.visible !== false && (resp.model ?? 'fixed') === 'fixed' && u[I.resp]! < 0.7) {
    patch.pupil = { ...pupil, response: { model, light: r2(clamp(0.5 + 0.12 * (wear - 0.5) + (u[I.light]! - 0.5) * 0.12, 0.36, 0.64)), follow: u[I.followOn]! < 0.75 ? r2(lerp(0.5, 1, u[I.follow]!)) : 0 } };
  }
  // 3. Apparence : reflets ↔ humidité, ombre de paupière ↔ fatigue (inerte en `flat` : non posée), bande de lumière sur l'iris ↔ humidité
  if (eye.appearance == null) {
    const ap: Obj = { reflection: { intensity: r2(lerp(0.42, 0.85, moist) + (u[I.repI]! - 0.5) * 0.08), size: r2(lerp(0.35, 0.72, moist) + (u[I.repS]! - 0.5) * 0.08) }, shading: { castShadow: finish === 'flat' ? 0 : r2(lerp(0, 0.75, wear)), highlightBand: moist > 0.5 && u[I.band]! < 0.7 ? r2(lerp(0.15, 0.6, u[I.bandV]!)) : 0 } };
    patch.appearance = ap;
  }
  // 4. Cils du bas : dispersion, épaisseur, longueur, éventail (plus irréguliers avec l'usure) ; toujours plus courts et plus fins que ceux du haut
  const lashes = { ...obj(eye.lashes), ...obj(patch.lashes) }; const up = obj(lashes.upper); const lo = { ...obj(lashes.lower) }; const cnt = Number(lo.count ?? 0);
  if (cnt >= 2) {
    const upL = Number(up.length ?? 0.3); const upT = Number(up.thickness ?? 0.8);
    lashes.lower = { ...lo, count: cnt >= 3 && cnt <= 12 ? clamp(cnt + (u[I.ld]! < 0.33 ? -1 : u[I.ld]! > 0.66 ? 1 : 0), 2, 14) : cnt,
      length: r2(Math.min(Number(lo.length ?? 0.07) * lerp(0.85, 1.35, u[I.ll]!), upL * 0.85)), thickness: r2(Math.min(Number(lo.thickness ?? 0.3) * lerp(0.8, 1.4, u[I.lt]!), Math.max(0.1, upT * 0.9))),
      positionDispersion: r2(lerp(0.2, 0.7, clamp(0.6 * wear + 0.4 * u[I.lo]!, 0, 1))), orientationVariation: r2(lerp(3, 10, u[I.lv]!)), lengthVariation: r2(lerp(0.15, 0.45, u[I.lc]!)), sweep: r2(clamp(Number(lo.sweep ?? 25) + (u[I.lsw]! - 0.5) * 16, 0, 60)) };
    patch.lashes = lashes;
  }
  // 5. Liner (maquillage, 18 % des yeux, indépendant des latents) : trait fin ou épais, aile courte ou longue
  if (u[I.liner]! < 0.18 && obj(eye.lids).liner == null) {
    patch.lids = { ...obj(eye.lids), ...obj(patch.lids), liner: { color: null, tipColor: null, thickness: r2(lerp(0.5, 1.4, u[I.lth]!)), start: r2(lerp(0.1, 0.2, u[I.lstart]!)), peak: r2(lerp(0.75, 0.9, u[I.lpeak]!)),
      wing: { length: r2(lerp(0.1, 0.5, u[I.lwl]!)), liftDeg: r2(lerp(10, 35, u[I.llift]!)), curve: r2(lerp(0.2, 0.5, u[I.lcur]!)), sharpness: r2(lerp(0.7, 0.95, u[I.lsh]!)), thickness: r2(lerp(0.7, 1.1, u[I.lwa]!)) }, lowerReach: u[I.lreach]! < 0.3 ? r2(lerp(0.1, 0.3, u[I.lreach]! / 0.3)) : 0, gloss: r2(lerp(0.1, 0.4, u[I.lgloss]!)), opacity: 1 } };
  }
  // 6. Atomes d'iris des recettes : chaque feuille PRÉSENTE (non nulle) est déplacée autour de la valeur de la recette ; l'âge adoucit le limbe (arc sénile) et irrégularise la collerette
  const iris = obj(eye.iris); const det = obj(iris.detail);
  if (Object.keys(det).length) {
    const j = (i: number, amp: number): number => (u[(I.a0 + i) % 40]! - 0.5) * 2 * amp; const set = (d: Obj, p: string, f: (v: number) => number, lo2: number, hi: number, int = false): Obj => { const v = getP(d, p); if (typeof v !== 'number') return d; const nv = clamp(f(v), lo2, hi); return setP(d, p, int ? Math.round(nv) : r2(nv)); };
    let d: Obj = det;
    d = set(d, 'density', (v) => v + j(0, 0.1), 0.2, 1); d = set(d, 'contrast', (v) => v + j(1, 0.1), 0.2, 1); d = set(d, 'collarette.radius', (v) => v + j(2, 0.06), 0.3, 0.85); d = set(d, 'collarette.irregularity', (v) => v + j(3, 0.12) + 0.2 * (wear - 0.5), 0.1, 1);
    d = set(d, 'collarette.opacity', (v) => v + j(4, 0.1), 0.2, 1); d = set(d, 'innerZone.strength', (v) => v + j(5, 0.1), 0.1, 1); d = set(d, 'crypts', (v) => v + j(6, 3), 0, 24, true);
    d = set(d, 'accent.reach', (v) => v + j(7, 0.1), 0.1, 1); d = set(d, 'accent.spikes', (v) => v + j(8, 4), 6, 48, true); d = set(d, 'accent.opacity', (v) => v + j(9, 0.1), 0.2, 1);
    d = set(d, 'limbal.width', (v) => v + j(10, 0.03), 0.05, 0.5); d = set(d, 'limbal.strength', (v) => v + j(11, 0.08) - 0.25 * wear * v, 0.2, 1); d = set(d, 'topShade', (v) => v + j(12, 0.1), 0.1, 1);
    d = set(d, 'bottomGlow.strength', (v) => v + j(13, 0.1), 0.1, 1); d = set(d, 'pupilHalo', (v) => v + j(14, 0.08), 0.05, 1); d = set(d, 'sparkles', (v) => v + j(15, 2), 0, 16, true); d = set(d, 'facets.count', (v) => v + j(16, 3), 6, 36, true);
    // passe 49 : l'iris de la réf. 10 (ice-star : constellation ; fire-halo : braises) varie DANS sa famille — nombre d'étoiles sur le pourtour, taille, allongement radial, brillance, pétales sombres, grains, bras ; braises : nombre, taille, dispersion, traînée
    d = set(d, 'constellation.count', (v) => v + Math.round(j(17, 2.4)), 5, 12, true); d = set(d, 'constellation.ringRho', (v) => v + j(18, 0.05), 0.6, 0.88); d = set(d, 'constellation.size', (v) => v + j(19, 0.03), 0.09, 0.2); d = set(d, 'constellation.radial', (v) => v + j(20, 0.3), 1, 2.2);
    d = set(d, 'constellation.glow', (v) => v + j(21, 0.2), 0.2, 1); d = set(d, 'constellation.spokes', (v) => v + j(22, 0.25), 0.1, 1); d = set(d, 'constellation.petals', (v) => v + j(23, 0.2), 0.3, 1); d = set(d, 'constellation.specks', (v) => v + Math.round(j(24, 10)), 8, 48, true); d = set(d, 'constellation.jitter', (v) => v + j(25, 5), 2, 20);
    d = set(d, 'embers.count', (v) => v + Math.round(j(26, 12)), 16, 80, true); d = set(d, 'embers.size', (v) => v + j(27, 0.008), 0.01, 0.04); d = set(d, 'embers.spread', (v) => v + j(28, 0.12), 0.1, 0.5); d = set(d, 'embers.streak', (v) => v + j(29, 0.2), 0.2, 0.9); d = set(d, 'arcs.count', (v) => v + Math.round(j(30, 2.4)), 5, 14, true);
    patch.iris = { ...iris, detail: d };
  }
  void lod;
  // 7. passe 47 : silhouette et profondeur de la pupille, reflets, inclinaison de la caroncule (flux dérivé propre, ajouté en fin)
  // 8. passe 50 : la greffe de la fleur (passe 48, 12 % des yeux) est SUPPRIMÉE : la fleur vit dans ses trois familles (forget-me-not, sakura, camellia ; une référence = un iris)
  return pupilVariationPatch(seed, finish, eye, patch, wear);
}
