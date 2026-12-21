import { lighten } from '../../core/color';
import { mulberry32 } from '../../core/prng';
import { el } from '../../core/svg';
import type { z } from 'zod';
import type { IrisDetail as IrisDetailSchema } from '../../schema/eye-iris-pupil';
import { crescentRaw, irisLod } from '../../geometry/eye';
import { smoothClosed } from './helpers';
import { subPixel, type IrisFrame, type IrisPalette } from './iris-strands';

type Emb = NonNullable<z.infer<typeof IrisDetailSchema>['emblem']>;
type Pt = { x: number; y: number };
const TAU = Math.PI * 2;
const f2 = (n: number): string => (Math.round(n * 100) / 100).toString();

/** Graine dédiée des petites étoiles (flux `seed ^ EMBLEM_SALT`). */
export const EMBLEM_SALT = 0x4e3b1e49;

/** Rayon (fraction de l'iris) du disque solaire : `disc` remonté au bord de la pupille ; 0 = aucun. Source UNIQUE du rendu et de la vérification. */
export const emblemDisc = (o: Emb, rhoP: number): number => (o.disc > 0 ? Math.max(o.disc, rhoP + 0.03) : 0);
/** Rayon où naissent les rayons : `rayInner`, remonté au bord de la pupille (ou du disque solaire). */
export const emblemBase = (o: Emb, rhoP: number): number => { const d = emblemDisc(o, rhoP); return Math.max(o.rayInner, d > 0 ? d + 0.02 : rhoP + 0.04); };
/** Portée des rayons : au moins 0,1 au-delà de leur naissance. */
export const emblemReach = (o: Emb, rhoP: number): number => Math.min(0.97, Math.max(o.rayReach, emblemBase(o, rhoP) + 0.1));
/** Rayon extérieur du croissant : `moon` remonté pour que le cercle qui le creuse (`moonBite` × rayon) contienne la pupille, borné pour que le croissant tienne dans l'iris ; 0 = aucun. */
export const emblemMoon = (o: Emb, rhoP: number): number => (o.moon > 0 ? Math.min(0.97 / (1 + moonOffset(o)), Math.max(o.moon, (rhoP + 0.03) / o.moonBite)) : 0);
/** Distance (en rayons du croissant) entre le centre du grand cercle et celui du cercle qui le creuse : 0,40 pour `moonBite` 0,82 (croissant de la pupille). */
export const moonOffset = (o: Emb): number => 1 - o.moonBite + 0.22;

/** Contours des rayons (polygones fermés, repère de l'iris) : longs et droits (rangs pairs), courts et ondulés (rangs impairs, `wave`). */
export function emblemRays(f: IrisFrame, o: Emb, base: number, reach: number): { readonly angle: number; readonly long: boolean; readonly pts: Pt[] }[] {
  const out: { angle: number; long: boolean; pts: Pt[] }[] = []; const N = 10; const sector = TAU / Math.max(1, o.rays);
  for (let k = 0; k < o.rays; k++) {
    const a = -Math.PI / 2 + k * sector; const long = k % 2 === 0; const len = (reach - base) * (long ? 1 : 1 - o.alternate * 0.55);
    const hw = Math.min(sector * 0.42, (o.rayWidth * 0.5) / Math.max(base, 0.2)); const wob = long ? 0 : o.wave * sector * 0.3;
    const left: Pt[] = []; const right: Pt[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N; const rho = base + len * t; const sw = wob * Math.sin(TAU * t * 0.9); const w = hw * (1 - t) ** (long ? 0.9 : 1.1) * (1 + 0.25 * Math.sin(Math.PI * t)); left.push(f.at(rho, a + sw - w)); right.unshift(f.at(rho, a + sw + w)); }
    out.push({ angle: a, long, pts: [...left, ...right.slice(1)] });
  }
  return out;
}

/** Croissant (polygone fermé, repère de l'iris) : le cercle qui le creuse est concentrique au centre de l'iris, l'ouverture regarde `moonDeg`. Même croissant que la pupille (`crescentRaw`). */
export function emblemCrescent(f: IrisFrame, o: Emb, rhoP: number): Pt[] {
  const R = emblemMoon(o, rhoP); if (R <= 0) return [];
  const d = moonOffset(o); const t = (o.moonDeg * Math.PI) / 180; const c = Math.cos(t); const s = Math.sin(t);
  return crescentRaw(d, o.moonBite).map((p) => { const x = (p.x - d) * R; const y = p.y * R; return { x: f.c.x + (x * c - y * s) * f.rx, y: f.c.y + (x * s + y * c) * f.ry }; });
}

/** Petites étoiles à 4 branches : centres (graine dédiée) sur l'anneau 0,58–0,86, entre les rayons ; demi-longueur 0,05–0,09. */
export function emblemStars(f: IrisFrame, o: Emb, seed: number): { readonly c: Pt; readonly size: number; readonly pts: Pt[] }[] {
  const rnd = mulberry32((seed ^ EMBLEM_SALT) >>> 0); const out: { c: Pt; size: number; pts: Pt[] }[] = []; const phase = rnd() * TAU;
  for (let i = 0; i < o.stars; i++) {
    const a = phase + (i / o.stars) * TAU + (rnd() - 0.5) * 0.5; const rho = 0.58 + rnd() * 0.28; const size = 0.05 + rnd() * 0.04; const c = f.at(rho, a); const pts: Pt[] = [];
    for (let k = 0; k < 8; k++) { const ang = -Math.PI / 2 + (k * Math.PI) / 4; const r = k % 2 === 0 ? size : size * 0.3; pts.push({ x: c.x + Math.cos(ang) * r * f.rx, y: c.y + Math.sin(ang) * r * f.ry }); }
    out.push({ c, size, pts });
  }
  return out;
}

/**
 * EMBLÈME (passe 49, réf. 45 : iris-soleil / iris-lune) : rayons alternés (longs droits, courts ondulés) → disque solaire (anneau autour de la pupille) → croissant qui épouse la pupille → petites étoiles.
 * Tout naît au bord de la pupille et la suit (`rhoP`) ; rien ici ne dépend d'une référence.
 */
export function emblem(f: IrisFrame, pal: IrisPalette, o: Emb, rhoP: number, seed: number): string {
  const out: string[] = []; const minPx = irisLod(f.pxPerUnit === null ? null : 1).minAtomPx; const tint = o.rayTint ?? lighten(pal.light, 0.6); const moonTint = o.moonTint ?? lighten(pal.light, 0.75);
  const base = emblemBase(o, rhoP); const reach = emblemReach(o, rhoP);
  if (o.rays > 0 && !subPixel(f, o.rayWidth * f.rx * 0.5, minPx)) for (const r of emblemRays(f, o, base, reach)) out.push(el('path', { d: smoothClosed(r.pts), fill: tint, 'fill-opacity': o.opacity }));
  const rd = emblemDisc(o, rhoP);
  if (rd > 0) {
    out.push(el('ellipse', { cx: f.c.x, cy: f.c.y, rx: +(f.rx * rd).toFixed(3), ry: +(f.ry * rd).toFixed(3), fill: tint, 'fill-opacity': +(0.22 * o.opacity).toFixed(3) }));
    if (o.discRing > 0 && !subPixel(f, f.rx * 0.012, minPx)) out.push(el('ellipse', { cx: f.c.x, cy: f.c.y, rx: +(f.rx * rd).toFixed(3), ry: +(f.ry * rd).toFixed(3), fill: 'none', stroke: tint, 'stroke-width': +(f.rx * 0.014).toFixed(3), 'stroke-opacity': +(o.discRing * o.opacity).toFixed(3) }));
  }
  const moon = emblemCrescent(f, o, rhoP);
  if (moon.length && !subPixel(f, f.rx * emblemMoon(o, rhoP) * (1 - o.moonBite) * 0.5, minPx)) out.push(el('path', { d: smoothClosed(moon), fill: moonTint, 'fill-opacity': +Math.min(1, o.opacity + 0.1).toFixed(3) }));
  if (o.stars > 0 && !subPixel(f, f.rx * 0.05, minPx)) for (const s of emblemStars(f, o, seed)) out.push(el('path', { d: `M${s.pts.map((p) => `${f2(p.x)},${f2(p.y)}`).join('L')}Z`, fill: moonTint, 'fill-opacity': o.opacity }));
  return out.length ? el('g', {}, out) : '';
}
