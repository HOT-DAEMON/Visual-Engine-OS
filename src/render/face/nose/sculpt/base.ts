import { el } from '../../../../core/svg';
import type { Vec } from '../../../../geometry/eye/primitives';
import type { NoseAlaGeo } from '../../../../face';
import { clip01, closedD, inkStroke, mix, nostrilInk, ribbonD, spot, type SculptCtx } from './kit';
import { SIDE_GAIN, sideOf } from '../../../../face/nose/sides';

/**
 * BASE DU NEZ : plan du dessous, ailes (volume sans liseré fermé : sillon alaire à pleins et déliés + bord libre), narines à ouverture réelle,
 * columelle (dont la descente se lit à son propre contour) et philtrum.
 */
const sides = ['left', 'right'] as const;

export function sculptUnderside(c: SculptCtx): string[] {
  const { g, p } = c;
  const t = g.tip;
  const { left, right } = g.alae;
  const col = g.regions.columella;
  const open = Math.max(0, p.nose.tip.rotation) * 0.3 + Math.max(0, -p.nose.morph.tip.droop) * 0.28;
  const d = closedD([{ x: left.base.x, y: left.base.y }, { x: t.c.x - t.rx, y: t.c.y + t.ry * 0.3 }, { x: t.c.x, y: t.c.y + t.ry * 0.72 }, { x: t.c.x + t.rx, y: t.c.y + t.ry * 0.3 }, { x: right.base.x, y: right.base.y }, { x: col.half * 1.2, y: col.bottomY }, { x: -col.half * 1.2, y: col.bottomY }]);
  return [c.plane(d, c.shade, 0.08 + open + 0.38 * p.nose.base.depth, 1.8)];
}

function ala(c: SculptCtx, a: NoseAlaGeo, tag: 'left' | 'right'): string[] {
  const { p, dir, I } = c;
  const al = p.nose.alae;
  const gr = { ...p.nose.groove, depth: clip01(p.nose.groove.depth + SIDE_GAIN.groove * sideOf(p.nose, a.side).groove) };   // sillon propre à ce côté
  const out: string[] = [];
  // Le polygone gauche est le miroir parcouru à l'envers : on le remet dans l'ordre anatomique (jonction → crête → attache → seuil → columelle).
  const ordered = a.side === 1 ? [...a.poly] : [...a.poly].reverse();
  const mid = ordered.reduce((s, q) => ({ x: s.x + q.x / ordered.length, y: s.y + q.y / ordered.length }), { x: 0, y: 0 });
  const w = Math.abs(a.crest.x - mid.x) || 1;
  const h = Math.max(...ordered.map((q) => q.y)) - Math.min(...ordered.map((q) => q.y));
  const exposed = clip01(0.5 + 0.5 * a.side * dir.x);
  out.push(c.plane(closedD(ordered.map((q) => ({ x: q.x, y: Math.max(q.y, mid.y - h * 0.18) }))), c.shade, (0.08 + 0.34 * al.volume) * (1 - 0.55 * exposed), 1.4));
  out.push(spot(c, `ala-${tag}`, { x: mid.x + dir.x * w * 0.3 + a.side * w * 0.18, y: mid.y + dir.y * h * 0.16 }, w * (0.6 + 0.25 * al.volume), h * (0.26 + 0.14 * al.volume), c.glow, (0.06 + 0.42 * al.volume) * (0.3 + 0.7 * exposed) * I));
  // Sillon alaire : de la jonction (si `groove.length` est long) à l'attache ; profond = large et sombre ; adouci par le raccord à la joue.
  const edge = a.outerEdge;
  // Jamais depuis la jonction haute elle-même (indices 0–4) : le trait y dessinait un crochet au-dessus de l'aile.
  const from = 5 + Math.round((1 - gr.length) * (edge.length - 11));
  const line = [...edge.slice(from), ordered[20]!, ordered[22]!];
  out.push(inkStroke(c, line, 0.8 + 3.6 * gr.depth + 1.2 * al.thickness, (0.18 + 0.75 * gr.depth) * (1 - 0.3 * p.nose.junction.cheek), 0.68));
  // Bord libre (au-dessus de la narine) : sa force suit l'épaisseur de l'aile ; liseré clair à l'intérieur pour la chair du rebord.
  const rim = ordered.slice(19, 31);
  out.push(inkStroke(c, rim, 0.7 + 2.4 * al.thickness, 0.25 + 0.4 * al.thickness));
  out.push(inkStroke(c, rim.map((q) => ({ x: q.x, y: q.y - (1.2 + 3 * al.thickness) * c.u })), 0.8 + 2.4 * al.thickness, 0.5 * al.thickness * I, 0.5, c.glow));
  return out;
}

export const sculptAlae = (c: SculptCtx): string[] => sides.flatMap((s) => ala(c, c.g.alae[s], s));

export function sculptNostrils(c: SculptCtx): string[] {
  const { g, p, I, skin } = c;
  const out: string[] = [];
  const hole = nostrilInk(c.ra.shadow);
  const deep = mix(c.ra.shadow, '#000000', 0.9);
  const rim = p.nose.nostrils.rim;
  const seen = clip01(0.55 + 0.45 * (p.nose.nostrils.visibility ?? clip01(0.55 + 0.45 * p.nose.tip.rotation)) - 0.25 * Math.max(0, p.nose.morph.tip.droop));
  for (const s of sides) {
    const n = g.regions.nostrils[s];
    // Paroi interne (anneau intermédiaire) puis cavité : la narine a une profondeur, ce n'est pas un point noir.
    // `nostrils.opening` : la paroi interne s'élargit avec l'ouverture (la cavité sombre grandit, le rebord charnu recule).
    out.push(el('path', { d: closedD(n.outer), fill: mix(c.shade, hole, 0.35), 'fill-opacity': Math.round((0.35 + 0.45 * seen) * 1000) / 1000 }));
    out.push(el('path', { d: closedD(n.aperture), fill: hole, 'fill-opacity': Math.round(clip01(0.55 + 0.45 * seen) * 1000) / 1000 }));
    // Fond de la cavité, décalé vers le haut : le dégradé de profondeur évite l'aspect de pastille plate.
    const top = Math.min(...n.aperture.map((q) => q.y));
    const cx = n.aperture.reduce((s2, q) => s2 + q.x / n.aperture.length, 0);
    out.push(el('path', { d: closedD(n.aperture.map((q) => ({ x: cx + (q.x - cx) * 0.66, y: top + (q.y - top) * 0.62 }))), fill: deep, 'fill-opacity': Math.round(clip01(0.3 + 0.6 * seen) * 1000) / 1000 }));
    // Rebord charnu sous l'ouverture : ombre sous le bord et reflet au-dessus, largeur = `nostrils.rim`.
    const low = [...n.outer].sort((a, b) => b.y - a.y).slice(0, Math.floor(n.outer.length / 2)).sort((a, b) => a.x - b.x);
    out.push(inkStroke(c, low, 0.6 + 3.4 * rim, 0.55 * rim * I, 0.5, mix(skin, c.glow, 0.7)));
    out.push(inkStroke(c, low.map((q) => ({ x: q.x, y: q.y + (0.8 + 2.4 * rim) * c.u })), 0.8 + 2 * rim, 0.25 + 0.35 * rim));
  }
  return out;
}

export function sculptColumella(c: SculptCtx): string[] {
  const { g, I } = c;
  const t = g.tip;
  const col = g.regions.columella;
  const top = t.c.y + t.ry * 0.7;
  const body: Vec[] = [{ x: t.c.x * 0.6 - col.half * 0.72, y: top }, { x: t.c.x * 0.6 + col.half * 0.72, y: top }, { x: col.half * 1.05, y: col.bottomY }, { x: -col.half * 1.05, y: col.bottomY }];
  const under: Vec[] = [{ x: -col.half * 1.5, y: col.bottomY - 1.6 * c.u }, { x: -col.half * 0.6, y: col.bottomY + 0.6 * c.u }, { x: col.half * 0.6, y: col.bottomY + 0.6 * c.u }, { x: col.half * 1.5, y: col.bottomY - 1.6 * c.u }];
  return [col.bottomY > top ? c.plane(closedD(body), c.glow, 0.26 * I, 1.1) : '', inkStroke(c, under, 2.6, 0.62)];
}

export function sculptPhiltrum(c: SculptCtx): string[] {
  const { g, p, I } = c;
  const ph = g.regions.philtrum;
  const k = p.nose.philtrum;
  const out: string[] = [];
  const y0 = ph.groove[0]!.y, y1 = ph.groove[1]!.y;
  if (ph.lengthPx <= 1) return out;
  const halfW = Math.abs(ph.columns.right[ph.columns.right.length - 1]!.x);
  out.push(spot(c, 'ph', { x: 0, y: (y0 + y1) / 2 }, halfW * 0.85, (y1 - y0) * 0.58, c.shade, 0.85 * k.depth));
  for (const col of [ph.columns.left, ph.columns.right]) {
    // Crêtes visibles surtout près de la lèvre (plein au 3/4 du trait) et FONDUES : des traits nets formaient deux rails.
    out.push(c.plane(ribbonD(col, (1.2 + 3.6 * k.depth) * c.u, 0.78), c.shade, 0.42 * k.depth ** 1.6, 1.3));
    out.push(c.plane(ribbonD(col.map((q) => ({ x: q.x * 1.3, y: q.y })), (1 + 3 * k.depth) * c.u, 0.78), c.glow, 0.34 * k.depth ** 2 * I, 1.3));
  }
  // Rebord de la lèvre : net si `blend` est faible, effacé s'il est fort.
  const lip: Vec[] = [{ x: -halfW * 1.7, y: y1 + 1.5 * c.u }, { x: -halfW, y: y1 - 1.4 * c.u }, { x: 0, y: y1 + 0.8 * c.u }, { x: halfW, y: y1 - 1.4 * c.u }, { x: halfW * 1.7, y: y1 + 1.5 * c.u }];
  out.push(inkStroke(c, lip, 1 + 6 * (1 - k.blend), 0.95 * (1 - k.blend) * I, 0.5, c.glow));
  out.push(inkStroke(c, lip.map((q) => ({ x: q.x, y: q.y + 2.2 * c.u })), 1 + 4 * (1 - k.blend), 0.7 * (1 - k.blend), 0.5));
  return out;
}
