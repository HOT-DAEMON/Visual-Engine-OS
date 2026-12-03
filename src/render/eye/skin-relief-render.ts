import { darken, lighten } from '../../core/color';
import { el } from '../../core/svg';
import { microLod, skinReliefMarks, type OpeningGeometry } from '../../geometry/eye';
import { direction2D, type LightVector } from '../../lighting/light';
import type { EyeSpec } from '../../schema';
import { P } from './helpers';

/**
 * EYE-07D (passe 28) — peinture du microrelief cutané périoculaire (géométrie : geometry/eye/skin-relief.ts).
 * Variation de normale lue par la lumière LOCALE de l'œil : un pore est un creux, donc sombre du côté de la source (il s'y enfonce) et frangé de clair du côté
 * opposé ; une ridule est un sillon : trait d'ombre doublé d'un liseré clair décalé vers la source. `bump` règle l'amplitude de ce couple lumière / ombre.
 * Dessiné HORS de l'ouverture (la peau), après les paupières ; sans effet sous le LOD `fine` ; `skinRelief: null` = peau lisse (aucun octet de plus).
 */
export interface SkinReliefRender { readonly outside: string[] }

export function renderSkinRelief(eye: EyeSpec, g: OpeningGeometry, localLight: LightVector, skin: string): SkinReliefRender {
  const outside: string[] = [];
  const sr = eye.microdetail?.skinRelief;
  if (!sr || !eye.microdetail) return { outside };
  const fine = microLod(eye.microdetail.lod.eyePixels).fine;
  const marks = skinReliefMarks(g, sr, eye.seed, fine);
  const dir = direction2D(localLight);
  const shade = darken(skin, 0.38); const lit = lighten(skin, 0.5);
  const amp = 0.35 + 0.65 * sr.bump;
  const pores: string[] = []; const poreLit: string[] = [];
  for (const p of marks.pores) {
    pores.push(el('circle', { cx: p.x + dir.x * p.r * 0.35, cy: p.y + dir.y * p.r * 0.35, r: p.r }));
    poreLit.push(el('circle', { cx: p.x - dir.x * p.r * 0.9, cy: p.y - dir.y * p.r * 0.9, r: p.r * 0.7 }));
  }
  if (pores.length) outside.push(el('g', { fill: shade, 'fill-opacity': +(0.3 * amp + 0.1).toFixed(3) }, pores), el('g', { fill: lit, 'fill-opacity': +(0.32 * amp).toFixed(3) }, poreLit));
  const furrows: string[] = []; const rims: string[] = [];
  for (const l of marks.lines) {
    const d = (o: number): string => `M${P({ x: l.a.x + dir.x * o, y: l.a.y + dir.y * o })}Q${P({ x: l.c.x + dir.x * o, y: l.c.y + dir.y * o })} ${P({ x: l.b.x + dir.x * o, y: l.b.y + dir.y * o })}`;
    furrows.push(el('path', { d: d(0), 'stroke-width': l.w }));
    rims.push(el('path', { d: d(l.w * 0.9), 'stroke-width': l.w * 0.7 }));
  }
  if (furrows.length) outside.push(el('g', { fill: 'none', stroke: shade, 'stroke-opacity': +(0.2 + 0.3 * amp).toFixed(3), 'stroke-linecap': 'round' }, furrows), el('g', { fill: 'none', stroke: lit, 'stroke-opacity': +(0.28 * amp).toFixed(3), 'stroke-linecap': 'round' }, rims));
  return { outside };
}
