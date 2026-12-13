import { clamp, type P2 } from '../puff/kit';
import { at, type Clump } from '../hime/clump';

/**
 * ÉCLAIRAGE D'UNE MÈCHE SUR UNE COQUE DE CRÂNE (passe 31). Jusqu'en passe 30 le reflet d'une mèche était POSÉ (position tirée, ou intersection avec un arc choisi) : rien ne le reliait à la forme de la mèche, d'où des « blocs » qui ne suivent pas la courbure.
 * Ici la position du reflet et le modelé viennent de la GÉOMÉTRIE, avec deux modèles classiques :
 *   - LAMBERT (surface) : `nl` = N·L sur la coque (ellipsoïde proxy du crâne + cheveux) → les mèches du côté de la lumière sont plus claires, celles du côté ombre plus sombres, d'un seul geste pour toute la tête ;
 *   - KAJIYA-KAY (fibre) : `kk` = (1 − (T·H)²)^(p/2), T = tangente 3D de la mèche, H = demi-vecteur lumière/vue. Le reflet d'un cheveu est maximal là où sa tangente est PERPENDICULAIRE à H : c'est l'« anneau » des références (reflet en bande
 *     perpendiculaire au sens de la mèche : tutoriel 60), qui n'est donc plus dessiné mais déduit ; il suit la courbure du dôme et s'interrompt là où les mèches ont une autre direction.
 * STATUT : la coque (ellipsoïde de demi-axes rD × b × rz) est DÉDUITE (aucune référence ne donne la profondeur) ; la lumière (haut-gauche, légèrement de face) est OBSERVÉE sur 04, 50, 60 (direction), sa hauteur est déduite ; le contraste, la largeur
 * et l'ombre derrière le reflet restent ceux MESURÉS sur 60 (`strand/material.ts`). Repère (s, t) de la tête, t vers le bas ; z vers l'observateur.
 */
export interface Skull { readonly rD: number; readonly tc: number; readonly b: number; readonly rz: number }
export type P3 = readonly [number, number, number];
const norm3 = (v: P3): P3 => { const m = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };
const dot3 = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Lumière : haut-gauche, un peu de face (repère image : y vers le bas, donc −y = haut). */
export const LIGHT3: P3 = norm3([-0.5, -0.75, 0.62]);
const VIEW: P3 = [0, 0, 1];
export const HALF: P3 = norm3([LIGHT3[0] + VIEW[0], LIGHT3[1] + VIEW[1], LIGHT3[2] + VIEW[2]]);
export const KK_POWER = 14;

/** Coque du crâne pour une spécification : centre à hauteur de tempe, demi-axes = rayon du dôme, hauteur du dôme, profondeur égale à la demi-largeur (tête quasi sphérique : DÉDUIT). */
export const skullOf = (S: { readonly rD: number; readonly tSide: number; readonly domeTop: number }): Skull => ({ rD: S.rD, tc: S.tSide, b: Math.max(0.1, S.tSide - S.domeTop), rz: S.rD });
/** Point 3D de la coque au-dessus de (s, t) ; au-dessus de l'équateur : ellipsoïde ; en dessous : cylindre ; hors de la largeur de la tête (rideaux) : profondeur résiduelle. */
export function shell(k: Skull, s: number, t: number): P3 {
  const a = clamp(s / k.rD, -1, 1); const e = t < k.tc ? (t - k.tc) / k.b : 0; const zz = 1 - a * a - e * e; const z = k.rz * Math.sqrt(Math.max(0.01, zz));
  return [s, t, Math.abs(s) > k.rD ? Math.min(z, 0.12 * k.rz) : z];
}
/** Normale de la coque en (s, t). */
export function shellNormal(k: Skull, s: number, t: number): P3 {
  const p = shell(k, s, t); const e = t < k.tc ? (t - k.tc) / (k.b * k.b) : 0; return norm3([p[0] / (k.rD * k.rD), e, p[2] / (k.rz * k.rz)]);
}
export interface Shade { readonly nl: number; readonly kk: number }
/** Éclairage d'une mèche à la fraction u : Lambert de la coque sous la mèche, Kajiya-Kay de sa tangente 3D. */
export function shadeAt(k: Skull, cl: Clump, u: number): Shade {
  const e = 0.03; const p = at(cl, u); const a = at(cl, clamp(u - e, 0, 1)); const b = at(cl, clamp(u + e, 0, 1));
  const pa = shell(k, a[0], a[1]); const pb = shell(k, b[0], b[1]); const T = norm3([pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]]);
  const nl = dot3(shellNormal(k, p[0], p[1]), LIGHT3); const th = dot3(T, HALF); const sin = Math.sqrt(Math.max(0, 1 - th * th));
  return { nl, kk: sin ** KK_POWER * clamp((nl + 0.25) / 0.5, 0, 1) };
}
export interface ShadeProfile { readonly nl: readonly number[]; readonly kk: readonly number[] }
/** Profil d'éclairage échantillonné en n+1 points (u = i / n) : calculé UNE fois par mèche, partagé par le corps, le reflet et le modelé. */
export function shadeProfile(k: Skull, cl: Clump, n = 40): ShadeProfile { const nl: number[] = []; const kk: number[] = []; for (let i = 0; i <= n; i++) { const s = shadeAt(k, cl, i / n); nl.push(s.nl); kk.push(s.kk); } return { nl, kk }; }
const sampleAt = (a: readonly number[], u: number): number => { const f = clamp(u, 0, 1) * (a.length - 1); const i = Math.min(a.length - 2, Math.floor(f)); return (a[i] as number) + ((a[i + 1] as number) - (a[i] as number)) * (f - i); };
export const nlAt = (P: ShadeProfile, u: number): number => sampleAt(P.nl, u);
export const kkAt = (P: ShadeProfile, u: number): number => sampleAt(P.kk, u);
/** Position du reflet : maximum de Kajiya-Kay pondéré par la distribution MESURÉE de la position (`prior` ± `spread`, tutoriel 60 : 0,19-0,57), sur [0,12 ; 0,82] ; rend aussi la valeur du pic. */
export function highlightOf(P: ShadeProfile, prior: number, spread = 0.3): { readonly u: number; readonly peak: number } {
  let best = -1; let bu = prior; for (let i = 0; i <= 80; i++) { const u = 0.12 + (0.7 * i) / 80; const v = kkAt(P, u) * Math.exp(-(((u - prior) / spread) ** 2)); if (v > best) { best = v; bu = u; } }
  return { u: bu, peak: kkAt(P, bu) };
}
export type { P2 };
