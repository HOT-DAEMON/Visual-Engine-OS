import { COMPRESSION_MIN, FOLD_COVER, LOWER_FOLDS_MAX, UPPER_FOLDS_MAX, cheekJoinOf, compressionFolds, cubicAt, effectiveLowerLid, innerVisibility, lidCompression, lidTension, lowerFoldCount, LOWER_FOLD_FIRST_W, orbitOf, squeezeOf, upperEdgeShift, upperFoldCount, upperFrame, type Frame, type OpeningGeometry, type Vec } from '../geometry/eye';
import type { EdgeIrregularity } from '../geometry/eye';
import { signedDepth } from '../geometry/eye/lash-clearance';
import { RESOLVE_MIN_PX } from '../render/eye/legibility';
import { orbitAlphas } from '../render/eye/orbit-render';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * COUCHE « COMPRESSION, ORBITE, CANTHUS INTERNE » (passe 30) de la vérification d'un œil. Mêmes fonctions que le rendu, sur le bord réellement dessiné.
 *   geometry : coordonnées finies ; plis du raccord paupière-joue HORS de l'ouverture et de plus en plus loin ; plis de compression au-dessus du pli principal ; centres des zones de l'orbite hors de l'ouverture ;
 *   anatomy  : arcade au-dessus, gouttière sous le canthus interne (côté nez), pommette côté externe (jamais côté nez) ; plis dans la bande du raccord ; compression dans une plage humaine ; pli épicanthique qui cache le canthus ;
 *   style    : un paramètre sans cible (pas de paupière inférieure, pas de pli, pas de caroncule), inerte dans le fini `flat` ou invisible à cette taille est ORPHELIN (avertissement, jamais une erreur).
 */
export const COMPRESSION_HUMAN_MAX = 0.95;   // au-delà : visage grimaçant, 3 plis + 2 plis de peau
export const ORBIT_HUMAN_MAX = 0.85;
export const ORBIT_MIN_ALPHA = 0.03;
export const INNER_VISIBILITY_MIN = 0.05;
const finite = (pts: readonly Vec[]): boolean => pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
type Frames = { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame };

export function checkCompression(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], frames: Frames | undefined, edges: EdgeIrregularity | null, ppu: number): Check[] {
  const spec = eye.lids.compression; if (!spec) return [];
  const c = lidCompression(eye); const out: Check[] = [];
  const geo = compressionFolds(g, c, { lower: eye.lids.lower, creaseHeight: eye.lids.crease.height, tensionLower: lidTension(eye).lower, frames, edgeShift: edges ? (t) => upperEdgeShift(g, edges, t) : undefined });
  const cubics = [...geo.upperFolds, ...(geo.upperMain ? [geo.upperMain] : [])];
  const pts = [...geo.lowerFolds.flat(), ...cubics.flatMap((k) => [k.p0, k.p1, k.p2, k.p3])];
  out.push(check('geometry', 'compression-finite', '==', Number(finite(pts) && Number.isFinite(c.upper) && Number.isFinite(c.lower)), 1, 'une coordonnée d’un pli de compression n’est pas finie'));
  if (geo.lowerFolds.length > 0) {
    out.push(check('geometry', 'compression-lower-outside-opening', '<=', geo.lowerFolds.flat().reduce((m, q) => Math.max(m, signedDepth(q, contour)), -Infinity) / Math.max(g.w, 1), 0.002, 'un pli du raccord paupière-joue entre dans l’ouverture (il se loge sous la paupière inférieure)'));
    const mean = (l: readonly Vec[]): number => l.reduce((s, q) => s - signedDepth(q, contour), 0) / l.length;
    out.push(check('geometry', 'compression-lower-folds-ordered', '==', Number(geo.lowerFolds.every((l, k) => k === 0 || mean(l) > mean(geo.lowerFolds[k - 1]!))), 1, 'les plis du raccord ne s’éloignent pas du bord libre dans l’ordre (plis croisés)'));
    const cj = eye.periocular?.cheekJoin ? cheekJoinOf(g, eye.periocular, effectiveLowerLid(eye, g, frames)?.bulgeHeight ?? 0, frames) : null;
    if (cj) {
      const far = Math.max(...geo.lowerFolds.flat().map((q) => -signedDepth(q, contour))); const bandOuter = Math.max(...cj.layers[cj.layers.length - 1]!.map((q) => -signedDepth(q, contour)));
      out.push(check('anatomy', 'compression-folds-in-cheek-band', '<=', far / Math.max(bandOuter, 1e-6), 1.15, 'les plis du raccord dépassent la bande de raccord à la joue : ils flottent sur la joue (réduire la compression ou élargir `periocular.transition`)', 'warn'));
    }
  }
  if (geo.upperFolds.length > 0 && geo.upperMain) {
    const fr = (t: number): Frame => (frames ? frames.upper(t) : upperFrame(g, t)); const N = upperFrame(g, 0.5).N; const e0 = fr(0.5).pos;
    const rise = (k: { p0: Vec; p1: Vec; p2: Vec; p3: Vec }): number => { const m = cubicAt(k.p0, k.p1, k.p2, k.p3, 0.5); return (m.x - e0.x) * N.x + (m.y - e0.y) * N.y; };
    out.push(check('geometry', 'compression-upper-above-crease', '==', Number(geo.upperFolds.every((k, i) => rise(k) > rise(i === 0 ? geo.upperMain! : geo.upperFolds[i - 1]!) - 1e-9)), 1, 'un pli de peau repoussée n’est pas au-dessus du pli palpébral (ordre inversé)'));
  }
  out.push(check('anatomy', 'compression-human-range', '<=', Math.max(c.upper, c.lower), COMPRESSION_HUMAN_MAX, 'compression hors de la plage humaine (grimace : peau en accordéon)', 'warn'));
  out.push(check('anatomy', 'compression-fold-counts', '<=', Math.max(lowerFoldCount(c.lower) / LOWER_FOLDS_MAX, upperFoldCount(c.upper) / UPPER_FOLDS_MAX), 1, 'trop de plis de compression'));
  if (spec.lower > 0 || (spec.follow > 0 && c.lower > COMPRESSION_MIN)) out.push(check('style', 'compression-lower-has-lid', '==', Number(!!eye.lids.lower), 1, 'la compression inférieure n’a pas de paupière inférieure à plisser (`lids.lower` absent : paramètre orphelin)', 'warn'));
  if (spec.upper > 0 || (spec.follow > 0 && c.upper > COMPRESSION_MIN)) out.push(check('style', 'compression-upper-has-crease', '==', Number(eye.lids.crease.height > 0.005), 1, 'la compression supérieure n’a pas de pli palpébral à doubler (`lids.crease.height` = 0 : paramètre orphelin)', 'warn'));
  if (spec.follow > 0 && spec.upper === 0 && spec.lower === 0) out.push(check('style', 'compression-follow-has-squeeze', '>=', squeezeOf(eye.shape), COMPRESSION_MIN, '`follow` n’agit pas : l’œil est ouvert (`shape.openness` ≥ 1) — paramètre orphelin tant qu’aucune expression ne ferme l’œil', 'warn'));
  if (c.lower > COMPRESSION_MIN || c.upper > COMPRESSION_MIN) out.push(check('style', 'compression-separated', '>=', LOWER_FOLD_FIRST_W * g.w * ppu, RESOLVE_MIN_PX, 'le premier pli de compression est à moins de 2 px du bord libre à cette taille : il ne s’en sépare plus (paramètre orphelin ; les traits eux-mêmes ont un plancher de 0,9 px)', 'warn'));
  return out;
}

export function checkOrbit(eye: EyeSpec, g: OpeningGeometry, contour: readonly Vec[], flat: boolean): Check[] {
  const p = eye.periocular; const o = p?.orbit; if (!p || !o) return [];
  const out: Check[] = []; const geo = orbitOf(g, p); const z = [geo.brow, geo.rim, geo.medial, geo.trough, geo.malar];
  const rel = (q: { cx: number; cy: number }): Vec => ({ x: q.cx - geo.mid.x, y: q.cy - geo.mid.y });
  const along = (q: { cx: number; cy: number }, d: Vec): number => { const r = rel(q); return (r.x * d.x + r.y * d.y) / Math.max(g.w, 1); };
  out.push(check('geometry', 'orbit-finite', '==', Number(z.every((q) => [q.cx, q.cy, q.rx, q.ry, q.rot].every(Number.isFinite))), 1, 'une valeur d’une zone de l’orbite n’est pas finie'));
  out.push(check('geometry', 'orbit-centers-outside-opening', '<=', Math.max(...z.map((q) => signedDepth({ x: q.cx, y: q.cy }, contour))) / Math.max(g.w, 1), 0.002, 'le centre d’une zone de l’orbite est dans l’ouverture (c’est de la peau autour de l’œil)'));
  out.push(check('anatomy', 'orbit-brow-above', '<=', along(geo.brow, geo.v), 0, 'l’ombre de l’arcade n’est pas du côté de la paupière supérieure'));
  out.push(check('anatomy', 'orbit-rim-above-brow-shade', '<=', along(geo.rim, geo.v) - along(geo.brow, geo.v), 0, 'le rebord osseux clair n’est pas au-dessus de l’ombre de l’arcade'));
  out.push(check('anatomy', 'orbit-trough-below', '>=', along(geo.trough, geo.v), 0, 'la gouttière lacrymale n’est pas sous l’ouverture'));
  out.push(check('anatomy', 'orbit-trough-inner-side', '<=', along(geo.trough, geo.u), 0, 'la gouttière lacrymale est côté externe : elle naît sous le canthus interne (côté nez)'));
  out.push(check('anatomy', 'orbit-medial-inner-side', '<=', along(geo.medial, geo.u), 0, 'la paroi orbitaire médiale est côté externe : elle longe le canthus interne (côté nez)'));
  out.push(check('anatomy', 'orbit-malar-outer-side', '>=', along(geo.malar, geo.u), 0, 'le reflet de la pommette est côté nez : l’os malaire est du côté externe'));
  out.push(check('anatomy', 'orbit-human-range', '<=', Math.max(o.brow, o.malar), ORBIT_HUMAN_MAX, 'modelé de l’orbite hors de la plage humaine (arcade ou pommette de caricature)', 'warn'));
  out.push(check('style', 'orbit-has-volume', '>=', p.volume, 0.006, '`periocular.volume` est nul : l’orbite anatomique n’est pas dessinée (paramètre orphelin)', 'warn'));
  if (p.volume > 0.005) {
    out.push(check('style', 'orbit-flat-inert', '==', Number(!flat), 1, 'fini plat : l’orbite est faite de dégradés, elle n’agit pas (paramètre orphelin dans ce fini)', 'warn'));
    const a = orbitAlphas(p);
    if (o.brow > 0.005) out.push(check('style', 'orbit-brow-visible', '>=', a.brow, ORBIT_MIN_ALPHA, 'l’ombre de l’arcade est trop transparente pour se lire (poids × volume × visibilité trop bas : paramètre orphelin)', 'warn'));
    if (o.malar > 0.005) out.push(check('style', 'orbit-malar-visible', '>=', a.trough, ORBIT_MIN_ALPHA, 'la gouttière lacrymale est trop transparente pour se lire (poids × volume × visibilité trop bas : paramètre orphelin)', 'warn'));
  }
  return out;
}

export function checkInnerVisibility(eye: EyeSpec): Check[] {
  const v = innerVisibility(eye); if (v === null) return [];
  const f = eye.epicanthicFold; const out: Check[] = [];
  out.push(check('geometry', 'inner-visibility-in-unit', '==', Number(Number.isFinite(v) && v >= 0 && v <= 1), 1, 'la visibilité effective du canthus interne sort de [0, 1]'));
  out.push(check('anatomy', 'inner-visibility-covered-by-fold', '<=', v, (eye.canthi.inner.visibility ?? 1) * (1 - FOLD_COVER * f.amount) + 1e-9, 'le pli épicanthique ne cache pas le canthus interne (visibilité effective trop haute)'));
  out.push(check('style', 'inner-visibility-has-target', '==', Number(eye.canthi.inner.caruncle > 0.005 || !!eye.canthi.inner.plica), 1, 'la visibilité du canthus interne n’a ni caroncule ni plica à montrer (paramètre orphelin)', 'warn'));
  out.push(check('style', 'inner-visibility-visible', '>=', v, INNER_VISIBILITY_MIN, 'la caroncule et la plica sont presque invisibles (visibilité effective trop basse, pli épicanthique compris : paramètre orphelin)', 'warn'));
  return out;
}
