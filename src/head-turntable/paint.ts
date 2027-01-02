import { hex, mix, type RGB } from './color';
import { eyeSkinTint } from './eye-host-tex';
import { blushAlpha, browTex, eyeTex, mouthTex, nostrilTex, paletteOf, type Pal, type Tex } from './face-tex';
import { dirToCam, norm, rad, smooth, toCam, v3 } from './math';
import { earRig } from './engines/ear3d';
import { earColor } from './engines/ear-paint';
import { markColor, neckMark } from './engines/neck-relief';
import { PART } from './mesh';
import type { GBuf } from './raster';
import { regionField, signedDistance } from './hair-region';
import { hairlineY, headPoint, sectionAt } from './sections';
import { REGION, type HeadTurnSpec, type View } from './types';
import { ambientOcclusion, castShadowScaled } from '../relief/cast';
import { bounceAt, shadeAt, tonesOf, type LightModel, type Shade, type Tones } from '../relief/model';
import { hairSheen, hairTones, sheenScreen } from './hair-light';
import { strandColor } from './hair-strands';
import { bounceAo, litDepth, wingLighter } from './nose-light';
import { creaseColor, creaseWeight, shadeNose } from './nose-volume/paint';
import { strokeCrease } from './nose-volume/crease-stroke';
import { noseVolume } from './nose-volume/mesh';
import { noseProxy, noseOccluderless, noseReliefWeight, noseSelfShadow, noseSmoothNormal, noseFaceShadowHit, noseSeamNormal, type CastHit } from './nose-volume/light';
import { noseCel } from './nose-volume/cel';
import { noseCore, noseCreaseShade } from './nose-volume/core';
import { parseHex } from '../core/color';
import type { HeadSkinPainter } from '../skin/chroma/turntable';

/** Lumière de la PLANCHE DE RÉFÉRENCE (mode sans `light`), en repère CAMÉRA (haut-gauche, de face) : elle ne tourne pas avec la tête. Avec `PaintOpts.light`, c'est le `LightModel` de `src/relief` qui la remplace. */
const LIGHT = norm(v3(-0.25, -0.55, 0.8));
/** Coupe du cou : ombre de la peau × rapport de la planche (230,188,164 → 217,169,143), donc identique sur la planche et teintée par la peau des autres têtes. */
const NECK_CUT_K: RGB = [217 / 230, 169 / 188, 143 / 164];
/** Groupe de contour : les pièces d'un même groupe n'ont pas de trait entre elles (nez et lèvres font partie de la tête). */
const group = (id: number): number => (id === PART.head || id === PART.bump || id === PART.nose ? 1 : id === PART.neck ? 2 : id === PART.ear || id === PART.earBack ? 3 : id === PART.neckCut ? 4 : id === PART.hair || id === PART.hairPart || id === PART.hairBun || id === PART.hairSpike ? 5 : 0);   // les épis font partie de la masse : seul leur contour sur le fond ou sur la peau est tracé (un trait entre épi et dôme donnait des marques sombres sur le crâne)

/** Tolérance verticale (repère tête) du trait de lisière pour qu'il garde 0,0055 U d'épaisseur À L'ÉCRAN : elle croît avec la pente de la lisière projetée. */
function hairTol(spec: HeadTurnSpec, view: View, az: number, hl: number, kw: number): number {
  const a0 = ((az - 1) * Math.PI) / 180, a1 = ((az + 1) * Math.PI) / 180, side = az < 0 ? -1 : 1;
  const q = (th: number) => { const pt = headPoint(spec, hairlineY(spec, Math.abs((th * 180) / Math.PI)), Math.abs(th) * side); return toCam(pt, view, 'head'); };
  const c0 = q(a0), c1 = q(a1), tx = Math.abs(c1.x - c0.x), tl = Math.hypot(c1.x - c0.x, c1.y - c0.y);
  void hl;
  return Math.min(0.03, (0.0055 * kw * tl) / Math.max(tx, 1e-4) / Math.max(0.5, Math.cos((view.pitch * Math.PI) / 180)));
}

export interface Painted { readonly rgba: Float32Array; readonly region: Uint8Array }
/** `light` : modèle d'éclairage UNIQUE du projet (`src/relief/model.ts`, celui de la tête de face et du corps). Absent = ombrage à deux tons de la planche de référence. */
export interface PaintOpts { readonly lineU: number; readonly ppuHi: number; readonly light?: LightModel; /** Teinte d'ombre IMPOSÉE par l'apparence de la peau de l'hôte (`skin.light.shadow`), lue comme sur la tête de face ; `null` = dérivée du modèle. */ readonly shadowTint?: string | null; /** Grammaire chromatique de la peau (`skin/chroma/turntable.ts`) ; absente = peinture inchangée. */ readonly complexion?: HeadSkinPainter }

/** Éclairage par relief du tampon : ombres portées + occlusion par marche de rayon sur la PROFONDEUR du G-buffer (nez sur la joue, menton sur le cou, oreille), mêmes fonctions que la tête de face. */
export function reliefLight(spec: HeadTurnSpec, g: GBuf, o: PaintOpts, model: LightModel, view?: View): { cast: Float32Array; ao: Float32Array; aoBounce: Float32Array; tones: Tones; hair: Tones; /** Proximité du contact de l'ombre portée du nez (0 … 1, `nose-volume/core.ts`) ; `null` sans nez volumétrique. */ contact: Float32Array | null } {
  const W = 2 * Math.max(...spec.rows.map((r) => r.a)), grid = { x0: 0, y0: 0, ppu: o.ppuHi, w: g.w, h: g.h };
  const lit0 = view ? litDepth(spec, g, view) : g.depth, vol = view ? spec.nose.regions?.volume : undefined;
  const depth = vol ? noseOccluderless(g, lit0) : lit0;   // nez volumétrique : retiré des occulteurs écran, son ombre vient de son champ (`noseFaceShadow`)   // ailes du nez allégées (nose-light.ts) ; sans vue : profondeur brute
  const cast = castShadowScaled(grid, depth, model.dir, { reach: 0.42 * W, penumbra: 0.08 + 0.5 * model.soft }, 4);
  const contact = vol ? new Float32Array(cast.length) : null;
  const drawnNose = vol ? noseCel(spec, view!, model) : null;
  if (drawnNose) { for (let k = 0; k < cast.length; k++) if (g.id[k] === PART.head) cast[k] = Math.max(cast[k]!, drawnNose.cast({ x: g.P[3 * k]!, y: g.P[3 * k + 1]!, z: g.P[3 * k + 2]! })); }   // ombre DESSINÉE (`cel.ts`) : un croissant, sans contact ni cœur
  else if (vol) { const hit = noseFaceShadowHit(spec, view!, model, vol.v.shadow), out: CastHit = { s: 0, near: 0 }; for (let k = 0; k < cast.length; k++) if (g.id[k] === PART.head || g.id[k] === PART.nose) { hit({ x: g.P[3 * k]!, y: g.P[3 * k + 1]!, z: g.P[3 * k + 2]! }, out); cast[k] = Math.max(cast[k]!, out.s); contact![k] = out.near; } }
  const ao = ambientOcclusion(grid, depth, 0.035 * W, 0.05 * W);
  return { cast, ao, aoBounce: view ? bounceAo(spec, g, ao, Math.round(0.06 * o.ppuHi)) : ao, tones: tonesOf(spec.palette.skin, model, { shadow: o.shadowTint ?? null }), hair: hairTones(spec, model), contact };
}
/** Couleur `c` (déjà « pleine lumière ») éclairée : multiplicateurs par canal ombre → lumière (`lit`) puis → cœur (`core`), comme la couche `multiply` de la tête de face. */
function lightMul(c: RGB, tones: Tones, s: Shade, litOverride?: number): RGB {
  const l = litOverride ?? s.lit, out: RGB = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const m0 = tones.shadowMul[i]! + (tones.lightMul[i]! - tones.shadowMul[i]!) * l; out[i] = c[i]! * (m0 + (tones.coreMul[i]! - m0) * s.core); }
  return out;
}
/** Contour de lumière et reflet : fusion `screen` de la couleur du contour / de la source, pondérée comme `relief/overlay.ts`. */
function rimScreen(c: RGB, s: Shade, model: LightModel): RGB {
  const a = Math.min(1, s.rim * 0.9 + s.spec * 0.5); if (a <= 0) return c;
  const rc = parseHex(model.rimColor), lc = parseHex(model.color), w = s.rim * 0.9 + s.spec * 0.5, out: RGB = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const sc = (rc[i]! * s.rim * 0.9 + lc[i]! * s.spec * 0.5) / Math.max(1e-3, w); out[i] = c[i]! + (255 - c[i]!) * (sc / 255) * a; }
  return out;
}

/** Peint le tampon géométrique : ombrage à deux tons (cel), lisière des cheveux, texture du visage, oreilles, ombre sous le menton, puis contours. */
export function paint(spec: HeadTurnSpec, g: GBuf, view: View, o: PaintOpts): Painted {
  const { w, h } = g, n = w * h, pal: Pal = paletteOf(spec);
  const R = spec.hairline.region, RF = R ? regionField(R) : null;   // champ de distance de la lisière : résolu UNE fois (et non par pixel)
  const lumA = (c: RGB): number => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const rgba = new Float32Array(n * 4), region = new Uint8Array(n), hairShade = hex(spec.palette.hairShade), L = o.light, rl = L ? reliefLight(spec, g, o, L, view) : null, wing = L ? wingLighter(spec, view, L) : null;
  const cel = L && view ? noseCel(spec, view, L) : null, computed = L && !cel ? spec.nose.regions?.volume : undefined;   // ombre DESSINÉE : ni cœur ni pli calculé au pixel (ils posaient des filets sur la couture)
  const coreK = computed ? computed.v.material.core : 0, creaseK = computed ? computed.v.material.crease : 0, self = L && spec.nose.regions?.volume ? noseSelfShadow(spec, view, L) : null, relief = self ? noseReliefWeight(spec) : null, proxy = self ? noseProxy(spec, view!, L!.dir) : null, round = self ? noseSmoothNormal(spec) : null, seam = self ? noseSeamNormal(spec) : null;
  for (let k = 0; k < n; k++) {
    const id = g.id[k]!;
    if (!id) continue;
    const p = { x: g.P[3 * k]!, y: g.P[3 * k + 1]!, z: g.P[3 * k + 2]! }, nh = norm({ x: g.N[3 * k]!, y: g.N[3 * k + 1]!, z: g.N[3 * k + 2]! });
    const nc = dirToCam(nh, view, id === PART.neck || id === PART.neckCut ? 'neck' : 'head', p.y), lam = nc.x * LIGHT.x + nc.y * LIGHT.y + nc.z * LIGHT.z, t = smooth((lam - 0.02) / 0.22);
    const kw = Math.min(1.4, 1 / Math.max(0.7, nc.z));                         // compensation du raccourcissement des traits sur les faces obliques
    const nr = round && id === PART.nose && g.uv[2 * k]! <= 0.02 ? seam!(p, round(p, nh)) : nh;   // nez volumétrique : tons décidés sur la FORME lissée (pas dans les cavités)
    const flat = proxy && id === PART.nose ? proxy(p, nr, g.uv[2 * k]!) : null;
    const ncL = wing && id === PART.bump ? wing(p, nh) : flat ? dirToCam(flat.n, view, 'head', p.y) : nc;   // ailes du nez : normale ramenée vers la face (pas de disque clair) puis continuité du terminateur (pas d'ovale clair à 60°), éclairage seul
    // nez volumétrique : ombre propre et occlusion lues sur son champ de distance (et non sur la profondeur écran) ; le reste de la tête est inchangé
    const own = self && id === PART.nose, wR = own ? relief!(p) : 0, aoK = !rl ? 1 : own ? rl.ao[k]! + (Math.min(1, Math.max(0, 1 - g.uv[2 * k + 1]!)) - rl.ao[k]!) * wR : rl.ao[k]!;
    const sh0 = L && rl ? shadeAt(L, ncL, own ? Math.max(rl.cast[k]! + (self(p, nr) * (1 - flat!.w) - rl.cast[k]!) * wR, flat!.shade * wR) : rl.cast[k]!, aoK) : null;
    // COEUR D'OMBRE du nez volumétrique (`nose-volume/core.ts`) : ton de cœur du modèle (celui du style cel3) aux contacts de l'ombre portée et dans les plis du nez ; les autres pixels gardent leur éclairage tel quel
    const cc = sh0 && coreK > 0 && (id === PART.nose || id === PART.head) ? noseCore(coreK, rl!.contact![k]!, id === PART.nose && g.uv[2 * k]! <= 0.02 ? 1 - g.uv[2 * k + 1]! : 0, sh0.lit, L!.style === 'soft') : 0, sh1 = cc > 0 && sh0 && cc > sh0.core ? { ...sh0, core: cc } : sh0, cr = sh1 && creaseK > 0 && id === PART.nose && g.uv[2 * k]! <= 0.02 ? noseCreaseShade(creaseK, 1 - g.uv[2 * k + 1]!, L!.style === 'soft') : 0, sh2 = cr > 0 && sh1 ? { ...sh1, lit: sh1.lit * (1 - cr) } : sh1;
    // OMBRE DESSINÉE (`nose-volume/cel.ts`) : sous le tiers moyen, un seul ton à bord net ; sur le visage, voir `reliefLight`
    const drawn = !!cel && !!sh2 && id === PART.nose && cel.covers(p)
    const sh = drawn ? { ...sh2!, lit: cel!.lit(p), core: 0 } : sh2, litB = sh && L && rl ? (drawn ? sh.lit : sh.lit + (1 - sh.lit) * bounceAt(L, ncL, own ? aoK : rl.aoBounce[k]!)) : 0;   // litB : part éclairée AVEC la lumière de rebond (seconde lumière, par en dessous)
    let ink = false, col = lightOf(sh, rl, litB, t, pal.skin, pal.shade), reg: number = REGION.skin;
    if (id === PART.neckCut) { const sd = rl ? hex(rl.tones.shadow) : pal.shade; col = [sd[0] * NECK_CUT_K[0], sd[1] * NECK_CUT_K[1], sd[2] * NECK_CUT_K[2]]; reg = REGION.neck; ink = true; }
    else if (id === PART.neck) {
      const fade = smooth((p.y - 0.98) / 0.2); col = sh && rl ? lightMul(pal.skin, rl.tones, sh, Math.min(litB, fade)) : mix(pal.shade, pal.skin, Math.min(t, fade)); reg = REGION.neck; ink = true;
      if (neckMark(spec, p)) col = sh && rl ? lightMul(markColor(pal), rl.tones, sh, Math.min(litB, fade)) : markColor(pal);   // creux des reliefs du cou (SCM, platysma, clavicule) lus du moteur de cou ; éclairés par le même modèle
    }
    else if (id === PART.ear) {
      const rig = earRig(spec, p.x >= 0 ? 1 : -1), front = nh.x * (p.x >= 0 ? 1 : -1) * Math.cos(rad(rig.pl.openingDeg)) + nh.z * Math.sin(rad(rig.pl.openingDeg)) > -0.05;
      const tx = earColor(rig.field, g.uv[2 * k]!, g.uv[2 * k + 1]!, front, kw, pal, 0.0055 * 2, rig.pl.hPx);
      col = tx.ink ? tx.c : lightOf(sh, rl, litB, t, tx.c, mix(pal.shade, tx.c, 0.55)); ink = tx.ink; reg = tx.region;
    }
    else if ((id === PART.hair || id === PART.hairPart || id === PART.hairBun || id === PART.hairSpike) && spec.hairVolume) {
      // VOLUME DE CHEVEUX 3D : teinte des mèches par pixel (`hair-strands.ts`), éclairée avec les tons PROPRES des cheveux et la bande de brillance (mêmes que la calotte).
      const st = strandColor(spec, spec.hairVolume, id, p, [g.uv[2 * k]!, g.uv[2 * k + 1]!], pal.hair, hairShade);
      col = sh && rl && L ? sheenScreen(lightMul(st.c, rl.hair, sh, litB), L, hairSheen(L, nh, p.y, view, sh)) : lightOf(sh, rl, litB, t, st.c, mix(st.c, hairShade, 0.5));
      // Creux entre mèches : plus SOMBRES que les cheveux (l'encre du contour est plus claire qu'une chevelure noire : elle ferait des points clairs) : l'encre si elle est plus sombre que l'ombre des cheveux, sinon l'ombre assombrie.
      const dark: RGB = lumA(pal.ink) < lumA(hairShade) ? pal.ink : [hairShade[0] * 0.5, hairShade[1] * 0.5, hairShade[2] * 0.5];
      col = mix(col, dark, 0.6 * st.ink); reg = REGION.hair;
    }
    else {
      const s = sectionAt(spec, p.y), az = (Math.atan2(p.x, p.z - s.zc) * 180) / Math.PI;
      const hl = hairlineY(spec, az), sd = RF ? signedDistance(RF, az, p.y) : 0, half = 0.0055 * kw * 0.5;
      if (id === PART.head && (R ? sd > 0 : p.y < hl)) {
        col = sh && rl && L ? sheenScreen(lightMul(pal.hair, rl.hair, sh, litB), L, hairSheen(L, nh, p.y, view, sh)) : lightOf(sh, rl, litB, t, pal.hair, hairShade); reg = REGION.hair;   // lit : tons des cheveux + bande de brillance (hair-light.ts)
        if (R ? sd < half : Math.abs(p.y - hl) < 0.03 && Math.abs(p.y - hl) < hairTol(spec, view, az, hl, kw)) { col = pal.ink; ink = true; }
      } else if (id === PART.head && R && -sd < half && p.y < 0.98) {
        col = pal.ink; ink = true;
      } else if (p.z > 0.2 && nh.z > 0.05) {   // le visage ne se peint que sur une surface tournée vers l'avant : sans cette condition la bouche et la rougeur débordaient sur le DESSOUS du menton (rectangle rose à 90° – 135°)
        const tx = eyeTex(spec, p, kw, pal) ?? browTex(spec, p, kw, pal) ?? mouthTex(spec, p, kw, pal) ?? (spec.nose.regions?.volume ? null : nostrilTex(spec, p, pal));   // nez volumétrique : narines creusées, rien à peindre
        if (tx) { col = tx.ink ? tx.c : lightOf(sh, rl, litB, t, tx.c, mix(tx.c, pal.shade, 0.35)); ink = tx.ink === true; reg = tx.region; }
        else { if (spec.eyeHost) col = eyeSkinTint(spec.eyeHost, p, col); const a = blushAlpha(p, spec); if (a > 0) col = mix(col, pal.blush, a); }
      }
    }
    if (id === PART.nose && !ink) col = shadeNose(spec, col, p, view, g.uv[2 * k]!, g.uv[2 * k + 1]!, pal, L && rl && sh ? { L, tones: rl.tones, sh: sh.lit, drawn } : null, round ? round(p, nh) : nh);
    if (sh && L && !ink && id !== PART.nose) col = rimScreen(col, sh, L);   // le nez volumétrique pose ses propres reflets (`shadeNose`)   // contour de lumière et reflet : jamais sur un trait d'encre, ni sur le cou (coupe)
    // Complexion : uniquement sur la PEAU (jamais un trait d'encre, les yeux, la bouche, les cheveux).
    if (o.complexion && !ink && (reg === REGION.skin || reg === REGION.neck || reg === REGION.ear)) col = o.complexion(col, p, nh, id, view, L);
    rgba[4 * k] = col[0]; rgba[4 * k + 1] = col[1]; rgba[4 * k + 2] = col[2]; rgba[4 * k + 3] = 1; region[k] = reg;
  }
  if (cel && rl) strokeCrease(spec, view, g, rgba, o.ppuHi, creaseColor(hex(rl.tones.shadow), pal), creaseWeight(spec));   // pli aile-joue DESSINÉ (trait projeté, sous les contours)
  outline(g, rgba, pal.ink, o, spec.nose.regions?.volume ? NOSE_OCCLUDE : Infinity, noseFloatY(spec));
  return { rgba, region };
}

const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;   // voisinage 4 : hissé hors de la boucle par pixel (aucune allocation)

/** Éclairage d'une couleur : modèle de lumière si présent, sinon ombrage hérité de la planche. Fonction de module (une closure par pixel coûtait ≈ 5 % du rendu). */
const lightOf = (sh: ReturnType<typeof shadeAt> | null, rl: { readonly tones: Parameters<typeof lightMul>[1] } | null, litB: number, t: number, c: RGB, legacyShade: RGB): RGB => (sh && rl ? lightMul(c, rl.tones, sh, litB) : mix(legacyShade, c, t));

/** Contours : discontinuités de silhouette (fond), de groupe (côté proche) ou de profondeur (oreilles, > 0,045 U), élargies d'un disque. */
/** Saut de profondeur (U) à partir duquel le nez volumétrique OCCULTE le visage et reçoit son trait (de trois quarts, l'arête passe devant la joue lointaine). Au contact (racine, pied d'aile) le saut est nul : aucun trait. */
export const NOSE_OCCLUDE = 0.016;
/** Part du seuil à partir de laquelle un trait d'occultation se PROLONGE, et longueur minimale (en épaisseurs de trait) pour exister. */
const OCCLUDE_KEEP = 0.55, OCCLUDE_MIN = 3;
/** Au-dessus de la pointe (en demi-hauteurs du lobule), un trait n'existe que s'il DESCEND jusqu'à elle ou s'il est long (en épaisseurs de trait) : un court arc posé sur le dos flottait dans le front. */
const FLOAT_ABOVE = 1.6;
export const FLOAT_LONG = 28;
/** Hauteur (y tête, vers le bas) au-dessus de laquelle un court trait d'occultation « flotte » ; `Infinity` sans nez volumétrique. */
export function noseFloatY(spec: HeadTurnSpec): number {
  if (!spec.nose.regions?.volume) return Infinity;
  const A = noseVolume(spec).field.anchors;
  return A.tip.y - FLOAT_ABOVE * A.tipRy;
}
/**
 * CONTOUR D'OCCULTATION du nez, à HYSTÉRÉSIS (principe de Canny) : un trait naît là où le saut de profondeur est franc, se prolonge tant qu'il reste net,
 * et n'existe que s'il est assez long. Ni miette isolée au-dessus de la pointe, ni pointillé là où le saut oscille autour du seuil.
 */
export function occlusionInk(g: GBuf, occlude: number, width: number, floatY = Infinity): Uint8Array {
  const { w, h } = g, step = new Uint8Array(w * h), out = new Uint8Array(w * h);
  if (!Number.isFinite(occlude)) return out;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const k = y * w + x; if (g.id[k] !== PART.nose) continue;
    for (const j of [k - 1, k + 1, k - w, k + w]) {
      if (g.id[j] !== PART.head) continue;
      const dz = g.depth[k]! - g.depth[j]!;
      if (dz > occlude) step[k] = 2; else if (dz > occlude * OCCLUDE_KEEP && !step[k]) step[k] = 1;
    }
  }
  const seen = new Uint8Array(w * h), least = Math.max(4, Math.round(width * OCCLUDE_MIN));
  for (let start = 0; start < w * h; start++) {
    if (!step[start] || seen[start]) continue;
    const part = [start]; let strong = false; seen[start] = 1;
    for (let i = 0; i < part.length; i++) {
      const k = part[i]!; if (step[k] === 2) strong = true;
      for (const j of [k - w - 1, k - w, k - w + 1, k - 1, k + 1, k + w - 1, k + w, k + w + 1]) if (step[j] && !seen[j]) { seen[j] = 1; part.push(j); }
    }
    const floats = Number.isFinite(floatY) && part.length < width * FLOAT_LONG && part.every((k) => g.P[3 * k + 1]! < floatY);
    if (strong && part.length >= least && !floats) for (const k of part) out[k] = 1;
  }
  return out;
}

function outline(g: GBuf, rgba: Float32Array, ink: RGB, o: PaintOpts, occlude: number, floatY: number): void {
  const { w, h } = g, sil = new Uint8Array(w * h), earSil = new Uint8Array(w * h), inner = new Uint8Array(w * h), thin = new Uint8Array(w * h), r = Math.max(1, Math.round((o.lineU * o.ppuHi) / 2)), ri = Math.max(1, Math.round(r / 2));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, gi = group(g.id[k]!);
    if (!gi) continue;
    for (const [dx, dy] of NB4) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) { sil[k] = 1; break; }
      const j = yy * w + xx, gj = group(g.id[j]!);
      if (gj === 0) { (gi === 3 ? earSil : sil)[k] = 1; break; }
      if (gj !== gi && g.depth[k]! > g.depth[j]! && (gi === 4 || gj === 4)) { thin[k] = 1; break; }   // plan de coupe du cou : trait fin, comme sur la planche
      if (gj !== gi && g.depth[k]! > g.depth[j]!) { inner[k] = 1; break; }
      if (gj === gi && gi === 3 && g.depth[k]! - g.depth[j]! > 0.07) { inner[k] = 1; break; }
    }
  }
  // Silhouette : disque de rayon r, grandit vers l'intérieur ; arête INTERNE : rayon r/2 de part et d'autre, pour la même épaisseur visible.
  const out = new Uint8Array(w * h), stamp = (m: Uint8Array, rr: number): void => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
        const xx = x + dx, yy = y + dy;
        if (dx * dx + dy * dy <= rr * rr && xx >= 0 && yy >= 0 && xx < w && yy < h && g.id[yy * w + xx]) out[yy * w + xx] = 1;
      }
    }
  };
  stamp(sil, r); stamp(earSil, Math.max(1, Math.round(r * 0.6))); stamp(inner, ri); stamp(thin, Math.max(1, Math.round(ri / 2)));
  stamp(occlusionInk(g, occlude, r, floatY), Math.max(1, Math.round(ri / 2)));
  for (let k = 0; k < w * h; k++) if (out[k]) { rgba[4 * k] = ink[0]; rgba[4 * k + 1] = ink[1]; rgba[4 * k + 2] = ink[2]; }
}

export type { Tex };
