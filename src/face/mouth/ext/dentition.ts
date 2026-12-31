import { mulberry32 } from '../../../core/prng';
import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import type { MouthDentition } from '../../../schema/face-mouth-ext';
import type { Poly } from '../../poly';
import type { MouthGeo } from '../types';
import type { ChipKind, ToothForm } from '../shared/anatomy';
import { FAMILIES, KIND_OF_SLOT, type FamilyProfile } from './dentition-families';
import type { Dentition, Tooth, ToothKind } from './types';

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const smooth = (t: number): number => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
function yAt(line: readonly Vec[], x: number): number {
  if (x <= (line[0] as Vec).x) return (line[0] as Vec).y;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1] as Vec, b = line[i] as Vec;
    if (x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(1e-9, b.x - a.x);
  }
  return (line[line.length - 1] as Vec).y;
}
/** Une bande de dents historique = [bord haut (n points), bord bas à l'envers (n points)] : on retrouve les deux bords. */
const edges = (band: Poly): { top: Vec[]; bot: Vec[] } => { const n = band.length / 2; return { top: band.slice(0, n), bot: band.slice(n).reverse() }; };
const SIZE_OF: Record<ToothKind, keyof MouthDentition['sizes']> = { central: 'central', lateral: 'lateral', canine: 'canine', premolar: 'premolar', molar: 'molar' };
/** Une couronne anatomique est plus haute que la bande historique (qui n'est qu'une indication de visibilité) : gain mesuré sur les rendus. */
const CROWN_GAIN = 1.7;
/** Les incisives inférieures sont plus étroites que les supérieures (rapport de Bolton simplifié). */
const LOWER_W: Record<ToothKind, number> = { central: 0.72, lateral: 0.78, canine: 0.9, premolar: 1, molar: 1 };

interface Crown { readonly poly: Poly; readonly neck: Vec[]; readonly edge: Vec[] }
/** Découpe du bord libre (part de la hauteur, vers le collet) à l'abscisse relative t ∈ [0, 1] : cassures « bord » et « encoche », Hutchinson, gémination. */
function edgeCut(t: number, form: ToothForm, chip: number, kind: ChipKind, side: 1 | -1): number {
  let cut = 0;
  if (chip > 0 && kind === 'edge') cut += chip * (0.22 + 0.1 * Math.sin(t * 17) * Math.sin(t * 7 + 1));
  if (chip > 0 && kind === 'notch') cut += chip * 0.45 * Math.max(0, 1 - Math.abs(t - 0.5 - 0.14 * side) / 0.26);
  if (form === 'notched') cut += 0.2 * Math.exp(-(((t - 0.5) / 0.2) ** 2));
  if (form === 'geminated') cut += 0.17 * Math.exp(-(((t - 0.5) / 0.08) ** 2));
  return cut;
}
/**
 * Couronne d'une dent, locale : cou en y = 0, bord libre en y = ±h (haut : +y vers le bas ; bas : −y). Profil : rétrécissement au collet, pointe `taper`,
 * arrondi des angles `corner` ; `chip` > 0 ébrèche l'angle du côté `side`.
 */
function crown(w: number, h: number, taper: number, corner: number, dir: 1 | -1, chip: number, side: 1 | -1, kind: ChipKind = 'corner', form: ToothForm = 'normal'): Crown {
  const STEPS = 10;
  const hw = (y: number): number => {
    const neck = 0.9 + 0.1 * smooth(y / 0.35);
    const tp = 1 - taper * y ** 1.15;
    const r = Math.max(0.001, corner * 0.5);
    const round = y > 1 - r ? Math.sqrt(Math.max(0, 1 - ((y - (1 - r)) / r) ** 2)) : 1;
    return (w / 2) * neck * tp * (1 + 0.06 * Math.sin(Math.PI * y)) * (1 - (1 - round) * (1 - 0.7 * taper));
  };
  const side_ = (s: 1 | -1): Vec[] => Array.from({ length: STEPS + 1 }, (_, k) => {
    const y = k / STEPS;
    let x = s * hw(y), yy = y * h;
    if (chip > 0 && kind === 'corner' && s === side) { const t = clamp((y - (1 - 0.45 * chip - 0.05)) / (0.45 * chip + 0.05), 0, 1); x *= 1 - 0.75 * chip * t; yy -= 0.38 * chip * h * t; }
    return { x, y: dir * yy };
  });
  const L = side_(-1), R = side_(1);
  // Bord libre échantillonné seulement s'il est découpé : sinon le contour reste celui d'origine, à l'octet près.
  const shaped = form === 'notched' || form === 'geminated' || (chip > 0 && kind !== 'corner');
  const a = L[STEPS]!, b = R[STEPS]!;
  const E = shaped ? Array.from({ length: 11 }, (_, i) => { const t = i / 10; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - dir * h * edgeCut(t, form, chip, kind, side) }; }) : [];
  return { poly: [...L, ...E, ...[...R].reverse()], neck: [L[0] as Vec, R[0] as Vec], edge: [...L.slice(8), ...E, ...R.slice(8).reverse()] };
}

/**
 * Dentition individuelle. Ancrage : les dents s'inscrivent dans les bandes HISTORIQUES (`upperTeeth`, `lowerTeeth`) et dans la cavité de `mouthGeometry` —
 * elles ne peuvent donc ni traverser les lèvres ni sortir de la cavité, et les multiplicateurs `teeth.upper/lower`, `gums` et l'expression gardent une seule source.
 * La hauteur d'une dent = hauteur de la bande × facteur de famille × `crownHeight`, bornée à sa part de la fente (52–72 % / 42 %) ; l'inférieure reste derrière la lèvre
 * (collet sous le bord de la lèvre) ; la supérieure ne descend pas plus bas que le bord libre de l'inférieure + le recouvrement (`overbite`).
 */
export function dentition(p: FaceParams, base: MouthGeo): Dentition | null {
  const D = p.mouth.dentition;
  if (D.mode !== 'individual' || !base.cavity.length || !base.upperTeeth.length) return null;
  const F: FamilyProfile = FAMILIES[D.family];
  const taper = D.taper ?? F.taper, corner = D.corner ?? F.corner, spacing = D.spacing ?? F.spacing, irr = D.irregularity ?? F.irregularity;
  const hm = base.halfWidth, N = base.closure.length;
  const upBand = edges(base.upperTeeth);
  const loBand = base.lowerTeeth.length ? edges(base.lowerTeeth) : null;
  const upperEdge = base.cavity.slice(0, N), lowerEdge = base.cavity.slice(N).reverse();
  const side = Math.max(1, Math.min(8, Math.floor(D.count / 2)));
  // Demi-largeur de l'ouverture VISIBLE (là où la fente dépasse 2,5 px) : l'arcade ne déborde pas d'une fente resserrée (`aperture.span`).
  const seen = upperEdge.flatMap((q, i) => ((lowerEdge[i] as Vec).y - q.y > 2.5 ? [Math.abs(q.x)] : []));
  const A = Math.min(0.84 * hm, 0.92 * Math.max(0, ...seen));
  const layout = (lower: boolean): { slot: number; kind: ToothKind; xc: number; w: number }[] => {
    const raw: { kind: ToothKind; w: number }[] = [];
    for (let k = 0; k < side; k++) {
      const kind = KIND_OF_SLOT[k] as ToothKind;
      const persp = 1 - (D.arch.form === 'tapered' ? 0.085 : D.arch.form === 'square' ? 0.012 : 0.045) * k;
      raw.push({ kind, w: hm * 0.34 * F.w[kind] * (0.65 + 0.7 * (D.sizes[SIZE_OF[kind]] as number)) * (0.7 + 0.6 * D.width) * persp * (lower ? (LOWER_W[kind] as number) : 1) });
    }
    const x0 = D.medianGap * 0.2 * raw[0]!.w;
    const place: { kind: ToothKind; x0: number; w: number }[] = [];
    let cursor = x0;
    for (const r of raw) {
      place.push({ kind: r.kind, x0: cursor, w: r.w });
      cursor += r.w + (spacing >= 0 ? spacing * 0.35 * r.w : spacing * 0.3 * r.w);
    }
    const reach = Math.max(...place.map((q) => q.x0 + q.w));
    // Largeur d'arcade : les dents s'écartent ou se resserrent, sans jamais dépasser l'ouverture visible.
    const s = Math.min(Math.min(1, A / reach) * (1 + 0.13 * D.arch.width), (0.98 * Math.max(0, ...seen)) / reach);
    return place.flatMap((q, k) => [-1, 1].map((sg) => ({ slot: sg * (k + 1), kind: q.kind, xc: sg * s * (q.x0 + q.w / 2), w: q.w * s })));
  };
  const jitter = (seed: number, lower: boolean) => {
    const r = mulberry32((seed ^ (lower ? 0x9e3779b9 : 0)) >>> 0);
    return () => (r() - 0.5) * 2;
  };
  const build = (lower: boolean): Tooth[] => {
    const band = lower ? loBand : upBand;
    if (!band) return [];
    const rnd = jitter(D.seed, lower);
    const iA = clamp(irr * (lower ? 0.6 : 1) + (lower ? D.lowerIrregularity : 0), 0, 1);
    const out: Tooth[] = [];
    for (const t of layout(lower)) {
      if (D.missing.includes(t.slot)) { rnd(); rnd(); rnd(); rnd(); continue; }
      const j = { dx: rnd(), dy: rnd(), rot: rnd(), sw: rnd() };
      // Surcharge propre à cette dent (arcade visée) : largeur, hauteur, décalage, inclinaison, rotation axiale, forme.
      const ov = D.teeth.find((o) => o.slot === t.slot && (o.arch === 'both' || o.arch === (lower ? 'lower' : 'upper')));
      const turnK = 1 - 0.35 * Math.abs(ov?.turn ?? 0);
      const form = ov?.form ?? 'normal', brk = D.broken.find((b) => b.slot === t.slot), stain = Math.max(D.stain, ov?.stain ?? 0);
      const w = Math.max(0.6, (form === 'geminated' ? 1.38 : form === 'peg' ? 0.7 : 1) * t.w * (spacing <= 0.05 ? 1.04 : 1) * (1 + 0.14 * iA * j.sw) * (1 + 0.4 * (ov?.width ?? 0)) * turnK);
      let xc = t.xc + 0.16 * iA * t.w * j.dx + (ov ? ov.shift * 0.5 * t.w + (ov.turn ?? 0) * 0.12 * t.w : 0);
      if (ov && Math.abs(xc) + w / 2 > 1.02 * A) xc = Math.sign(xc) * Math.max(0, 1.02 * A - w / 2); // la dent surchargée reste dans l'ouverture visible
      const bTop = yAt(band.top, xc), bBot = yAt(band.bot, xc);
      const bandH = Math.max(0, bBot - bTop);
      if (bandH < 0.35) continue;
      const gap = Math.max(0, yAt(lowerEdge, xc) - yAt(upperEdge, xc));
      const hRaw = bandH * CROWN_GAIN * (F.h[t.kind] as number) * (0.6 + 0.8 * D.crownHeight) * (lower ? 0.9 : 1) * (1 + 0.2 * iA * j.dy) * (1 + 0.45 * (ov?.height ?? 0));
      // Partage de la fente entre les deux arcades : la supérieure en prend 52 % (+ jusqu'à 20 % de recouvrement), l'inférieure 42 % au plus (jamais de croisement).
      if (gap < 2) continue; // pas de dent là où la fente est plus fine que 2 px : elle serait écrasée à hauteur nulle
      const h = Math.min(hRaw, (lower ? 0.42 : 0.52 + 0.2 * D.overbite) * gap);
      const dir: 1 | -1 = lower ? -1 : 1;
      // Fracture : déclarée dans `broken` (amplitude, nature) ou sur la dent (`teeth[].chipKind` précise la nature).
      const side1: 1 | -1 = t.slot > 0 ? 1 : -1, kind = ov && ov.chipKind !== 'corner' ? ov.chipKind : (brk?.kind ?? 'corner');
      // Usure : la couronne perd de la hauteur et ses angles s'équarrissent.
      const wear = ov?.wear ?? 0, hw = h * (1 - 0.16 * wear);
      const c = crown(w, hw, form === 'peg' ? Math.max(0.78, ov?.taper ?? taper) : (ov?.taper ?? taper) * (1 - 0.8 * wear), (form === 'peg' ? 0.45 : (ov?.corner ?? corner)) * (1 - wear), dir, brk?.amount ?? 0, side1, kind, form);
      // Chaque couronne suit la pente LOCALE de la ligne gingivale (l'arcade épouse la courbe de la bouche : sans cela, dans un sourire, les dents latérales seraient cisaillées).
      const line = lower ? band.bot : band.top, d = Math.max(0.5, w / 2);
      const follow = Math.atan2(yAt(line, xc + d) - yAt(line, xc - d), 2 * d) * 0.85;
      const rot = follow + (D.tilt * 8 * Math.sign(t.slot) * (Math.abs(t.slot) / side) + 16 * iA * j.rot + (ov ? ov.tilt + 10 * ov.turn : 0)) * (Math.PI / 180);
      const nx = lower ? bBot : bTop;
      const place = (q: Vec): Vec => ({ x: xc + q.x * Math.cos(rot) - q.y * Math.sin(rot), y: nx + q.x * Math.sin(rot) + q.y * Math.cos(rot) });
      // Confinement : chaque sommet reste dans l'intervalle vertical de la cavité à son abscisse (marge 0,25 px) — ni sur la lèvre, ni à travers l'arcade opposée.
      const fit = (q: Vec): Vec => { const a = yAt(upperEdge, q.x) + 0.25, b = yAt(lowerEdge, q.x) - 0.25; return { x: q.x, y: b > a ? clamp(q.y, a, b) : (a + b) / 2 }; };
      // Gencive de la dent : arc au-dessus du collet (festoon) dont les extrémités (papilles) descendent entre les dents.
      // Festons : asymétrie des papilles, irrégularité propre à la dent, gonflement inflammatoire, récession (générale + propre à la dent).
      const G = D.gumline, jit = Math.sin(t.slot * 7.3 + D.seed % 17);
      const sd = (0.04 + 0.26 * G.scallop) * h * (0.4 + G.papilla) * (1 + 0.45 * G.papillaAsym * Math.sign(t.slot)) * (1 + 0.45 * G.irregularity * jit) * (1 + 0.45 * G.inflammation), gh = (0.1 + 0.5 * G.height) * h;
      const back = h * (0.2 * Math.min(1, G.recession + (ov?.recession ?? 0)) - 0.07 * G.irregularity * Math.max(0, jit));
      const gum: Poly = [-1, -0.5, 0, 0.5, 1].map((s) => place({ x: s * w * 0.54, y: dir * (sd * s * s - back) })).concat([1, 0.4, -0.4, -1].map((s) => place({ x: s * w * 0.54, y: -dir * (gh + Math.max(0, back)) })));
      const root: Poly | null = back > 0.02 * h ? [...[-1, -0.5, 0, 0.5, 1].map((s) => place({ x: s * w * 0.36, y: dir * (0.09 * h - 0.04 * h * s * s) })), ...[1, 0, -1].map((s) => place({ x: s * w * 0.3, y: -dir * back }))] : null;
      const line2 = (pts: readonly Vec[]): Vec[] => pts.map((q) => fit(place(q)));
      const crack = ov && ov.crack > 0 ? line2(Array.from({ length: 7 }, (_, i) => { const v = 1 - ov.crack * (i / 6); return { x: w * (0.14 * side1 + 0.1 * (v - 0.6) + (i % 2 ? 0.05 : -0.03)), y: dir * h * v * 0.97 }; })) : null;
      const groove = form === 'geminated' ? line2([{ x: 0, y: dir * h * 0.08 }, { x: 0, y: dir * h * 0.86 }]) : null;
      const relief = ov && ov.relief > 0 ? [-0.17, 0.17].map((x) => line2([{ x: x * w, y: dir * hw * 0.3 }, { x: x * w * 1.08, y: dir * hw * (0.55 + 0.32 * ov.relief) }])) : [];
      out.push({ form, crack, groove, stain, relief, color: ov?.color ?? null, translucency: ov?.translucency ?? null, root: root ? (root.map(fit) as Poly) : null, slot: t.slot, kind: t.kind, poly: c.poly.map((q) => fit(place(q))), neck: c.neck.map((q) => fit(place(q))), edge: c.edge.map((q) => fit(place(q))), c: place({ x: 0, y: dir * h / 2 }), widthPx: w, heightPx: h, tiltDeg: (rot * 180) / Math.PI, broken: brk?.amount ?? 0, yellow: ov?.yellowing ?? null, gum });
    }
    // Recouvrement : le bord libre d'une dent supérieure ne descend pas sous celui de l'inférieure voisine, plus l'`overbite`.
    return out;
  };
  const lower = build(true);
  const upper = build(false).map((t) => {
    const nearest = lower.reduce<Tooth | null>((b, q) => (!b || Math.abs(q.c.x - t.c.x) < Math.abs(b.c.x - t.c.x) ? q : b), null);
    if (!nearest || Math.abs(nearest.c.x - t.c.x) > t.widthPx) return t;
    const lowTop = Math.min(...nearest.poly.map((q) => q.y));
    const maxBottom = lowTop + D.overbite * 0.5 * nearest.heightPx;
    const bottom = Math.max(...t.poly.map((q) => q.y));
    if (bottom <= maxBottom) return t;
    const top = Math.min(...t.poly.map((q) => q.y));
    const k = clamp((maxBottom - top) / Math.max(1e-6, bottom - top), 0.2, 1);
    const sq = (q: Vec): Vec => ({ x: q.x, y: top + (q.y - top) * k });
    return { ...t, poly: t.poly.map(sq), edge: t.edge.map(sq), heightPx: t.heightPx * k, c: sq(t.c) };
  });
  // Arcades qui ne se croisent pas (défaut connu de la famille `irregular`) : une couronne supérieure s'arrête au collet de l'inférieure voisine.
  const uncrossed = upper.map((t) => {
    const q = lower.find((l) => Math.abs(l.c.x - t.c.x) < 0.6 * t.widthPx);
    if (!q) return t;
    const limit = q.neck.reduce((a, v) => a + v.y, 0) / q.neck.length + hm / 90;
    if (Math.max(...t.poly.map((v) => v.y)) <= limit) return t;
    const sq = (v: Vec): Vec => (v.y <= limit ? v : { x: v.x, y: limit });
    return { ...t, poly: t.poly.map(sq), edge: t.edge.map(sq), c: sq(t.c) };
  });
  const span = Math.max(0, ...[...upper, ...lower].map((t) => Math.abs(t.c.x) + t.widthPx / 2));
  return { family: D.family, upper: uncrossed, lower, missingSlots: [...D.missing], spanPx: span };
}
