import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import type { MouthGeo } from '../../../../face/mouth';
import type { MouthExt } from '../../../../face/mouth/ext';
import { gradientStop as stop } from '../../../../materials';
import { resolveVis } from '../../../../face/mouth/ext';
import { lineD } from '../../soft';
import { blobEl, type StructureCtx } from '../kit';
import { renderCommissures, renderLips } from './lips';
import { resolveMaterial } from './material';
import { renderCavityLight } from './light';
import { renderOral } from './oral';
import { renderIsthmus } from './isthmus';
import { renderSaliva } from './saliva';
import { renderSurface } from './surface';
import { renderSculpt } from './sculpt';
import { renderTeethLight, renderTuck } from './teeth-light';
import { sculptGeo } from '../../../../face/mouth/ext';
import { renderTongueContact, renderTongueOut } from './tongue-out';
import { reprPlan } from './repr';
import { gumTone, renderTeeth } from './teeth';

/**
 * Bouche ÉTENDUE : même ordre de profondeur que le rendu historique (cavité → palais/langue → gencive → dents → lèvres → reflets → fermeture → commissures)
 * mais chaque étage lit la géométrie d'extension quand elle existe et retombe sur la forme historique sinon. Le rendu historique (`mouth.ts`) reste le
 * RÉFÉRENT NEUTRE : `renderStructure` ne vient ici que si `mouthExtActive(p)`. La géométrie et la représentation graphique sont deux couches : `reprPlan`
 * décide quoi dessiner (volume, aplats, traits) sans jamais modifier la géométrie.
 */
export function renderMouthExtended(c: StructureCtx, m: MouthGeo, skin: string, x: MouthExt): { defs: string[]; markup: string[] } {
  const { p, ra, I, u, detail, dir, kit } = c;
  const mat = resolveMaterial(p, skin);
  const lip = mat.base, dark = mix('#1a0709', ra.shadow, 0.15);
  const plan = reprPlan(c, m, x, lip, skin);
  // Contours des lèvres : ceux de l'anatomie détaillée (bord externe décalé) sinon ceux de `mouthGeometry`.
  const detailed = !!x.lips && p.mouth.lips.mode === 'detailed';
  const upperP = detailed ? x.lips!.shape.upper : m.upperLip, lowerP = detailed ? x.lips!.shape.lower : m.lowerLip;
  const defs: string[] = [], out: string[] = [];
  // Masséters : creux d'ombre en dedans, volume éclairé sur la saillie.
  if (x.masseter) for (const b of x.masseter.bulbs) {
    const s = Math.sign(b.c.x);
    // Flou proportionnel à la taille : un relief se FOND dans la peau, un flou faible dessinait deux ovales collés.
    out.push(blobEl(c, { ...b, c: { x: b.c.x - s * 0.9 * b.rx, y: b.c.y + 0.25 * b.ry } }, ra.shadow, 0.34 * x.masseter.strength, 0.55 * b.rx), blobEl(c, b, ra.light, 0.22 * x.masseter.strength, 0.6 * b.rx));
  }
  // Lumière de la cavité (2e passe) : ombre sur le menton d'abord (les lèvres la recouvrent), profondeur / occlusion / liseré aux étages voulus.
  const cl = renderCavityLight(c, m, x, lip);
  defs.push(...cl.defs);
  out.push(...cl.chin);
  // Cavité : sombre ; plus profonde (`cavity`) = plus noire ; le palais, la langue anatomiques ou historiques viennent dessus.
  if (m.cavity.length) out.push(el('path', { d: polyD(m.cavity), fill: mix(dark, '#5a1f28', 1 - p.mouth.cavity) }));
  out.push(...cl.floor);
  // Isthme du gosier : derrière la langue ; il remplace alors la petite luette du palais.
  if (x.isthmus) { const t = renderIsthmus(c, x.isthmus, m.cavity, dark); defs.push(...t.defs); out.push(...t.markup); }
  if (x.oral) { const o = renderOral(c, x.isthmus && x.oral.palate ? { ...x.oral, palate: { ...x.oral.palate, uvula: null } } : x.oral, dark); defs.push(...o.defs); out.push(...o.markup); if (x.oral.tongue?.contact) out.push(...renderTongueContact(c, x.oral.tongue.contact, dark)); }
  else if (m.tongue.length) out.push(el('path', { d: polyD(m.tongue), fill: mix('#c25c6a', dark, 0.25) }));
  out.push(...cl.depth);
  // Bande de gencive sous la lèvre relevée : même biotype que les festons des dents.
  if (m.gums.length) out.push(el('path', { d: polyD(m.gums), fill: gumTone(c) }));
  if (x.dentition) { const t = renderTeeth(c, x.dentition); defs.push(...t.defs); out.push(...t.gums, ...t.teeth); }
  else {
    const tg = `${c.id}-teeth`;
    defs.push(el('linearGradient', { id: tg, x1: 0, y1: 0, x2: 0, y2: 1 }, [stop(0, '#f6f1e7', 1), stop(1, mix('#f6f1e7', ra.shadow, 0.35), 1)]));
    if (m.upperTeeth.length) out.push(el('path', { d: polyD(m.upperTeeth), fill: urlRef(tg) }));
    if (m.lowerTeeth.length) out.push(el('path', { d: polyD(m.lowerTeeth), fill: mix('#efe9dd', ra.shadow, 0.3) }));
  }
  if (x.dentition) { const tl = renderTeethLight(c, x.dentition, p.mouth.oral.mode === 'anatomical' ? 0.5 + p.mouth.oral.tongue.lift : 0.4); defs.push(...tl.defs); out.push(...tl.out); }
  out.push(...cl.occlusion);
  // Lèvres : modelé volumétrique (dégradé vertical) ou aplats (`full`, `illustrative`) ou rien (modes à trait seul).
  const paintLip = (poly: typeof upperP, col: string, upper: boolean): void => {
    if (plan.flat) {
      const id = `${c.id}-x-flat-${upper ? 'up' : 'lo'}`;
      if (p.mouth.repr.mode === 'illustrative') { defs.push(el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, [stop(0, col, 1), stop(0.56, col, 1), stop(0.56, mix(col, ra.shadow, 0.35), 1), stop(1, mix(col, ra.shadow, 0.35), 1)])); out.push(el('path', { d: polyD(poly), fill: urlRef(id) })); }
      else out.push(el('path', { d: polyD(poly), fill: col }));
      return;
    }
    if (!plan.volume) return;
    const id = `${c.id}-x-lip-${upper ? 'up' : 'lo'}`;
    const shade = mix(col, ra.shadow, 0.45);
    defs.push(el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, upper ? [stop(0, mix(col, ra.light, 0.12), 1), stop(1, shade, 1)] : [stop(0, col, 1), stop(0.5, mix(col, ra.light, 0.35), 1), stop(1, shade, 1)]));
    out.push(el('path', { d: polyD(poly), fill: urlRef(id) }));
    if (mat.gradientTo && mat.gradientAmount > 0) {
      const gid = `${c.id}-x-pig-${upper ? 'up' : 'lo'}`, cc = mat.gradientCenter, a = mat.gradientAmount;
      const mid = mix(col, mat.gradientTo, a * Math.max(0, cc)), edge = mix(col, mat.gradientTo, a * Math.max(0, -cc) + (cc === 0 ? a * 0.5 : 0));
      defs.push(el('linearGradient', { id: gid, x1: 0, y1: 0, x2: 1, y2: 0 }, [stop(0, edge, 1), stop(0.5, mid, 1), stop(1, edge, 1)]));
      out.push(el('path', { d: polyD(poly), fill: urlRef(gid), 'fill-opacity': 0.75 }));
    }
  };
  paintLip(lowerP, mat.lower, false);
  paintLip(upperP, mat.upper, true);
  if (plan.volume || plan.flat) { const sf = renderSurface(c, [{ poly: lowerP, color: mat.lower, upper: false }, { poly: upperP, color: mat.upper, upper: true }], m.halfWidth); defs.push(...sf.defs); out.push(...sf.markup); }
  out.push(...cl.rim);
  const volumetric = plan.volume;
  if (volumetric && detailed) out.push(...renderLips(c, x.lips!, mat, dark));
  if (x.dentition) { const tk = renderTuck(c, x.dentition, lowerP); defs.push(...tk.defs); out.push(...tk.out); }
  const sg = volumetric ? sculptGeo(p, m, c.dir.x) : null;
  if (sg) { const sc = renderSculpt(c, sg, mat, upperP, lowerP); defs.push(...sc.defs); out.push(...sc.markup); }
  // Reflets : intensité = brillance, étalement = rugosité ; ils ne touchent JAMAIS à la couleur de base. Mat → presque rien ; très brillant → points concentrés + humidité.
  const o = mat.optics, gk = mat.legacy ? 1 : (0.15 + 1.5 * o.gloss) * (1 - 0.55 * o.rough);
  if (volumetric || plan.flat) {
    const lt = m.lowerLip[(m.closure.length - 1) / 2] as { x: number; y: number };
    const lipH = Math.max(1 * u, m.lowerLipBottomY - lt.y);
    const spread = mat.legacy ? 0.4 : 0.14 + 0.4 * o.rough + 0.1 * o.gloss;
    if (volumetric) {
      if (!sg) out.push(blobEl(c, { c: { x: lt.x + dir.x * 0.1 * m.halfWidth, y: lt.y + 0.4 * lipH }, rx: m.halfWidth * spread, ry: Math.max(0.6 * u, 0.2 * lipH * (1 - 0.3 * o.rough)), rotDeg: 0 }, '#ffffff', Math.min(0.85, 0.28 * gk * I * detail), (0.7 + 1.1 * o.rough) * u));
      for (const pk of [m.cupid.peakLeft, m.cupid.peakRight]) out.push(blobEl(c, { c: pk, rx: 3 * u, ry: 1.3 * u, rotDeg: 0 }, ra.light, Math.min(0.7, 0.3 * gk * I * p.mouth.cupid.depth * detail), 0.9 * u));
      out.push(blobEl(c, { c: m.cupid.tubercle, rx: 2.4 * u, ry: 1.1 * u, rotDeg: 0 }, ra.light, Math.min(0.7, 0.34 * gk * I * p.mouth.cupid.tubercle * detail), 0.8 * u));
      if (o.wet > 0.15 && !mat.legacy && !sg) for (const f of [-0.42, -0.08, 0.3]) out.push(el('ellipse', { cx: lt.x + f * m.halfWidth + dir.x * 0.05 * m.halfWidth, cy: lt.y + 0.55 * lipH, rx: (0.5 + 0.7 * (1 - o.rough)) * u, ry: 0.35 * u, fill: '#ffffff', 'fill-opacity': Math.min(0.9, 0.7 * o.wet * I) }));
      if (o.metal) for (const [poly, id] of [[lowerP, 'lo'], [upperP, 'up']] as const) { const g = `${c.id}-x-metal-${id}`; defs.push(el('linearGradient', { id: g, x1: 0, y1: 0, x2: 1, y2: 1 }, [stop(0, mix(lip, '#c9962b', 0.7), 1), stop(0.42, '#fff0b8', 1), stop(0.7, mix(lip, '#d8a63a', 0.6), 1), stop(1, mix(lip, '#7a5410', 0.6), 1)])); out.push(el('path', { d: polyD(poly), fill: urlRef(g), 'fill-opacity': 0.82 })); }
    }
    if (plan.flat && p.mouth.repr.mode === 'illustrative') out.push(el('ellipse', { cx: lt.x + dir.x * 0.12 * m.halfWidth, cy: lt.y + 0.38 * lipH, rx: 0.16 * m.halfWidth, ry: Math.max(0.7 * u, 0.1 * lipH), fill: '#ffffff', 'fill-opacity': 0.85 }));
  }
  if (mat.liner.color && volumetric) for (const poly of [upperP, lowerP]) out.push(kit.stroke(polyD(poly), mat.liner.color, (0.5 + 2.2 * mat.liner.width) * u, mat.liner.opacity, 0.35 * u));
  // Langue sortie : par-dessus la lèvre inférieure et ses reflets (elle les masque), avant les traits de la représentation.
  if (x.oral?.out) { const t = renderTongueOut(c, x.oral.out, dark, x.dentition ? x.dentition.upper.map((q) => q.poly) : m.upperTeeth.length ? [m.upperTeeth] : []); defs.push(...t.defs); out.push(...t.markup); }
  if (x.saliva) out.push(...renderSaliva(c, x.saliva, dark));
  // Traits de la représentation graphique, puis fermeture historique (si le mode ne la dessine pas), puis commissures.
  out.push(...plan.strokes);
  // Ligne de fermeture : épaisseur apparente (`aperture.lineWeight`, 0,5 = historique) et visibilité propre (`aperture.vis.ink`).
  const AV = resolveVis(p.mouth.aperture.vis);
  if (!plan.drawsClosure && !m.cavity.length && AV.present && AV.ink > 0) out.push(el('path', { d: lineD(m.closure), fill: 'none', stroke: mix(dark, lip, 0.35), 'stroke-width': (0.5 + p.mouth.aperture.lineWeight) * 1.4 * u, 'stroke-opacity': AV.ink === 1 && AV.amp === 1 ? undefined : Math.min(1, AV.ink * AV.amp), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  if (plan.drawsClosure && m.cavity.length) out.push(el('path', { d: polyD(m.cavity), fill: 'none', stroke: p.mouth.repr.lineColor ?? mix('#1a0709', lip, 0.3), 'stroke-width': (0.7 + 2 * p.mouth.repr.lineWeight) * u, 'stroke-linejoin': 'round' }));
  for (const k of [m.corners.left, m.corners.right]) out.push(blobEl(c, { c: { x: k.x + Math.sign(k.x) * 1.2 * u, y: k.y }, rx: 2.8 * u, ry: 2 * u, rotDeg: 0 }, dark, 0.3 * p.mouth.cornerFolds * detail, 1 * u));
  if (x.lips) out.push(...renderCommissures(c, x.lips, dark));
  return { defs, markup: out.filter((s) => s !== '') };
}
