import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import type { SculptGeo } from '../../../../face/mouth/ext';
import type { Poly } from '../../../../face/poly';
import { blobEl, type StructureCtx } from '../kit';
import type { LipMaterial } from './material';

/**
 * Peint les reflets sculptés (`sculptGeo`), le noyau, les plans et le liseré. TOUT est rogné par la forme finale des lèvres (clipPath) : aucun reflet ne
 * déborde sur la peau. Netteté (`sharpness`) → flou du bord ; force = `strength` × brillance du fini (un fini mat ne produit presque rien).
 * Ordre : plans (modelé de base) → noyau → reflets (du plus large au plus fin) ; les reflets sont les derniers calques de la lèvre.
 */
export function renderSculpt(c: StructureCtx, g: SculptGeo, mat: LipMaterial, upperP: Poly, lowerP: Poly): { defs: string[]; markup: string[] } {
  const { p, ra, I, u, detail, kit } = c, S = p.mouth.finish.sculpt, o = mat.optics;
  const defs: string[] = [], out: string[] = [], id = `${c.id}-sc`;
  defs.push(el('clipPath', { id: `${id}-clip` }, [el('path', { d: polyD(upperP) }), el('path', { d: polyD(lowerP) })]));
  defs.push(el('clipPath', { id: `${id}-clipU` }, [el('path', { d: polyD(upperP) })]), el('clipPath', { id: `${id}-clipL` }, [el('path', { d: polyD(lowerP) })]));
  const gl = Math.min(1, o.gloss), f = Math.min(1, gl * 1.25) ** 1.2, sigma = (1.25 - 1.05 * S.specular.sharpness) * 0.8 * u * (1 + 1.6 * o.rough);
  // Force : non linéaire en brillance (mat ≈ 0, satiné = voile doux, brillant = reflets quasi blancs, comme les références mesurées) ; clamp de la lumière pour que l'éclairage ne les éteigne pas.
  const strength = S.specular.strength * (0.04 + 1.1 * f) * (1 - 0.4 * o.rough) * Math.min(1.1, Math.max(0.8, I)) * (0.7 + 0.3 * detail);
  // Plans : la lèvre supérieure (face vers le bas) s'assombrit ; la lèvre inférieure reçoit la lumière (réf. 03, 17).
  if (S.planes > 0.02) {
    out.push(el('g', { 'clip-path': urlRef(`${id}-clipU`) }, [kit.fill(polyD(upperP), mix(mat.upper, ra.shadow, 0.55), Math.min(0.5, 0.42 * S.planes), 1.2 * u)]));
    const crest = g.glints.find((q) => q.kind === 'crest' && q.lip === 'lower'), xs = lowerP.map((q) => q.x), half = (Math.max(...xs) - Math.min(...xs)) / 2;
    if (crest) out.push(el('g', { 'clip-path': urlRef(`${id}-clipL`) }, [blobEl(c, { c: { x: crest.c.x, y: crest.c.y + 0.1 * g.lipH }, rx: 0.5 * half, ry: 0.42 * g.lipH, rotDeg: 0 }, mix(mat.lower, '#ff8a96', 0.3), Math.min(0.4, 0.34 * S.planes * I), 1.3 * u)]));
  }
  // Noyau : couleur plus profonde de part et d'autre de la fermeture (volume qui plonge vers la bouche).
  if (g.core && S.core > 0.02) {
    out.push(el('g', { 'clip-path': urlRef(`${id}-clip`) }, [
      kit.fill(polyD(g.core.upper), mix(mat.upper, '#2a0610', 0.55), Math.min(0.6, 0.5 * S.core), 1.1 * u),
      kit.fill(polyD(g.core.lower), mix(mat.lower, '#3a0a16', 0.5), Math.min(0.5, 0.36 * S.core), 1.2 * u),
    ]));
  }
  // Reflets : larges d'abord (crêtes, arcs), fins ensuite (fenêtres, étincelles, liseré).
  const order = ['crest', 'arc', 'rim', 'window', 'sparkle'] as const, hi: string[] = [];
  for (const k of order) for (const gl2 of g.glints) {
    if (gl2.kind !== k) continue;
    const base = gl2.kind === 'sparkle' ? 1 : gl2.kind === 'window' ? 1 : gl2.kind === 'rim' ? 0.7 : 0.88;
    const a = gl2.kind === 'rim' ? Math.min(0.55, 0.6 * gl2.weight * (0.4 + gl)) : Math.min(0.97, 1.3 * base * strength * gl2.weight * (1 + 0.5 * o.wet));
    if (a < 0.02) continue;
    hi.push(kit.fill(polyD(gl2.poly), gl2.lip === 'upper' ? mix('#ffffff', mat.upper, 0.12) : '#ffffff', a, (gl2.kind === 'crest' && S.specular.kind === 'soft') || gl2.kind === 'arc' ? sigma * 1.4 : sigma * (gl2.kind === 'crest' ? 0.8 : 1)));
  }
  if (hi.length) out.push(el('g', { 'clip-path': urlRef(`${id}-clip`) }, hi));
  return { defs, markup: out.filter((s) => s !== '') };
}
