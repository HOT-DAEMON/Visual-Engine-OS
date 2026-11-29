import type { ResolvedAppearance } from '../../appearance';
import type { FaceLandmarks } from '../../face';
import { posedFace, type PosedFace } from '../../face/pose';
import { FACE01 } from '../ribbon-verify';
import { GRAY_PALETTE, RIBBON_STYLE, ribbonInner, type RibbonInner, type RibbonPalette, type ToneMask } from '../ribbon-scene';
import { solidPath, toCell, type RibbonProfile } from '../ribbon';
import type { HairRepresentation, RefMap, ReprAnchor } from './types';

/**
 * RESTITUTION de la couche fidèle dans le moteur principal : les MÊMES chemins (`ribbonInner`, un seul constructeur) posés par une similitude (`<g transform>`), peints avec la palette des cheveux.
 * Rien n'est recalculé : même nombre de rubans, mêmes anneaux (donc mêmes trous), mêmes niveaux de gris — seule la couleur change (gris mesuré → teinte des cheveux).
 */
export const GRAY_LO = 30; export const GRAY_HI = 240;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** Plage de tons des cheveux utilisée par la palette : la bande la plus claire de la référence est un reflet doux (`TONE_HI`), pas la couleur de la lumière pleine ; l'encre est l'ombre propre des cheveux (`TONE_INK`). */
export const TONE_HI = 0.35; export const TONE_LO = -0.8; export const TONE_INK = -1;
/** Gris mesuré (0-255) → ton continu des cheveux : 30 = ombre (`TONE_LO`), 240 = reflet doux (`TONE_HI`). L'ordre des niveaux est conservé (monotone) ; l'encre reste dans la famille de la couleur (aucun noir pur sous des cheveux clairs). */
export function hairPalette(ra: ResolvedAppearance): RibbonPalette {
  return { ink: ra.tone(TONE_INK), gray: (g) => ra.tone(TONE_LO + (TONE_HI - TONE_LO) * clamp01((g - GRAY_LO) / (GRAY_HI - GRAY_LO))) };
}

/**
 * Repère de la référence → repère du moteur principal : unité = 2 × (menton − yeux) (même convention que `measure-cuts.py`), origine = centre de l'œil PROCHE.
 * Tête de face : `lm.orbit` ; tête POSÉE : le nœud posé de l'œil proche (`posed.nodes`) — l'œil se déplace à l'écran avec le lacet, la référence doit le suivre (sinon décalage ≈ la course de l'œil).
 */
export function refMapFromFace(P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks, posed: PosedFace | null = null): RefMap {
  const k = (2 * (lm.chinY - lm.eyeY)) / P.frame.unit; const o = anchor.eye === 'imageRight' ? lm.orbit.right : lm.orbit.left;
  const n = posed?.nodes.get(anchor.eye === 'imageRight' ? 'eyeR' : 'eyeL'); const cx = n ? n.x : o.cx; const cy = n ? n.y : o.cy;
  return { k, tx: cx - k * P.frame.ox, ty: cy - k * P.frame.oy };
}

/** Distance œil proche → contour lointain du visage dans la RÉFÉRENCE (fraction de la hauteur de tête, positive) : `faceContourU` du profil (repère mesuré), à défaut celui de la cellule 01. */
export const refContourU = (P: RibbonProfile): number => Math.abs((P.landmarks ?? FACE01).faceContourU);

/** Même distance sur la tête POSÉE du moteur principal : œil proche (nœud posé) → contour lointain du crâne à la ligne des yeux, divisée par l'unité de la référence mise à l'échelle. */
export function posedContourU(P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks, posed: PosedFace): number {
  const k = (2 * (lm.chinY - lm.eyeY)) / P.frame.unit; const n = posed.nodes.get(anchor.eye === 'imageRight' ? 'eyeR' : 'eyeL'); if (!n) return NaN;
  const far = anchor.eye === 'imageRight' ? -posed.skullHalf(lm.eyeY) : posed.skullHalf(lm.eyeY);
  return Math.abs(n.x - far) / (k * P.frame.unit);
}
/** Écart (fraction de la hauteur de tête) entre la tête posée et la référence : 0 = même cadrage œil → contour. */
export const contourGap = (P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks, posed: PosedFace): number => posedContourU(P, anchor, lm, posed) - refContourU(P);

/**
 * Lacet (degrés, convention `FaceHeadPose.yawDeg`) qui rapproche le plus la tête du moteur principal de la référence, cherché par pas de 0,5° du côté de l'œil proche (œil proche à droite de l'image ⇒ visage tourné
 * vers la gauche ⇒ lacet négatif). Rend aussi l'écart résiduel : un écart > `contourTolU` veut dire qu'AUCUN lacet ne convient à cette tête (proportions trop différentes de la référence).
 */
export function fitYaw(P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks): { yawDeg: number; gap: number } {
  const sign = anchor.eye === 'imageRight' ? -1 : 1; let best = { yawDeg: 0, gap: Infinity };
  for (let a = 0; a <= 75; a += 0.5) { const y = sign * a; const g = contourGap(P, anchor, lm, posedFace(lm, y)); if (Math.abs(g) < Math.abs(best.gap)) best = { yawDeg: y, gap: g }; }
  return best;
}

export interface RestituteOpts {
  /** `bands` : couche fidèle au pixel (porte aussi les traits du visage) ; `ribbons` : structure ; `auto` : bandes si le profil en a. */
  readonly layers?: 'auto' | 'bands' | 'ribbons';
  /** `hair` : rôle cheveux seulement, sans œil de référence (le moteur principal dessine le visage) ; `all` : profil entier (planche de référence). */
  readonly scope?: 'hair' | 'all';
  /** Masque des bandes de ton sur le visage (`toneExclusion`), actif par défaut en portée `hair` ; `false` seulement pour les artefacts « avant ». */
  readonly maskTones?: boolean;
}

/** Vue de rendu d'un profil : en portée `hair`, ni rubans/masses de visage ou d'œil, ni œil de référence (objet dérivé, le profil n'est pas modifié). */
export function scopedProfile(P: RibbonProfile, scope: 'hair' | 'all'): RibbonProfile {
  return scope === 'all' ? P : { ...P, eyeSlot: undefined, ribbons: P.ribbons.filter((r) => r.role === 'hair'), solids: P.solids.filter((s) => s.role === 'hair') };
}
/**
 * Masque des bandes de ton en portée `hair` : les tons de la référence portent aussi l'ombrage du VISAGE (joue, lèvre, dessous de frange) ; sur le visage du moteur principal ils se liraient comme des taches.
 * On exclut donc (noir) les masses de rôle `face` et les zones protégées du profil (yeux, nez, bouche) : mêmes règles que `iso-verify.ts` (« les cheveux ne recouvrent pas le visage »).
 */
export function toneExclusion(P: RibbonProfile, id: string): ToneMask {
  const face = P.solids.filter((s) => s.role === 'face' || s.role === 'eye').map((s) => solidPath(s, P.frame)).join(' ');
  const boxes = (P.protect ?? []).map((z) => { const a = toCell(P.frame, z.box[0], z.box[1]); const b = toCell(P.frame, z.box[2], z.box[3]); return `<rect x="${f3(a.x)}" y="${f3(a.y)}" width="${f3(b.x - a.x)}" height="${f3(b.y - a.y)}" fill="#000"/>`; }).join('');
  return { id, defs: `<mask id="${id}" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="8000" height="8000"><rect x="-4000" y="-4000" width="8000" height="8000" fill="#fff"/>${face ? `<path d="${face}" fill="#000"/>` : ''}${boxes}</mask>` };
}
const f3 = (v: number): string => (Math.round(v * 1000) / 1000).toString();

export function restituteInner(rep: HairRepresentation, pal: RibbonPalette, o: RestituteOpts = {}, maskId = 'tm'): RibbonInner {
  if (!rep.faithful) return { defs: '', body: '' };
  const scope = o.scope ?? 'hair';
  return ribbonInner(scopedProfile(rep.faithful, scope), RIBBON_STYLE, pal, scope === 'all' ? new Set(['hair', 'face']) : new Set(['hair']), o.layers ?? 'ribbons', scope === 'hair' && o.maskTones !== false ? toneExclusion(rep.faithful, maskId) : undefined);
}

const f = (v: number): string => (Math.round(v * 1000) / 1000).toString();
/** Groupe SVG posé dans le repère du moteur principal ; identifiants de dégradé préfixés (plusieurs visages dans une scène). */
export function restituteGroup(rep: HairRepresentation, map: RefMap, pal: RibbonPalette, prefix: string, o: RestituteOpts = {}): { defs: string[]; markup: string } {
  const i = restituteInner(rep, pal, o, `${prefix}-tm`); const pre = (s: string): string => s.replace(/id="rg/g, `id="${prefix}-rg`).replace(/url\(#rg/g, `url(#${prefix}-rg`);
  return { defs: i.defs ? [pre(i.defs)] : [], markup: `<g data-repr="${rep.id}" transform="matrix(${f(map.k)} 0 0 ${f(map.k)} ${f(map.tx)} ${f(map.ty)})">${pre(i.body)}</g>` };
}

/** Scène autonome (planche de référence, tests) : papier + couche fidèle à l'échelle `px`. Palette grise par défaut = même rendu que `ribbonScene`. */
export function restituteScene(rep: HairRepresentation, view: { w: number; h: number; px: number }, o: RestituteOpts & { pal?: RibbonPalette; paper?: string } = {}): string {
  const g = restituteGroup(rep, { k: view.px, tx: 0, ty: 0 }, o.pal ?? GRAY_PALETTE(RIBBON_STYLE.ink), 'sc', { scope: 'all', layers: 'auto', ...o });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view.w * view.px} ${view.h * view.px}" width="${view.w * view.px}" height="${view.h * view.px}"><defs>${g.defs.join('')}</defs><rect width="100%" height="100%" fill="${o.paper ?? RIBBON_STYLE.paper}"/>${g.markup}</svg>`;
}
