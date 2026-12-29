import { mix, type RGB } from '../color';
import { dirToCam, project, toCam, v3 } from '../math';
import { PART } from '../mesh';
import type { GBuf } from '../raster';
import type { HeadTurnSpec, V3, View } from '../types';
import { noseVolume } from './mesh';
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
  const w = (0.0019 + 0.0013 * D.groove) * (0.55 + 0.9 * D.alarThickness);
  const out = D.groove <= 0 ? [] : A.folds.map((g) => {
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

/** Le trait tel qu'il sera tracé sous cette vue : par aile, le tronçon retenu et la position image de chaque point. `buried` = tolérance de profondeur. */
export function creaseRuns(spec: HeadTurnSpec, view: View, g: GBuf, ppu: number, buried = CREASE_BURIED): { readonly total: number; readonly run: readonly { readonly x: number; readonly y: number; readonly r: number }[] }[] {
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
  return creaseDots(spec).map((dots) => ({ total: dots.length, run: mainRun(dots, dots.map(seen), near).map((d) => ({ ...screen(d), r: d.half * ppu })) }));
}

/** Encre le pli dans l'image sur-échantillonnée. */
export function strokeCrease(spec: HeadTurnSpec, view: View, g: GBuf, rgba: Float32Array, ppu: number, ink: RGB, weight: number): void {
  const touched = new Uint8Array(g.w * g.h);
  for (const { run } of creaseRuns(spec, view, g, ppu)) for (const { x: px, y: py, r } of run) {
    for (let y = Math.max(0, Math.floor(py - r)); y <= Math.min(g.h - 1, Math.ceil(py + r)); y++) for (let x = Math.max(0, Math.floor(px - r)); x <= Math.min(g.w - 1, Math.ceil(px + r)); x++) {
      const k = y * g.w + x;
      if (touched[k] || !g.id[k] || Math.hypot(x + 0.5 - px, y + 0.5 - py) > r) continue;
      touched[k] = 1;
      const col = mix([rgba[4 * k]!, rgba[4 * k + 1]!, rgba[4 * k + 2]!], ink, weight);
      rgba[4 * k] = col[0]; rgba[4 * k + 1] = col[1]; rgba[4 * k + 2] = col[2];
    }
  }
}
