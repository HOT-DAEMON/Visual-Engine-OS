import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import type { Dentition } from '../../../../face/mouth/ext';
import { resolveVis } from '../../../../face/mouth/ext';
import { lineD } from '../../soft';
import type { Poly } from '../../../../face/poly';
import type { StructureCtx } from '../kit';
import { cavityLightFactors } from './light';

/**
 * Lumière DANS les dents (4e passe) : (1) `bounce` = réflexion rouge de la langue / muqueuse sur le bord libre des couronnes (la couleur vient de l'intérieur de la
 * bouche : plus la langue est haute, plus le bord rougit) ; (2) `enamel` = translucidité à contre-jour : l'émail laisse passer la lumière (bord libre chaud et clair,
 * couronne éclaircie), d'autant plus que la lumière est rasante ou que `backlit` la simule. Chaque dent est rognée par SA couronne : rien ne déborde.
 * Peint après les dents et avant l'occlusion (l'ombre portée des lèvres reste par-dessus).
 */
export function renderTeethLight(c: StructureCtx, d: Dentition, tongueUp: number): { defs: string[]; out: string[] } {
  const { p, u, detail, I } = c, CL = p.mouth.cavityLight, defs: string[] = [], out: string[] = [];
  if (CL.mode !== 'on' || (CL.bounce <= 0.02 && CL.enamel <= 0.02)) return { defs, out };
  const V = resolveVis(CL.vis.rim), Vd = resolveVis(p.mouth.dentition.vis);
  if (!V.present || !Vd.present) return { defs, out };
  const F = cavityLightFactors(c), glow = CL.enamel * Math.max(F.grazing * CL.translucency, CL.backlit) * V.light * V.amp * detail;
  const red = '#d0485a', warm = '#ffd9a0';
  for (const lower of [true, false]) for (const t of lower ? d.lower : d.upper) {
    const id = `${c.id}-tl-${lower ? 'l' : 'u'}${t.slot}`, g: string[] = [];
    defs.push(el('clipPath', { id }, [el('path', { d: polyD(t.poly) })]));
    // Bord libre rougi : trait épais flou le long du bord libre (la bande du tiers libre), plus fort pour la langue haute et les dents inférieures (au contact de la langue).
    if (CL.bounce > 0.02) g.push(el('path', { d: lineD(t.edge), fill: 'none', stroke: red, 'stroke-width': Math.min(4.6, Math.max(0.8 * u, 0.34 * t.heightPx)), 'stroke-opacity': Math.min(0.5, 0.42 * CL.bounce * (0.55 + 0.45 * tongueUp) * (lower ? 1 : 0.75) * detail * Vd.light), 'stroke-linecap': 'round', filter: c.kit.blur(0.5 * u, { x: t.c.x - t.widthPx, y: t.c.y - t.heightPx, w: 2 * t.widthPx, h: 2 * t.heightPx }) }));
    if (glow > 0.02) {
      g.push(el('path', { d: polyD(t.poly), fill: mix('#f6f1e7', warm, 0.5), 'fill-opacity': Math.min(0.4, 0.3 * glow * I) }));
      g.push(el('path', { d: lineD(t.edge), fill: 'none', stroke: warm, 'stroke-width': Math.min(4.6, Math.max(0.7 * u, 0.2 * t.heightPx)), 'stroke-opacity': Math.min(0.75, 0.6 * glow), 'stroke-linecap': 'round' }));
    }
    if (g.length) out.push(el('g', { 'clip-path': urlRef(id) }, g));
  }
  return { defs, out };
}

/**
 * `dentition.tuck` (FV) : les couronnes supérieures sont REPEINTES par-dessus la lèvre inférieure, descendues d'une fraction de leur hauteur, rognées par la lèvre
 * inférieure (elles ne sortent pas de la bouche), avec l'ombre de contact des dents sur la lèvre (le bord libre appuie sur le vermillon). Neutre à 0 : aucun balisage.
 */
export function renderTuck(c: StructureCtx, d: Dentition, lowerP: Poly): { defs: string[]; out: string[] } {
  const T = c.p.mouth.dentition.tuck, defs: string[] = [], out: string[] = [];
  if (T <= 0.02 || !d.upper.length) return { defs, out };
  const id = `${c.id}-tuck`, drop = T * 0.5 * Math.max(...d.upper.map((t) => t.heightPx)), tg: string[] = [];
  defs.push(el('clipPath', { id }, [el('path', { d: polyD(lowerP) })]));
  for (const t of d.upper) {
    const sh = t.poly.map((q) => ({ x: q.x, y: q.y + drop }));
    tg.push(el('path', { d: polyD(sh.map((q) => ({ x: q.x, y: q.y + 0.18 * drop }))), fill: '#3a0a16', 'fill-opacity': 0.28 * T, filter: c.kit.blur(0.7 * c.u, { x: t.c.x - t.widthPx, y: t.c.y, w: 2 * t.widthPx, h: t.heightPx + 2 * drop }) }));
    tg.push(el('path', { d: polyD(sh), fill: mix('#f6f1e7', c.ra.shadow, 0.12), stroke: mix('#f6f1e7', c.ra.shadow, 0.55), 'stroke-width': 0.5 * c.u, 'stroke-linejoin': 'round' }));
  }
  out.push(el('g', { 'clip-path': urlRef(id) }, tg));
  return { defs, out };
}
