import { mix, type RGB } from '../color';
import { dirToCam, project, toCam, v3 } from '../math';
import { PART } from '../mesh';
import type { GBuf } from '../raster';
import type { HeadTurnSpec, V3, View } from '../types';
import { noseVolume } from './mesh';
import { clamp } from './prims';
import { skinZ } from './relations';
import { sulcusEnd, sulcusPath } from './sulcus';

/**
 * PLI AILE-JOUE DESSINÉ (`docs/NOSE-P2-RELATIONS.md`) : un trait d'animateur, pas une teinte par pixel. La courbe du sillon (`sulcus.ts`, celle que la
 * géométrie creuse) est relevée SUR la surface de l'aile, projetée par la caméra, puis encrée avec ses pleins et ses déliés.
 * Test de profondeur TOLÉRANT : le pied de l'aile est noyé dans la joue (de trois-quarts la joue le recouvre de quelques millièmes) ; un animateur
 * trace quand même la virgule entière. Ce qui est caché par le nez lui-même (aile lointaine) reste caché.
 */
export interface CreaseDot { readonly p: V3; readonly n: V3; /** Demi-largeur du trait (U). */ readonly half: number }

/** Profondeur (U) dont le trait peut être enfoui sous la peau et rester tracé. */
export const CREASE_BURIED = 0.032;
/** Cosinus (normale · regard) sous lequel la surface tourne le dos. La visibilité est tranchée par la profondeur : la borne n'écarte que l'envers franc (au creux du pli la normale est légèrement fuyante). */
const FACING_MIN = -0.35;
/** Retrait du trait vers le centre de l'aile, en profondeur et en hauteur. */
const INSET_Z = 0.7, INSET_Y = 0.86;
/** Sous-échantillons par segment de la courbe du sillon : des disques qui se recouvrent font une ligne continue. */
const SUB = 10;

const CACHE = new WeakMap<object, readonly (readonly CreaseDot[])[]>();

/** Points du pli sur la surface, une liste par aile, du pied (dans la joue) vers la pointe. */
export function creaseDots(spec: HeadTurnSpec): readonly (readonly CreaseDot[])[] {
  const built = noseVolume(spec), seen = CACHE.get(built);
  if (seen) return seen;
  const D = spec.nose.regions!.volume!, { sdf: S, anchors: A } = built.field, end = sulcusEnd(D.grooveLength);
  // le PLEIN du trait dit la masse de l'aile (convention d'animateur) : aile charnue = pli gras, aile fine = délié (`alae.thickness`, 0,5 = neutre)
  const thick = 0.55 + 0.9 * D.alarThickness;
  const out = D.grooves.every((d) => d <= 0) ? [] : A.folds.map((g, side) => {
    const depth = D.grooves[side]!, w = (0.0019 + 0.0013 * D.groove) * thick * Math.max(0, 1 + 1.5 * (depth - D.groove));   // le trait suit nettement SON sillon
    if (depth <= 0) return [];
    const path = sulcusPath(g), n = path.length - 1, dots: CreaseDot[] = [];
    for (let i = 0; i <= n * SUB; i++) {
      const u = i / (n * SUB) / end;
      if (u >= 1) break;
      const j = Math.min(n - 1, Math.floor(i / SUB)), t = i / SUB - j, pz = path[j]![0] + (path[j + 1]![0] - path[j]![0]) * t, py = path[j]![1] + (path[j + 1]![1] - path[j]![1]) * t;
      // le trait se pose SUR l'aile, juste en dedans du creux : au fond du sillon il disparaît sous le bombé dès le trois-quarts
      const z = g.c.z + (pz - g.c.z) * INSET_Z, y = g.c.y + (py - g.c.y) * INSET_Y;
      // relevé sur la surface : on entre depuis l'extérieur de l'aile vers le plan médian
      let x = g.c.x + g.side * 2 * g.ex, hit = false;
      const stop = A.tip.x + g.side * 0.3 * A.tipHalf, step = 0.004 * g.side;
      while ((x - stop) * g.side > 0) {
        if (S(x, y, z) < 0) { let lo = x, hi = x + step; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (S(m, y, z) < 0) lo = m; else hi = m; } x = (lo + hi) / 2; hit = true; break; }
        x -= step;
      }
      if (!hit) continue;
      const h = 0.004, gx = S(x + h, y, z) - S(x - h, y, z), gy = S(x, y + h, z) - S(x, y - h, z), gz = S(x, y, z + h) - S(x, y, z - h), m = Math.hypot(gx, gy, gz) || 1;
      dots.push({ p: v3(x, y, z), n: v3(gx / m, gy / m, gz / m), half: w * (0.3 + 0.9 * Math.sin(Math.PI * u) ** 0.7) });
    }
    return dots;
  });
  CACHE.set(built, out);
  return out;
}

/**
 * PLI LOBULE-AILE (`docs/NOSE-P2-RELATIONS-2.md`) : la facette qui sépare la boule de la pointe de l'aile. Un arc posé sur la peau, au bord du lobule,
 * dont la longueur et le plein suivent `tip.alarBlend` : 0 = pli franc, 0,5 = simple amorce, 1 = pointe et aile fondues (aucun trait).
 * Points de passage (avancée du bord du lobule vers le bord externe de l'aile 0 → 1, hauteur en demi-hauteurs de lobule) : choix de dessin, non mesurés sur des sujets.
 * L'écart se compte entre le lobule et l'aile RÉELS : compté en largeurs de lobule seul, le trait d'une grosse pointe doublait le contour de l'aile.
 */
const FACET: readonly (readonly [number, number])[] = [[0.06, -0.44], [0.19, -0.18], [0.24, 0.12], [0.18, 0.44]];
/** Force sous laquelle aucun trait n'est posé ; part de l'arc tracée à force presque nulle. */
export const FACET_MIN = 0.12, FACET_SHORT = 0.4;
/**
 * Le pli n'est dessiné que sur une pointe qui lui laisse la place, jugé sur image : sous `FACET_TIP_MIN` (demi-largeur de lobule, U) le reflet occupe la boule et le trait la rongeait ;
 * sous `FACET_OUTER_MIN` (bord externe de l'aile ÷ demi-largeur de lobule : pointe bulbeuse) le pli franc disparaissait là où le pli doux se voyait.
 */
export const FACET_TIP_MIN = 0.019, FACET_OUTER_MIN = 2.4;
/** Pincement à partir duquel l'attache est dessinée : en dessous, le relief seul (un trait sur chaque nez à peine pincé les uniformisait). */
export const PINCH_DRAWN = 0.25;
export function facetStrength(spec: HeadTurnSpec): number {
  const A = noseVolume(spec).field.anchors, wing = A.wings[0]!, outer = Math.abs(wing.c.x - A.tip.x) + wing.ex, D = spec.nose.regions!.volume!;
  if (A.tipHalf < FACET_TIP_MIN || outer < FACET_OUTER_MIN * A.tipHalf) return 0;
  // une attache pincée (`domes.pinch`) renforce ce trait, sur les seules pointes qui peuvent le porter ; ailleurs la morsure d'ombre (`cel.ts`) la dit
  const asked = D.pinch > PINCH_DRAWN ? 0.3 + 0.7 * D.pinch : 0;
  return Math.max(asked, clamp((1 - D.links.blend) / 2, 0, 1));
}

/** Saut de profondeur (U) entre deux points voisins au-delà duquel le relevé a quitté la boule. */
const CLIFF = 0.002;
/** Écart à la peau (U) toléré pour le trait lissé (sous la borne de la règle `vol.nose.facet-on-skin`). */
const SKIN_HOLD = 0.0022;
/** Le plus long tronçon dont les voisins restent liés. */
export function longestStretch<T>(items: readonly T[], linked: (a: T, b: T) => boolean): readonly T[] {
  let from = 0, best: readonly [number, number] = [0, 0];
  for (let i = 1; i <= items.length; i++) if (i === items.length || !linked(items[i - 1]!, items[i]!)) { if (i - from > best[1] - best[0]) best = [from, i]; from = i; }
  return items.slice(best[0], best[1]);
}
/** Valeurs ajustées par la parabole des moindres carrés (abscisse = rang). */
export function parabola(v: readonly number[]): number[] {
  const n = v.length;
  if (n < 4) return [...v];
  const t = v.map((_, i) => (2 * i) / (n - 1) - 1), sum = (f: (i: number) => number): number => t.reduce((a, _, i) => a + f(i), 0);
  // abscisses symétriques : les moments impairs sont nuls, le système se résout directement
  const s2 = sum((i) => t[i]! ** 2), s4 = sum((i) => t[i]! ** 4), y0 = sum((i) => v[i]!), y1 = sum((i) => t[i]! * v[i]!), y2 = sum((i) => t[i]! ** 2 * v[i]!);
  const c = (n * y2 - s2 * y0) / (n * s4 - s2 * s2), a = (y0 - c * s2) / n, b = y1 / s2;
  return t.map((x) => a + b * x + c * x * x);
}

const FACETS = new WeakMap<object, { sig: number; out: readonly (readonly CreaseDot[])[] }>();
export function facetDots(spec: HeadTurnSpec): readonly (readonly CreaseDot[])[] {
  const built = noseVolume(spec), k = facetStrength(spec), seen = FACETS.get(built);
  if (seen && seen.sig === k) return seen.out;
  const { sdf: S, anchors: A, face } = built.field, T = A.tip, span = FACET_SHORT + (1 - FACET_SHORT) * k, w = (0.0011 + 0.0014 * k);
  const out = k < FACET_MIN ? [] : ([-1, 1] as const).map((side) => {
    const dots: CreaseDot[] = [], n = (FACET.length - 1) * SUB * 2, ala = A.wings[side < 0 ? 0 : 1]!, reach = Math.max(0, Math.abs(ala.c.x - T.x) + ala.ex - A.tipHalf);
    for (let i = 0; i <= n; i++) {
      const u = i / n, v = 0.5 + (u - 0.5) * span, f = v * (FACET.length - 1), j = Math.min(FACET.length - 2, Math.floor(f)), t = f - j;
      const at = (q: number): readonly [number, number] => FACET[clamp(q, 0, FACET.length - 1)]!;
      const cr = (c: 0 | 1): number => { const p0 = at(j - 1)[c], p1 = at(j)[c], p2 = at(j + 1)[c], p3 = at(j + 2)[c]; return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
      const x = T.x + side * (A.tipHalf + reach * cr(0)), y = T.y + A.tipRy * cr(1), z = skinZ(S, x, y, face(x, y), T.z + 0.02);
      if (z === null) continue;
      const h = 0.003, gx = S(x + h, y, z) - S(x - h, y, z), gy = S(x, y + h, z) - S(x, y - h, z), gz = S(x, y, z + h) - S(x, y, z - h), m = Math.hypot(gx, gy, gz) || 1;
      dots.push({ p: v3(x, y, z), n: v3(gx / m, gy / m, gz / m), half: 0 });
    }
    // un trait d'animateur est UN arc : la profondeur relevée ondule avec chaque relief (le trait sortait en « S » de trois quarts), on lui ajuste une parabole
    // il s'arrête d'abord au bord d'un creux : sous la boule, le relevé tombait de 0,08 U et la courbe ajustée passait dans le vide (`vol.nose.facet-on-skin`)
    const firm = longestStretch(dots, (a, b) => Math.abs(a.p.z - b.p.z) <= CLIFF), z = parabola(firm.map((d) => d.p.z));
    // sur un grand nez la peau ondule en S, qu'une parabole ne suit pas : les seuls points qui s'en écartent reviennent vers le relevé (couper là raccourcissait le trait de moitié)
    return firm.map((d, i) => {
      let at = z[i]!;
      for (let pass = 0; pass < 4 && Math.abs(S(d.p.x, d.p.y, at)) > SKIN_HOLD; pass++) at = (at + d.p.z) / 2;
      return { ...d, p: v3(d.p.x, d.p.y, at), half: w * (0.25 + 0.85 * Math.sin((Math.PI * (i + 0.5)) / firm.length) ** 0.8) };
    });
  });
  FACETS.set(built, { sig: k, out });
  return out;
}

/** Tangage (°, positif = vu d'en dessous) au-delà duquel le pli lobule-aile n'est plus dessiné : vu de dessous il se tassait en un tiret en travers du reflet. */
export const FACET_PITCH_MAX = 18;
/** Lacet au-delà duquel le trait d'une attache pincée n'est plus dessiné : de trois quarts et de profil il se réduisait à un tiret parasite. */
export const PINCH_YAW_MAX = 20;
/** Les plis lobule-aile que CETTE vue dessine. */
export const facetLines = (spec: HeadTurnSpec, view: View): readonly (readonly CreaseDot[])[] => {
  const pinched = spec.nose.regions!.volume!.pinch > PINCH_DRAWN, turned = Math.abs(((view.yaw + 540) % 360) - 180) > PINCH_YAW_MAX;
  return view.pitch > FACET_PITCH_MAX || (pinched && turned) ? [] : facetDots(spec);
};

/** Au-delà de cet écart (U) entre deux points, ce n'est plus la même ligne (le relevé a sauté au pied de l'aile). */
const JUMP = 0.006;
const near = (a: CreaseDot, b: CreaseDot): boolean => Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y, a.p.z - b.p.z) <= JUMP;
/** Trou (en échantillons) enjambé, et part minimale de la courbe pour qu'un tronçon soit un trait. */
const BRIDGE = 14, RUN_MIN = 0.2;
/** LE tronçon continu principal : un pli est UNE ligne d'une seule venue ; les éclats laissés par les occultations se lisaient comme des salissures. */
export function mainRun<T>(items: readonly T[], visible: readonly boolean[], joined: (a: T, b: T) => boolean = () => true): readonly T[] {
  let best = 0, from = 0, start = -1, last = -1;
  const close = (): void => { if (start >= 0 && last - start + 1 > best) { best = last - start + 1; from = start; } };
  for (let i = 0; i < items.length; i++) {
    if (!visible[i]) continue;
    if (start < 0 || i - last - 1 > BRIDGE || !joined(items[last]!, items[i]!)) { close(); start = i; }
    last = i;
  }
  close();
  return best >= RUN_MIN * items.length ? items.slice(from, from + best) : [];
}

/** Cadrage (origine image) relu dans le tampon : un pixel de tête donne sa position projetée. `null` sans tête visible. */
function originOf(view: View, g: GBuf, ppu: number): { ox: number; oy: number } | null {
  const k = g.id.findIndex((id) => id === PART.head);
  if (k < 0) return null;
  const c = project(toCam(v3(g.P[3 * k]!, g.P[3 * k + 1]!, g.P[3 * k + 2]!), view, 'head'), view);
  return { ox: (k % g.w) + 0.5 - c.x * ppu, oy: Math.floor(k / g.w) + 0.5 - c.y * ppu };
}

/** Longueur minimale À L'ÉCRAN (U) d'un trait : un pli vu de bout tassait des dizaines de points sur quelques pixels, une miette d'encre près de l'aile (`vol.nose.ink-blot`). */
export const STROKE_MIN = 0.01;
/** Diagonale (px) du rectangle qui contient les points. */
export const extent = (run: readonly { readonly x: number; readonly y: number }[]): number => (run.length ? Math.hypot(Math.max(...run.map((d) => d.x)) - Math.min(...run.map((d) => d.x)), Math.max(...run.map((d) => d.y)) - Math.min(...run.map((d) => d.y))) : 0);

/** Le trait tel qu'il sera tracé sous cette vue : par aile, le tronçon retenu et la position image de chaque point. `buried` = tolérance de profondeur. */
export function creaseRuns(spec: HeadTurnSpec, view: View, g: GBuf, ppu: number, buried = CREASE_BURIED, lines = creaseDots(spec), least = STROKE_MIN): { readonly total: number; readonly run: readonly { readonly x: number; readonly y: number; readonly r: number }[] }[] {
  const o = originOf(view, g, ppu);
  if (!o) return [];
  const screen = (d: CreaseDot) => { const c = project(toCam(d.p, view, 'head'), view); return { x: o.ox + c.x * ppu, y: o.oy + c.y * ppu, z: c.z }; };
  const seen = (d: CreaseDot): boolean => {
    if (dirToCam(d.n, view).z < FACING_MIN) return false;
    const c = screen(d), x = Math.floor(c.x), y = Math.floor(c.y);
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return false;
    const k = y * g.w + x;
    return (g.id[k] === PART.nose || g.id[k] === PART.head) && g.depth[k]! - c.z <= buried;
  };
  return lines.map((dots) => {
    const run = mainRun(dots, dots.map(seen), near).map((d) => ({ ...screen(d), r: d.half * ppu }));
    return { total: dots.length, run: extent(run) >= least * ppu ? run : [] };
  });
}

/** Profondeur (U) tolérée pour le pli lobule-aile : posé sur la peau même, il n'a presque pas à être enfoui (l'aile lointaine reste cachée). */
export const FACET_BURIED = 0.006;
/** Encre le pli aile-joue et le pli lobule-aile dans l'image sur-échantillonnée. */
export function strokeCrease(spec: HeadTurnSpec, view: View, g: GBuf, rgba: Float32Array, ppu: number, ink: RGB, weight: number): void {
  const touched = new Uint8Array(g.w * g.h);
  for (const { run } of [...creaseRuns(spec, view, g, ppu), ...creaseRuns(spec, view, g, ppu, FACET_BURIED, facetLines(spec, view))]) for (const { x: px, y: py, r } of run) {
    for (let y = Math.max(0, Math.floor(py - r)); y <= Math.min(g.h - 1, Math.ceil(py + r)); y++) for (let x = Math.max(0, Math.floor(px - r)); x <= Math.min(g.w - 1, Math.ceil(px + r)); x++) {
      const k = y * g.w + x;
      if (touched[k] || !g.id[k] || Math.hypot(x + 0.5 - px, y + 0.5 - py) > r) continue;
      touched[k] = 1;
      const col = mix([rgba[4 * k]!, rgba[4 * k + 1]!, rgba[4 * k + 2]!], ink, weight);
      rgba[4 * k] = col[0]; rgba[4 * k + 1] = col[1]; rgba[4 * k + 2] = col[2];
    }
  }
}
