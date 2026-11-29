import type { BodyInput, NeckAnchor } from '../body';
import { reveal, tierOf } from '../body/muscle-tiers';
import { renderVolumesPixel, type VolumeSet } from '../body/volume';
import type { VCheck } from './volume';

const chk = (id: string, layer: VCheck['layer'], ok: boolean, detail: string): VCheck => ({ id, layer, ok, detail });

/**
 * CROISSANTS SOMBRES (itération 11). Les enveloppes du deltoïde de l'itération 09 laissaient une fente d'ombre dure entre leur bord intérieur et la masse (planche `01-deltoide-profil`, avant).
 * HISTORIQUE DE LA MESURE (voir docs/BODY-JUNCTIONS-11.md) : quatre mesures calculées dans la zone des pixels modifiés (part de pixels sombres, détecteur de fentes, pixels très sombres hors bord à 800 et
 * 1800 px) et un contrôle géométrique (« marche » entre enveloppe et masse) ont été essayés puis ÉCARTÉS : les premières ne séparaient pas l'ancienne de la nouvelle géométrie (une ombre portée normale les
 * brouille), le second donnait le contraire du visuel (l'enveloppe d'origine était MOINS saillante que la nouvelle, et c'est elle qui avait les croissants : le croissant n'est donc pas une marche).
 * Retenu : une BOÎTE FIXE autour de l'épaule gauche de profil (de −0,7 à +0,7 hauteur de tête de l'axe, de 0,2 à 1,1 sous la tête, rapportée à l'ancre de cou), à forte densité ; part des pixels opaques
 * dont la luminance est < 0,72 × la médiane de la boîte ; avec enveloppes MOINS sans enveloppes. Les croissants font monter cette part ; des enveloppes qui se fondent dans la masse la font baisser.
 */
export function darkShare(img: { w: number; h: number; rgba: Uint8ClampedArray }, b: { x0: number; y0: number; x1: number; y1: number }, box: readonly [number, number, number, number]): { share: number; n: number } {
  const { w, h, rgba: d } = img, sx = w / (b.x1 - b.x0), sy = h / (b.y1 - b.y0);
  const X0 = Math.max(0, Math.floor((box[0] - b.x0) * sx)), X1 = Math.min(w, Math.ceil((box[0] + box[2] - b.x0) * sx)), Y0 = Math.max(0, Math.floor((box[1] - b.y0) * sy)), Y1 = Math.min(h, Math.ceil((box[1] + box[3] - b.y0) * sy));
  const ls: number[] = []; for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const i = y * w + x; if (d[4 * i + 3]! > 200) ls.push(0.299 * d[4 * i]! + 0.587 * d[4 * i + 1]! + 0.114 * d[4 * i + 2]!); }
  if (ls.length < 100) return { share: 0, n: ls.length };
  ls.sort((p, q) => p - q); const thr = 0.72 * ls[Math.floor(ls.length / 2)]!; let dark = 0; for (const l of ls) if (l < thr) dark++;
  return { share: dark / ls.length, n: ls.length };
}
const cam = (yaw: number) => ({ yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } });
const without = (set: VolumeSet, re: RegExp): VolumeSet => { const vs = set.volumes.filter((v) => !re.test(v.id)); return { ...set, volumes: vs, byId: new Map(vs.map((v) => [v.id, v])) }; };
/** Boîte de l'épaule gauche de profil, en unités natives : x ∈ [−0,7 h ; +0,7 h] de l'axe, y ∈ [baseY + 0,2 h ; baseY + 1,1 h]. */
const shoulderBox = (a: NeckAnchor): [number, number, number, number] => [-0.7 * a.h, a.baseY + 0.2 * a.h, 1.4 * a.h, 0.9 * a.h];
export const CRESCENT_PX = 2400;
export function crescentMeasure(set: VolumeSet, a: NeckAnchor): { on: number; off: number; delta: number; n: number } {
  const noWrap = without(set, /^deltoid-wrap/), o = (s: VolumeSet, uid: string) => renderVolumesPixel(s, { skin: '#c99a76', heightPx: CRESCENT_PX, camera: cam(90), uid }), r1 = o(set, 'cm1'), r0 = o(noWrap, 'cm0'), box = shoulderBox(a);
  const A = darkShare(r1.pixels, r1.bounds, box), B = darkShare(r0.pixels, r0.bounds, box);
  return { on: A.share, off: B.share, delta: A.share - B.share, n: A.n };
}
/** Seuil : écart toléré de part des pixels sombres (avec − sans enveloppes), posé entre l'ancienne géométrie et la nouvelle. */
export const CRESCENT_MAX = 0.0075;

/** Contrôles du deltoïde (itération 11), trois couches. */
export function deltoidChecks11(set: VolumeSet, _raw: BodyInput, a: NeckAnchor): VCheck[] {
  const an = set.byId.get('deltoid-wrap.ant.L');
  if (!an) return [chk('junction.geo.deltoid-wrap-embedded', 'geometry', false, 'enveloppe du deltoïde manquante')];
  const vis = set.measures.vis as number;
  if (reveal(tierOf(vis), an.tier ?? 0) < 0.04) return [chk('junction.sty.deltoid-no-crescent', 'style', true, `non applicable : enveloppes non dessinées à vis = ${vis.toFixed(2)} (palier 2 non atteint) ; style des croissants NON prouvé visuellement pour ce sujet`)];
  const r = crescentMeasure(set, a);
  return [chk('junction.sty.deltoid-no-crescent', 'style', r.delta <= CRESCENT_MAX, `part de pixels sombres de l'épaule de profil (${r.n} px) : ${(100 * r.on).toFixed(2)} % avec enveloppes, ${(100 * r.off).toFixed(2)} % sans ; écart ${(100 * r.delta).toFixed(2)} % (≤ ${100 * CRESCENT_MAX} %)`)];
}
