import { mix } from '../../../../core/color';
import { el } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import { resolveVis, type LipAnatomy } from '../../../../face/mouth/ext';
import { lineD } from '../../soft';
import { blobEl, type StructureCtx } from '../kit';
import type { LipMaterial } from './material';
import { tensionEffects } from '../../../../face/mouth/ext/lips-plus';

/**
 * Anatomie des lèvres, peinte d'après `lipAnatomy` (aucune forme recalculée ici). Ordre : (1) bandes de roulement/affaissement, qui changent la silhouette ;
 * (2) modelé des régions et tubercule ; (3) bord du vermillon (trait + liseré clair) ; (4) raccord philtrum → arc ; (5) sillons ; (6) fente ;
 * (7) reliefs sous-labiaux (volume géométrique PUIS éclairage : bosse = ombre côté opposé à la lumière + reflet côté lumière).
 */
export function renderLips(c: StructureCtx, x: LipAnatomy, mat: LipMaterial, dark: string): string[] {
  const { p, ra, I, u, detail, dir, kit } = c;
  const L = p.mouth.lips, out: string[] = [];
  const v = (k: keyof typeof L.vis) => resolveVis(L.vis[k]);
  const lipShade = mix(mat.lower, ra.shadow, 0.45);
  const proj = 1 + 1.1 * L.projection;
  // (1) Muqueuse humide (lèvre retroussée) : bande le long de la ligne de fermeture. Les contours des lèvres (roulement, vermillon, affaissement) sont DÉJÀ ceux de `shape`.
  if (x.mucosa.length) out.push(kit.fill(polyD(x.mucosa), mix(mat.lower, '#e8808c', 0.45), 0.85, 0.5 * u));
  // Projection : lèvres projetées = ombre de contact sous la lèvre inférieure et sous le nez, modelé plus fort ; rentrées = modelé aplati et lèvres plus sombres.
  const mid = Math.floor(x.vermilion.lowerBorder.length / 2), span = Math.abs(x.vermilion.upperBorder[0]!.x) * 1.0;
  if (L.projection > 0.03) {
    out.push(blobEl(c, { c: { x: 0, y: x.vermilion.lowerBorder[mid]!.y + 1.6 * u }, rx: 0.5 * span, ry: 3.2 * u, rotDeg: 0 }, ra.shadow, Math.min(0.7, 0.62 * L.projection * detail), 1.6 * u));
    out.push(blobEl(c, { c: { x: 0, y: x.vermilion.upperBorder[mid]!.y - 1.4 * u }, rx: 0.4 * span, ry: 1.8 * u, rotDeg: 0 }, ra.shadow, Math.min(0.4, 0.3 * L.projection * detail), 1.2 * u));
  } else if (L.projection < -0.03) {
    for (const poly of [x.shape.upper, x.shape.lower]) out.push(kit.fill(polyD(poly), lipShade, Math.min(0.4, 0.3 * -L.projection * detail), 0.8 * u));
  }
  // (2) Régions : le centre porte la lumière (bombé), les latérales plongent vers les commissures ; modelé plus fort quand la lèvre est projetée.
  const R = v('regions');
  if (R.present && R.light > 0) {
    const a = 0.16 * I * detail * R.light * R.amp * proj;
    out.push(kit.fill(polyD(x.regions.upper.center), ra.light, Math.min(0.5, a * (0.5 + L.regions.center)), 1.1 * u));
    out.push(kit.fill(polyD(x.regions.lower.center), ra.light, Math.min(0.5, a * 0.55), 1.6 * u));
    for (const [poly, f] of [[x.regions.upper.left, L.regions.lateralLeft], [x.regions.upper.right, L.regions.lateralRight], [x.regions.lower.left, 0.5], [x.regions.lower.right, 0.5]] as const) out.push(kit.fill(polyD(poly), lipShade, Math.min(0.45, 0.2 * R.light * R.amp * detail * (1.2 - f * 0.6)), 1.2 * u));
    out.push(blobEl(c, x.tubercle, ra.light, Math.min(0.5, 0.32 * I * detail * R.light * R.amp * proj), 0.8 * u));
  }
  // (3) Bord du vermillon : trait fin + liseré clair juste à l'extérieur (jonction peau/vermillon).
  const B = v('vermilionBorder');
  if (B.present) {
    // Tension : bord plus net (contracté) ou plus flou (relâché). Visibilité propre de chaque contour (`finish.vis.upperContour` / `lowerContour`).
    const k = Math.min(1, L.vermilion.border * tensionEffects(L.tension).border);
    for (const [line, sgn] of [[x.vermilion.upperBorder, -1], [x.vermilion.lowerBorder, 1]] as const) {
      const Cv = sgn < 0 ? mat.contour.upper : mat.contour.lower, ink = B.ink * Cv.ink * (Cv.geo > 0 ? 1 : 0), lit = B.light * Cv.light * (Cv.geo > 0 ? 1 : 0), amp = B.amp * Cv.amp;
      if (ink > 0) out.push(kit.stroke(lineD(line), mix(dark, mat.lower, 0.35), (0.5 + 0.7 * k) * u, Math.min(0.7, 0.45 * k * ink * amp), 0.4 * u));
      if (lit > 0) out.push(kit.stroke(lineD(line.map((q) => ({ x: q.x, y: q.y + sgn * 0.9 * u }))), ra.light, 0.9 * u, Math.min(0.5, 0.3 * k * I * lit * amp * detail), 0.5 * u));
    }
  }
  // (4) Raccord philtrum → pics de l'arc : deux crêtes qui descendent des colonnes philtrales jusqu'aux pics.
  const Ph = v('philtral');
  if (Ph.present && Ph.light > 0) for (const l of [x.philtral.linkLeft, x.philtral.linkRight]) out.push(kit.stroke(lineD(l), ra.light, 1.1 * u, Math.min(0.45, 0.3 * I * Ph.light * Ph.amp * detail), 0.7 * u));
  // (5) Sillons verticaux.
  const F = v('furrows'), fd = Math.min(1, L.furrows.depth * tensionEffects(L.tension).furrowDepth);
  if (F.present) for (const f of [...x.furrows.upper, ...x.furrows.lower]) out.push(el('path', { d: lineD(f), fill: 'none', stroke: lipShade, 'stroke-width': Math.max(0.26, (0.25 + 0.35 * fd) * (0.6 + L.furrows.width)) * u, 'stroke-opacity': Math.min(0.7, 0.55 * fd * Math.max(F.ink, F.light * 0.6) * F.amp * detail), 'stroke-linecap': 'round' }));
  // (5b) Transition vers les commissures : le vermillon s'amincit et fusionne avec la peau (voile couleur peau, plus fort vers la commissure).
  const Tr = v('transition');
  if (x.transition && Tr.present && Tr.light > 0) for (const poly of [x.transition.left, x.transition.right]) if (poly.length > 3) out.push(kit.fill(polyD(poly), mix(mat.lower, mat.skin, 0.7), Math.min(0.8, 0.75 * L.transition * Tr.light * Tr.amp * detail), 1.6 * u));
  // (6) Lèvre fendue : fissure de la peau, échancrure de la lèvre (muqueuse sombre), cicatrice.
  if (x.cleft) {
    const Cv = v('cleft');
    out.push(kit.fill(polyD(x.cleft.fissure), mix(ra.shadow, dark, 0.3), Math.min(0.6, 0.38 * Cv.amp), 0.9 * u));
    out.push(el('path', { d: polyD(x.cleft.notch), fill: mix(dark, '#a84553', 0.45), 'fill-opacity': Math.min(0.95, 0.5 + 0.4 * Cv.geo) }));
    out.push(kit.stroke(lineD(x.cleft.scar), ra.light, 0.9 * u, Math.min(0.5, 0.45 * p.mouth.lips.cleft.scar * I * Cv.light * detail), 0.5 * u));
  }
  // (7) Reliefs sous-labiaux : sillon mentolabial, relief central, deux bosses indépendantes ; chaque bosse = ombre (côté opposé à la lumière) + reflet.
  const S = v('sublabial'), SL = L.sublabial;
  if (S.present) {
    if (S.ink > 0 || S.light > 0) out.push(kit.stroke(lineD(x.sublabial.sulcus), ra.shadow, (0.8 + 1.8 * SL.sulcus) * u, Math.min(0.6, 0.5 * SL.sulcus * Math.max(S.ink, S.light) * S.amp * detail), 1.1 * u));
    const vol = (b: { c: { x: number; y: number }; rx: number; ry: number; rotDeg: number }, w: number): void => {
      if (w <= 0.03 || S.light <= 0) return;
      out.push(blobEl(c, { ...b, c: { x: b.c.x - dir.x * 0.3 * b.rx, y: b.c.y + 0.35 * b.ry } }, ra.shadow, Math.min(0.4, 0.26 * w * S.light * S.amp * detail), 1.3 * u));
      out.push(blobEl(c, { ...b, c: { x: b.c.x + dir.x * 0.22 * b.rx, y: b.c.y - 0.2 * b.ry }, rx: b.rx * 0.7, ry: b.ry * 0.6 }, ra.light, Math.min(0.3, 0.2 * w * I * S.light * S.amp * detail), 1.1 * u));
    };
    vol(x.sublabial.center, SL.center);
    vol(x.sublabial.bumpLeft, SL.bumpLeft);
    vol(x.sublabial.bumpRight, SL.bumpRight);
  }
  return out.filter((s) => s !== '');
}

/** Relief des commissures : ombre de fermeture, fossette, plis courts, reflet de la lèvre au-dessus. Indépendant du mode des lèvres. */
export function renderCommissures(c: StructureCtx, x: LipAnatomy, dark: string): string[] {
  const { p, ra, I, u, detail, kit } = c;
  const C = p.mouth.commissure, V = resolveVis(p.mouth.lips.vis.commissure), out: string[] = [];
  if (!V.present) return out;
  for (const k of [x.commissures.left, x.commissures.right]) {
    out.push(blobEl(c, k.shadow, dark, Math.min(0.5, (0.1 + 0.32 * C.depth) * V.light * V.amp * detail), 1.3 * u));
    if (k.dimple) out.push(blobEl(c, k.dimple, dark, Math.min(0.55, 0.45 * C.dimple * V.light * V.amp * detail), 0.7 * u));
    for (const cr of k.creases) out.push(kit.stroke(lineD(cr), ra.shadow, 0.7 * u, Math.min(0.5, 0.4 * C.crease * Math.max(V.ink, 0.4) * V.amp * detail), 0.5 * u));
    out.push(blobEl(c, k.highlight, ra.light, Math.min(0.4, 0.22 * I * V.light * V.amp * detail), 0.8 * u));
  }
  return out.filter((s) => s !== '');
}
