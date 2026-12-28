import { clamp } from '../../../core/math';
import { pathBox } from '../../../core/pathbox';
import { el, urlRef } from '../../../core/svg';
import type { ResolvedAppearance } from '../../../appearance';
import { outlinePath, type FaceLandmarks, type Outline } from '../../../face';
import { faceIsCel } from '../../../face/head-style';
import type { ChinForms } from '../../../face/jaw/chin-forms';
import { direction2D, type LightVector } from '../../../lighting/light';
import { intensityFor } from '../../../lighting/rig';
import { gradientStop as stop } from '../../../materials';
import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import { closedD, ribbonD } from '../nose/sculpt/kit';
import { softKit } from '../soft';
import { chinShine, chinSigma, chinTones } from './tones';

/**
 * MENTON SCULPTÉ (calque peint SUR la peau, découpé au contour de la tête : rien ne déborde). `f` : formes internes, en repère de face (transformées
 * avec la bouche quand la tête tourne) ; `edge` : formes qui ÉPOUSENT le contour (dessous, lumière réfléchie), prises sur la silhouette posée et
 * rendues à part (`contour`, jamais transformées). Ordre : bajoue → volume de l'éminence → dessous du menton
 * → ombre de la lèvre → sillon mentolabial → plans carrés / arête pointue → fossette → sillon vertical → fente → fronce du mentonnier.
 * En `cel`, les plans ont des bords nets (aucun filtre) ; en lisse ils sont fondus. La PROJECTION se lit par l'écart de valeur (sommet éclairé,
 * dessous et sillon plus denses), jamais par une longueur ajoutée.
 */
export function renderSculptedChin(id: string, p: FaceParams, lm: FaceLandmarks, f: ChinForms, edge: ChinForms, skin: string, ra: ResolvedAppearance, L: LightVector, silhouette: Outline): { defs: string[]; markup: string[]; contour: string[]; clip: string | null } {
  const k = p.chin;
  const dir = direction2D(L);
  /** Force des reflets : lumière de la scène × ce que la carnation supporte. */
  const I = clamp(intensityFor(L, 'skin'), 0.3, 1.4) * chinShine(skin);
  const u = lm.W / 300;
  const cel = faceIsCel(p);
  const soft = (p.renderMode === 'anime' ? 0.15 : 1) * (1 - 0.7 * p.stylization.simplify);
  const detail = p.stylization.detail;
  /** En encre, le filtre seuille toute valeur sombre en noir plein : le menton n'y est dessiné qu'AU TRAIT (plis et fentes), sans aplat. */
  const ink = p.renderMode === 'ink';
  const t = chinTones(skin, ra);
  const kit = softKit(`${id}-chin-s`, lm.W, lm.H);
  const defs: string[] = [];
  /** Formes dans l'ordre de peinture, avec leur flou (`null` : bord net). */
  type Layer = readonly [sigma: number | null, markup: string, d: string];
  const contour: Layer[] = [];
  let out: Layer[] = [];
  const P = k.projection;
  /** Relief de l'éminence : coussinet et projection. */
  const relief = 0.05 + 1.35 * k.pad + 0.9 * (P - 0.5);
  const flatten = lm.jaw.tissue.sulcusFlatten;
  const blurred = (d: string, fill: string, opacity: number, sigma: number): Layer => [chinSigma(Math.max(0.3, sigma), u), el('path', { d, fill, 'fill-opacity': opacity }), d];
  // Les formes CONSÉCUTIVES de même netteté partagent un seul flou appliqué à leur groupe : le coût suit le nombre de groupes, pas de formes.
  const grouped = (layers: readonly Layer[]): string[] => {
    const groups: { sigma: number | null; items: string[]; ds: string[] }[] = [];
    for (const [sigma, item, d] of layers) {
      const last = groups[groups.length - 1];
      if (last && last.sigma === sigma) {
        last.items.push(item);
        last.ds.push(d);
      } else groups.push({ sigma, items: [item], ds: [d] });
    }
    // Région du flou : la boîte du seul contenu du groupe (la rastérisation est proportionnelle à l'aire filtrée).
    return groups.flatMap((g) => (g.sigma === null ? g.items : [el('g', { filter: kit.blur(g.sigma, pathBox(g.ds.join('')) ?? undefined) }, g.items)]));
  };

  const plane = (d: string, color: string, opacity: number, sigma: number): void => {
    if (ink) return;
    const o = Math.round(clamp(opacity, 0, 1) * 1000) / 1000;
    if (o < 0.015 || d === '') return;
    out.push(cel ? [null, el('path', { d, fill: color, 'fill-opacity': Math.round(o * 800) / 1000 }), d] : blurred(d, color, o, sigma * u * soft));
  };
  const line = (pts: readonly Vec[], width: number, color: string, opacity: number, sigma: number): void => plane(ribbonD(pts, width), color, opacity, sigma);
  const ellipse = (c: Vec, rx: number, ry: number, color: string, opacity: number, sigma: number): void => {
    const pts = Array.from({ length: 28 }, (_, i) => ({ x: c.x + rx * Math.cos((i / 28) * Math.PI * 2), y: c.y + ry * Math.sin((i / 28) * Math.PI * 2) }));
    plane(closedD(pts), color, opacity, sigma);
  };
  /** Trait d'encre : plein, fin, sans flou ; absent hors du mode encre. */
  const stroke = (pts: readonly Vec[], width: number, strength: number): void => {
    if (ink && strength > 0.05) out.push([null, el('path', { d: ribbonD(pts, width * u), fill: t.ink }), '']);
  };
  const shiftY = (pts: readonly Vec[], dy: number): Vec[] => pts.map((q) => ({ x: q.x, y: q.y + dy }));

  // Bajoue : sillon pré-jugal, d'autant plus marqué que le raccord latéral est rompu.
  const broken = 1 - k.lateralBlend;
  [f.prejowl.left, f.prejowl.right].forEach((side, i) => {
    const s = i === 0 ? -1 : 1;
    line(side, (4 + 7 * broken) * u, t.deep, (0.03 + 0.66 * broken ** 1.4) * detail * (cel ? 0.75 : 1), 1.8 + 3 * k.lateralBlend);
    if (!cel) line(side.map((q) => ({ x: q.x + s * (6 + 4 * broken) * u, y: q.y })), 7 * u, t.light, 0.42 * broken * I * detail, 2.6);
  });

  // Éminence : sphère aplatie, éclairée vers le haut et la lumière, ombre propre en bas et à l'opposé.
  const pad = closedD(f.pad);
  const { padC: c, padRx: rx, padRy: ry } = f;
  if (!cel && !ink) {
    const gid = `${id}-chin-mass`;
    const fx = clamp(0.5 + dir.x * 0.2, 0.2, 0.8);
    const fy = clamp(0.42 + dir.y * 0.2, 0.15, 0.8);
    const a = clamp(relief, 0.08, 1.5);
    defs.push(el('radialGradient', { id: gid, cx: 0.5, cy: 0.46, r: 0.56, fx, fy }, [stop(0, t.light, clamp(0.85 * a * I, 0, 1)), stop(0.45, t.light, clamp(0.28 * a, 0, 1)), stop(0.66, t.shade, 0.05), stop(0.9, t.shade, clamp(0.72 * a, 0, 1)), stop(1, t.shade, clamp(0.25 * a, 0, 1))]));
    out.push(blurred(pad, urlRef(gid), 1, (1.2 + 2.2 * k.lowerBlend) * u * soft));
  }
  // Bord bas et latéral de la houppe : le creux qui la détache quand elle est charnue.
  const rim = f.pad.filter((q) => q.y > c.y - ry * 0.15).sort((a, b) => a.x - b.x);
  line(rim.map((q) => ({ x: c.x + (q.x - c.x) * 1.08, y: c.y + (q.y - c.y) * 1.06 })), (5 + 5 * k.pad) * u, t.deep, 1.15 * Math.max(0, k.pad - 0.35) * detail, 1.8);
  // Plan supérieur de la houppe : le reflet qui dit « le menton avance ».
  ellipse({ x: c.x + dir.x * rx * 0.24, y: c.y - ry * 0.3 }, rx * (0.56 - 0.12 * P), ry * 0.32, t.light, (0.06 + 0.55 * P + 0.9 * (k.pad - 0.45)) * I, cel ? 0 : 3.2 - 1.6 * P);

  // Dessous du menton : le plan qui fuit la lumière ; lumière réfléchie au ras du contour.
  const inner = out;
  out = contour;
  plane(closedD(edge.under), t.deep, (0.24 + 0.56 * P + 0.12 * f.squareness + 0.16 * p.jaw.submental) * (cel ? 0.7 : 1), 0.8 + 3.2 * k.lowerBlend);
  if (!cel) line(edge.rimLine, 1.8 * u, t.light, 0.18 * I * (0.5 + P), 0.8);
  out = inner;

  // Ombre propre de la lèvre inférieure.
  line(f.sublip, (3 + 2.5 * p.mouth.lowerLip) * u, t.deep, (0.3 + 0.25 * P) * (1 - 0.5 * flatten) * (cel ? 0.55 : 1), 1.6);

  // Sillon mentolabial : profondeur = réglage × projection × (contraction) × ouverture ; netteté = transition supérieure.
  const depth = clamp(k.mentolabial * (1 - flatten) * (0.6 + 0.8 * P) + 0.3 * f.boss, 0, 1.2);
  const sharp = 1 - k.upperBlend;
  // En cel, le sillon est UN aplat effilé (pas de trait dense ni de rehaut en plus : ils se liraient comme une moustache sous la lèvre).
  line(f.sulcus, Math.min(f.h, 0.12 * lm.H) * (0.1 + 0.2 * depth + 0.08 * k.upperBlend) * (cel ? 0.55 : 1), t.deep, (0.06 + 0.9 * depth) * (0.75 + 0.45 * sharp) * (cel ? 0.7 : 1), 0.5 + 4 * k.upperBlend);
  if (!cel) {
    line(f.sulcus.slice(6, -6), (1.4 + 1.6 * depth) * u, t.ink, 0.9 * depth * sharp ** 1.5, 0.35);
    line(shiftY(f.sulcus.slice(4, -4), 0.15 * f.h), f.h * 0.1, t.light, 0.42 * depth * I, 1.4 + 1.5 * k.upperBlend);
  }

  // Menton carré : deux arêtes aux tubercules séparent le plan de face des plans latéraux.
  if (f.squareness > 0.05) {
    for (const [s, tb] of [[-1, f.tubercles[0]], [1, f.tubercles[1]]] as const) {
      line([{ x: tb.x + s * rx * 0.04, y: c.y - ry * 0.45 }, { x: tb.x + s * rx * 0.05, y: tb.y }, { x: tb.x - s * rx * 0.1, y: c.y + ry * 1.04 }], 5 * u, t.deep, 0.62 * f.squareness * detail, 1.3);
      if (!cel) ellipse({ x: tb.x - s * rx * 0.16, y: tb.y }, rx * 0.12, ry * 0.2, t.light, 0.45 * f.squareness * I, 1.6);
    }
    line([{ x: c.x - rx * 0.66, y: c.y + ry * 0.92 }, { x: c.x, y: c.y + ry * 1.0 }, { x: c.x + rx * 0.66, y: c.y + ry * 0.92 }], 3 * u, t.shade, 0.55 * f.squareness, 1.1);
  }
  // Menton pointu : arête médiane éclairée et deux plans latéraux qui convergent vers la pointe.
  if (f.pointedness > 0.05) {
    line([{ x: c.x, y: c.y - ry * 0.35 }, { x: c.x, y: c.y + ry * 0.35 }, { x: c.x, y: c.y + ry * 0.95 }], rx * 0.3, t.light, 0.55 * f.pointedness * I, 1.6);
    for (const s of [-1, 1]) line([{ x: c.x + s * rx * 0.95, y: c.y - ry * 0.3 }, { x: c.x + s * rx * 0.55, y: c.y + ry * 0.45 }, { x: c.x + s * rx * 0.08, y: c.y + ry * 1.1 }], 6 * u, t.shade, 0.6 * f.pointedness, 1.8);
  }

  // Fossette ronde (concave) : ombre douce en HAUT de la cuvette, bord bas qui reprend la lumière — jamais un trou.
  if (k.dimple > 0.02) {
    const d = f.dimple;
    ellipse({ x: d.c.x - dir.x * d.rx * 0.2, y: d.c.y - d.ry * 0.12 }, d.rx, d.ry, t.shade, 0.25 + 0.65 * k.dimple, 2);
    line([{ x: d.c.x - d.rx * 0.55, y: d.c.y - d.ry * 0.2 }, { x: d.c.x, y: d.c.y - d.ry * 0.5 }, { x: d.c.x + d.rx * 0.55, y: d.c.y - d.ry * 0.2 }], d.ry * 0.6, t.deep, 0.15 + 0.6 * k.dimple, 0.9);
    line([{ x: d.c.x - d.rx * 0.8, y: d.c.y + d.ry * 0.5 }, { x: d.c.x, y: d.c.y + d.ry * 0.95 }, { x: d.c.x + d.rx * 0.8, y: d.c.y + d.ry * 0.5 }], d.ry * 0.5, t.light, (0.15 + 0.45 * k.dimple) * I, 1);
  }
  // Sillon vertical : un creux long et fin, deux bords qui accrochent la lumière.
  if (k.groove > 0.02) {
    line(f.groove, (2 + 5.2 * k.groove) * u, t.deep, 0.25 + 0.68 * k.groove, 1.1);
    if (!cel) for (const s of [-1, 1]) line(f.groove.map((q) => ({ x: q.x + s * (3.5 + 2 * k.groove) * u, y: q.y })), 3.4 * u, t.light, 0.4 * k.groove * I, 1.3);
  }
  // Menton fendu : sillon profond jusqu'au bord, deux lobes distincts, chacun avec son reflet.
  if (k.symphysis === 'cleft') {
    if (!cel) for (const s of [-1, 1]) ellipse({ x: c.x + s * rx * 0.46 + dir.x * rx * 0.08, y: c.y + ry * 0.12 }, rx * 0.3, ry * 0.44, t.light, (0.08 + 0.32 * k.cleft) * I, 2.6);
    line(f.cleft, (4 + 9 * k.cleft) * u, t.deep, 0.2 + 0.6 * k.cleft, 1.6);
    line(f.cleft.slice(5), (1 + 2.4 * k.cleft) * u, t.ink, 0.15 + 0.7 * k.cleft, 0.4);
  }
  // Fronce du mentonnier (« peau d'orange ») : petites cuvettes en croissant, d'inclinaisons variées, ombre haute et bord éclairé.
  f.pits.forEach((pit, i) => {
    const o = f.boss * detail;
    const tilt = (((i * 5) % 7) - 3) * 0.12 * pit.r;
    const arc = (dy: number, w: number): Vec[] => [{ x: pit.c.x - pit.r * w, y: pit.c.y + dy - tilt }, { x: pit.c.x, y: pit.c.y + dy - pit.r * 0.36 }, { x: pit.c.x + pit.r * w, y: pit.c.y + dy + tilt }];
    line(arc(0, 1), pit.r * 0.55, t.deep, 0.12 + 0.38 * o, 0.8);
    line(arc(pit.r * 0.55, 0.8), pit.r * 0.45, t.light, 0.34 * o * I, 0.8);
  });
  stroke(f.sulcus.slice(8, -8), 1 + 2 * depth, depth);
  if (k.symphysis === 'cleft') stroke(f.cleft.slice(5), 1 + 2 * k.cleft, k.cleft);
  stroke(f.groove.slice(3, -3), 0.8 + 1.6 * k.groove, k.groove);
  stroke([{ x: f.dimple.c.x - f.dimple.rx, y: f.dimple.c.y - f.dimple.ry * 0.2 }, { x: f.dimple.c.x, y: f.dimple.c.y - f.dimple.ry * 0.6 }, { x: f.dimple.c.x + f.dimple.rx, y: f.dimple.c.y - f.dimple.ry * 0.2 }], 2.4, k.dimple);
  for (const pit of f.pits) stroke([{ x: pit.c.x - pit.r, y: pit.c.y }, { x: pit.c.x, y: pit.c.y - pit.r * 0.4 }, { x: pit.c.x + pit.r, y: pit.c.y }], 1, f.boss);

  const markup = grouped(out);
  const kept = grouped(contour);
  if (markup.length + kept.length === 0) return { defs: [], markup: [], contour: [], clip: null };
  const clip = `${id}-chin-clip`;
  defs.push(el('clipPath', { id: clip }, [el('path', { d: outlinePath(silhouette) })]));
  return { defs: [...kit.defs, ...defs], markup, contour: kept, clip };
}
