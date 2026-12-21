import { darken, lighten, luminance, mix } from '../core/color';
import { mulberry32 } from '../core/prng';
import { pupilOccludedByStar } from '../geometry/eye';
import { dominantColor } from '../materials';
import { INK_HIGHLIGHTS, SPRITE_HIGHLIGHTS } from './eye-ref-looks';

/**
 * Passe 47 — VARIATION de la pupille, des reflets et du canthus interne, dans le mode `eyeFeatureVariation: 'rich'` (appelée en dernier par `richFeaturePatch`). Troisième flux dérivé (`seed ^ PUPIL47_SALT`) : les valeurs de `'auto'` et du reste de `'rich'`
 * ne bougent pas ; ordre des tirages FIXE (ajout en fin seulement). Même tirage pour les deux yeux (la graine est celle du visage : pupilles et reflets consensuels).
 *
 * Constat de départ : les pupilles du pool étaient des aplats noirs de silhouette ronde ou à sommets droits (`pupil.lobes` / `multiple` jamais tirés), les reflets ne variaient que par recette, le canthus interne n'était jamais incliné.
 * Composition (rien n'est propre à une référence) : 1. SILHOUETTE : ronde conservée (≈ 56 %), lentille féline, goutte, croissant, cœur, étoile scintillante (côtés concaves), fleur (côtés convexes), pupilles multiples, pupille invisible (fini cel) ;
 * 2. PROFONDEUR : cœur teinté dérivé de l'iris (assombri ou virant vers l'opposé), liseré interne de lumière, ombre de paupière couplée à `appearance.shading.castShadow` ; 3. REFLETS : les listes des identités sont déplacées / agrandies / complétées,
 * les yeux sans liste reçoivent une disposition du lexique mesuré (réfs 13 / 15 / 17) ; 4. CANTHUS INTERNE : inclinaison de la caroncule 6–18° (mesure anatomique : le monticule descend vers la paupière inférieure).
 * Rien n'est tiré pour un œil `flat` (encre) sauf l'inclinaison : ses pupilles et reflets sont des aplats voulus.
 */
export const PUPIL47_SALT = 0x47c0ba11;
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const r2 = (n: number): number => Math.round(n * 100) / 100;
/** Plafond de luminance relative du cœur : une pupille reste le point le plus sombre de l'œil (un cœur clair se lirait comme un reflet). */
export const CORE_MAX_LUMINANCE = 0.06;
/** Plancher : en dessous, le cœur se confond avec le fond noir (règle `pupil-core-visible`). */
export const CORE_MIN_LUMINANCE = 0.02;
/** Écart minimal de luminance entre le cœur et le fond de la pupille pour tirer un cœur (sinon il serait invisible : pas de paramètre orphelin). */
export const CORE_MIN_CONTRAST = 0.008;
const deepen = (c: string, tint: string): string => { let k = c; for (let i = 0; i < 8 && luminance(k) > CORE_MAX_LUMINANCE; i++) k = darken(k, 0.3); for (let i = 0; i < 8 && luminance(k) < CORE_MIN_LUMINANCE; i++) k = mix(k, tint, 0.15); return k; };
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * clamp(t, 0, 1);
const pick = <T>(xs: readonly T[], t: number): T => xs[Math.min(xs.length - 1, Math.floor(t * xs.length))]!;

/** Part de chaque silhouette (somme 1) : la ronde reste la majorité (visages humains), le reste donne la variété. */
export const PUPIL_SHARES: readonly (readonly [string, number])[] = [['keep', 0.56], ['lens', 0.12], ['teardrop', 0.07], ['sparkle', 0.07], ['flower', 0.05], ['crescent', 0.04], ['heart', 0.04], ['multiple', 0.03], ['hidden', 0.02]];
const pickShape = (x: number): string => { let c = 0; for (const [k, w] of PUPIL_SHARES) { c += w; if (x < c) return k; } return 'keep'; };

/** Couleur d'iris représentative : première couche d'iris colorée, sinon le matériau de base. */
export function irisTint(eye: Obj): string {
  const iris = obj(eye.iris); const layers = Array.isArray(iris.layers) ? (iris.layers as Obj[]) : [];
  const c = layers.find((l) => typeof l.color === 'string')?.color;
  if (typeof c === 'string' && /^#[0-9a-f]{6}/i.test(c)) return c.slice(0, 7);
  const m = obj(iris.material).base; try { const d = dominantColor(m as never); if (/^#[0-9a-f]{6}/i.test(d)) return d.slice(0, 7); } catch { /* matériau sans couleur lisible */ }
  return '#3a5a7a';
}

/** Reflets : lexique de dispositions (positions relatives à l'iris, mesurées sur les références) ; chaque entrée = [x, y, taille, options]. */
const LAYOUTS: readonly (readonly (readonly [number, number, number, Obj])[])[] = [
  [[SPRITE_HIGHLIGHTS.primary.x, SPRITE_HIGHLIGHTS.primary.y, SPRITE_HIGHLIGHTS.primary.size, {}], [SPRITE_HIGHLIGHTS.secondary.x, SPRITE_HIGHLIGHTS.secondary.y, SPRITE_HIGHLIGHTS.secondary.size, {}], [SPRITE_HIGHLIGHTS.tertiary.x, SPRITE_HIGHLIGHTS.tertiary.y, SPRITE_HIGHLIGHTS.tertiary.size, { opacity: 0.8 }]],
  INK_HIGHLIGHTS.map((h) => [h.x, h.y, h.size, { shape: 'ellipse', aspect: h.aspect, rotationDeg: h.rotationDeg }] as const),
  [[-0.28, -0.3, 0.3, { shape: 'sparkle', points: 4, inner: 0.3, rays: 0.8 }], [0.32, 0.3, 0.12, {}]],
  [[0.22, -0.34, 0.24, { shape: 'ellipse', aspect: 0.6, rotationDeg: 30 }]],
];

export function pupilVariationPatch(seed: number, finish: 'shaded' | 'flat' | 'cel', eye: Obj, patch: Obj, wear: number): Obj {
  const out: Obj = { ...patch };
  const rnd = mulberry32((seed ^ PUPIL47_SALT) >>> 0); const u = Array.from({ length: 32 }, () => rnd());
  const I = { shape: 0, size: 1, orient: 2, count: 3, curve: 4, inner: 5, coreOn: 6, coreHue: 7, coreSize: 8, focus: 9, rimOn: 10, rimW: 11, shade: 12, hlOn: 13, hlLayout: 14, hlJit: 15, hlSize: 16, hlThird: 17, tilt: 18, hlShape: 19, mCount: 20, mLayout: 21, mLead: 22, mSat: 23, mScale: 24, mTaper: 25, mAim: 26, mScatter: 27 } as const;
  // 4. canthus interne (tout œil à caroncule, même en encre : le tirage est indépendant du fini)
  const canthi = { ...obj(eye.canthi), ...obj(patch.canthi) }; const inner = obj(canthi.inner);
  if (Number(inner.caruncle ?? 0.5) > 0 && inner.tilt === undefined) out.canthi = { ...canthi, inner: { ...inner, tilt: r2(lerp(6, 18, u[I.tilt]!)) } };
  if (finish === 'flat') return out;
  const base = { ...obj(eye.pupil), ...obj(patch.pupil) }; if (base.visible === false) return out;
  const kind = pickShape(u[I.shape]!); const tint = irisTint({ ...eye, iris: { ...obj(eye.iris), ...obj(patch.iris) } });
  // une étoile centrée qui noie la pupille (recettes 04 / 10a / 10b) fait de la pupille un détail caché : on n'y touche pas (taille et forme décident de l'exemption de `pupil-darker-than-iris`)
  const hlList = (Array.isArray(obj(eye.highlights).list) ? obj(eye.highlights).list : []) as Obj[];
  const hidden = pupilOccludedByStar({ pupil: { size: Number(base.size ?? 0.36) }, highlights: { list: hlList } } as never);
  const pupil: Obj = { ...base }; const lobes = { ...obj(base.lobes) }; const resp = obj(base.response);
  const shapeIsRound = String(base.shape ?? 'round') === 'round';
  const multi = kind === 'multiple' && shapeIsRound && !hidden;   // passe 49 : le groupe de pupilles reçoit toujours cœur et liseré
  // 1. silhouette (seule une pupille ronde de départ est remplacée : une pupille déjà non humaine de l'identité est respectée)
  if (shapeIsRound && !hidden) {
    const size = r2(lerp(0.34, 0.48, u[I.size]!)); const tiltDeg = r2((u[I.orient]! - 0.5) * 24);
    if (kind === 'lens') { pupil.shape = 'lens'; pupil.size = size; pupil.orientationDeg = tiltDeg; if (resp.model === undefined || resp.model === 'fixed' || resp.model === 'circular') pupil.response = { model: 'vertical_slit', light: 0.5, follow: u[I.count]! < 0.6 ? 0.75 : 0 }; }
    else if (kind === 'teardrop') { pupil.shape = 'teardrop'; pupil.size = r2(size + 0.04); pupil.orientationDeg = tiltDeg; pupil.response = { model: 'fixed', light: 0.5, follow: 0 }; }
    else if (kind === 'heart') { pupil.shape = 'heart'; pupil.size = r2(size + 0.05); pupil.orientationDeg = tiltDeg * 0.5; pupil.response = { model: 'fixed', light: 0.5, follow: 0 }; }
    else if (kind === 'crescent') { pupil.shape = 'crescent'; pupil.size = r2(size + 0.06); pupil.orientationDeg = r2(-30 + u[I.orient]! * 60); pupil.response = { model: 'fixed', light: 0.5, follow: 0 }; }
    else if (kind === 'sparkle') { pupil.shape = 'star'; pupil.size = r2(size + 0.08); pupil.lobes = { ...lobes, count: [4, 5, 6, 8][Math.floor(u[I.count]! * 4)]!, inner: r2(lerp(0.3, 0.5, u[I.inner]!)), curve: r2(lerp(-0.7, -0.3, u[I.curve]!)), rounding: 0.2 }; pupil.response = { model: 'fixed', light: 0.5, follow: 0 }; }
    else if (kind === 'flower') { pupil.shape = 'star'; pupil.size = r2(size + 0.04); pupil.lobes = { ...lobes, count: 5 + Math.floor(u[I.count]! * 3), inner: r2(lerp(0.55, 0.7, u[I.inner]!)), curve: r2(lerp(0.3, 0.7, u[I.curve]!)), rounding: 0.5 }; pupil.response = { model: 'fixed', light: 0.5, follow: 0 }; }
    else if (kind === 'multiple') {   // passe 49 : une maîtresse et des satellites (taille, silhouette, orientation et dispersion propres), plus des clones de disques identiques
      const n = [2, 3, 3, 4][Math.floor(u[I.mCount]! * 4)]!; const layout = n === 2 ? (u[I.mLayout]! < 0.5 ? 'line' : 'stack') : u[I.mLayout]! < 0.6 ? 'orbit' : 'ring';
      const lead = pick(['round', 'round', 'teardrop'], u[I.mLead]!); const satellite = pick(['teardrop', 'crescent', 'heart', 'round', 'lens', 'teardrop'], u[I.mSat]!);
      pupil.multiple = { count: n, layout, spread: r2(lerp(0.36, 0.46, u[I.inner]!)), scale: r2(lerp(0.7, 0.85, u[I.mScale]!)), taper: r2(lerp(0.45, 0.85, u[I.mTaper]!)), aim: r2(lerp(-0.7, 0.9, u[I.mAim]!)), scatter: r2(lerp(0.25, 0.65, u[I.mScatter]!)), satellite };
      pupil.shape = lead; pupil.size = r2(size * 0.85); pupil.orientationDeg = lead === 'round' ? 0 : tiltDeg; if (lead !== 'round') pupil.response = { model: 'fixed', light: 0.5, follow: 0 };   // une maîtresse ronde garde la réponse lumineuse de l'œil (règle `pupil-response-matches-shape`)
    }
    else if (kind === 'hidden' && finish === 'cel') pupil.visible = false;
  }
  // 2. profondeur : cœur teinté dérivé de l'iris (assombri ou viré vers le complémentaire), liseré de lumière, ombre de paupière couplée à castShadow
  if (pupil.visible !== false && !hidden) {
    const depth: Obj = {};
    let fillL = 0.004; try { fillL = luminance(dominantColor((base.fill ?? { type: 'solid', color: '#07090f' }) as never)); } catch { /* fond par défaut */ }
    if (finish === 'shaded' && (u[I.coreOn]! < 0.72 || multi)) { depth.core = deepen(u[I.coreHue]! < 0.6 ? darken(tint, 0.62) : darken(mix(tint, '#5b2a6b', 0.45), 0.5), tint); depth.coreSize = r2(lerp(0.45, 0.8, u[I.coreSize]!)); depth.focus = r2(lerp(0.1, 0.6, u[I.focus]!)); depth.coreOpacity = 0.85; if (Math.abs(luminance(depth.core as string) - fillL) < CORE_MIN_CONTRAST) { for (const k of ['core', 'coreSize', 'focus', 'coreOpacity']) delete depth[k]; } }
    if (finish === 'shaded' && (u[I.rimOn]! < 0.4 || multi)) { depth.rim = lighten(tint, 0.4); depth.rimWidth = r2(multi ? lerp(0.03, 0.07, u[I.rimW]!) : lerp(0.05, 0.14, u[I.rimW]!)); depth.rimOpacity = r2(multi ? lerp(0.22, 0.4, u[I.rimW]!) : lerp(0.3, 0.55, u[I.rimW]!)); }   // un groupe de petites pupilles : liseré fin (pas de rondelle)
    const cast = Number(obj(obj(out.appearance).shading).castShadow ?? 0);
    if (cast > 0 && finish === 'shaded' && depth.core !== undefined) depth.shade = r2(clamp(0.15 + 0.6 * cast + 0.15 * wear, 0, 0.8));   // l'ombre de paupière se lit sur le cœur teinté ; sur un aplat noir elle serait invisible (règle `pupil-shade-visible`)
    if (Object.keys(depth).length) pupil.depth = depth;
  }
  // différentiel : seules les clés modifiées sont émises (le reste du bloc `pupil` de l'œil, réponse lumineuse comprise, n'est ni recopié ni figé) ; les clés déjà posées par les étapes précédentes sont conservées
  const diff: Obj = {}; for (const k of Object.keys(pupil)) if (JSON.stringify(pupil[k]) !== JSON.stringify(base[k])) diff[k] = pupil[k];
  if (Object.keys(diff).length) out.pupil = { ...obj(patch.pupil), ...diff };
  // 3. reflets : une liste existante est déplacée / agrandie (± 6 % de l'iris, ± 15 % de taille) et peut gagner un point ; sans liste, une disposition du lexique
  const hl = { ...obj(eye.highlights), ...obj(patch.highlights) }; const list = Array.isArray(hl.list) ? (hl.list as Obj[]) : [];
  if (u[I.hlOn]! < 0.45) {
    const j = (k: number, amp: number): number => (u[(I.hlJit + k) % 32]! - 0.5) * 2 * amp;
    if (list.length) {
      // seuls les reflets ronds / elliptiques bougent : un reflet en étoile / éclat / croix / losange est un atome de la recette (centré sur la pupille, il sert d'exemption à `pupil-darker-than-iris`)
      const mobile = (h: Obj): boolean => h.shape === undefined || h.shape === 'circle' || h.shape === 'ellipse';
      const moved = list.map((h, i) => !mobile(h) ? h : (h.anchor === 'iris' || h.anchor === 'globe') && typeof h.x === 'number' && typeof h.y === 'number'
        ? { ...h, x: r2(clamp(h.x + j(i, 0.06), -0.8, 0.8)), y: r2(clamp(h.y + j(i + 3, 0.06), -0.8, 0.8)), size: r2(clamp(Number(h.size ?? 0.2) * (1 + j(i + 6, 0.15)), 0.03, 0.5)) }
        : { ...h, ...(typeof h.along === 'number' ? { along: r2(clamp(h.along + j(i, 0.1), 0.3, 1.2)) } : {}), size: r2(clamp(Number(h.size ?? 0.2) * (1 + j(i + 6, 0.15)), 0.03, 0.5)) });
      const withDot = moved.length < 3 && u[I.hlThird]! < 0.35 ? [...moved, { kind: 'graphic', shape: 'circle', anchor: 'iris', x: r2(0.3 + j(9, 0.1)), y: r2(0.28 + j(10, 0.08)), size: r2(lerp(0.05, 0.1, u[I.hlSize]!)), opacity: 0.8, confine: 'iris' }] : moved;
      out.highlights = { ...hl, list: withDot };
    } else {
      const lay = LAYOUTS[Math.floor(u[I.hlLayout]! * LAYOUTS.length)]!;
      out.highlights = { ...hl, list: lay.map(([x, y, size, o]) => ({ kind: 'graphic', shape: 'circle', anchor: 'iris', x: r2(x + j(0, 0.04)), y: r2(y + j(1, 0.04)), size: r2(size * (1 + j(2, 0.12))), confine: 'iris', ...o })) };
    }
  }
  return out;
}
