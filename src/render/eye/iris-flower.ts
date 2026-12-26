import { darken, lighten, mix } from '../../core/color';
import { mulberry32 } from '../../core/prng';
import { el, urlRef } from '../../core/svg';
import { gradientStop as stop } from '../../materials';
import type { z } from 'zod';
import type { IrisDetail as IrisDetailSchema } from '../../schema/eye-iris-pupil';
import { P, smoothClosed } from './helpers';
import { subPixel, type IrisFrame, type IrisPalette } from './iris-strands';
import { irisLod } from '../../geometry/eye';

type Flw = NonNullable<z.infer<typeof IrisDetailSchema>['flower']>;
type Rnd = () => number;
type Pt = { x: number; y: number };
const TAU = Math.PI * 2;

/** Largeur relative d'un pétale à la fraction `t` de sa longueur (0 = base, 1 = bout) : base à 34 % de la largeur maximale, la plus grande vers 55 %, bout arrondi. Source UNIQUE du rendu et de la vérification. */
export const petalBulge = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return Math.max(Math.sin(Math.PI * c ** 1.25) ** 0.65, 0.34 * (1 - c) ** 1.5); };

/** Contours des pétales (polygones fermés, repère de l'iris) : `count` pétales régulièrement répartis, premier vers le haut, décalés de `twist` degrés ; irrégularité tirée de la graine dédiée. */
export function petalOutlines(f: IrisFrame, o: Flw, base: number, rnd: Rnd): { readonly angle: number; readonly pts: Pt[]; readonly tip: Pt }[] {
  const out: { angle: number; pts: Pt[]; tip: Pt }[] = []; const N = 14; const sector = Math.PI / o.count;
  for (let k = 0; k < o.count; k++) {
    const a = -Math.PI / 2 + (o.twist * Math.PI) / 180 + (k * TAU) / o.count;
    const R = Math.max(o.reach * (1 + (rnd() - 0.5) * 0.24 * o.irregularity), base + 0.12); const h = sector * o.width * (1 + (rnd() - 0.5) * 0.16 * o.irregularity);
    const left: Pt[] = []; const right: Pt[] = [];
    for (let i = 0; i <= N; i++) { const t = (i / N) * 0.96; const rho = base + (R - base) * t; const off = h * petalBulge(t); left.push(f.at(rho, a + off)); right.unshift(f.at(rho, a - off)); }
    const tip = f.at(base + (R - base) * (1 - 0.1 * o.notch), a);
    out.push({ angle: a, pts: [...left, tip, ...right], tip });
  }
  return out;
}

/** Passe 50 — seconde couronne (réf. 34) : mêmes pétales, portée `whorl.reach` × celle de la première, décalés d'un demi-pétale ; graine dédiée (la première couronne ne bouge pas). */
export const WHORL_SALT = 0x50f10a11;
export function whorlOutlines(f: IrisFrame, o: Flw, base: number, seed: number): ReturnType<typeof petalOutlines> {
  const w = o.whorl; if (!w) return [];
  const reach = Math.max(base + 0.1, base + (Math.max(o.reach, base + 0.12) - base) * w.reach);
  return petalOutlines(f, { ...o, reach, twist: o.twist + 180 / o.count, width: o.width * 0.96, notch: o.notch * 0.6 }, base, mulberry32((seed ^ WHORL_SALT) >>> 0));
}

/** Rayon (fraction de l'iris) où naissent les pétales : `innerRho`, remonté au bord de la pupille. Source UNIQUE du rendu et de la vérification. */
export const flowerBase = (o: Flw, rhoP: number): number => Math.max(o.innerRho, rhoP + 0.02);
/** Contours des pétales pour une graine d'œil (même flux que le rendu : `seed ^ FLOWER_SALT`). */
export const FLOWER_SALT = 0x510e527f;
export const flowerOutlines = (f: IrisFrame, o: Flw, base: number, seed: number): ReturnType<typeof petalOutlines> => petalOutlines(f, o, base, mulberry32((seed ^ FLOWER_SALT) >>> 0));

/**
 * IRIS-FLEUR (passe 48, réfs 30 / 33 / 34 : l'iris est une fleur de 5 pétales) : fond sombre entre les pétales → pétales dégradés (base teintée, bout éclairci) → liseré → nervure centrale → étamines → cœur.
 * `base` = bord de la pupille (les pétales naissent à son bord et la suivent) ; rien ici ne dépend d'une référence : les recettes donnent les valeurs.
 */
export function flower(f: IrisFrame, pal: IrisPalette, rnd: Rnd, o: Flw, base: number, id: string, defs: string[], seed = 0): string {
  const out: string[] = []; const minPx = irisLod(f.pxPerUnit === null ? null : 1).minAtomPx; const tint = o.tint ?? lighten(pal.light, 0.5);
  const reachMax = Math.max(o.reach, base + 0.12); const gid = `${id}-flw`;
  defs.push(el('radialGradient', { id: gid, gradientUnits: 'userSpaceOnUse', cx: f.c.x, cy: f.c.y, r: ((f.rx + f.ry) / 2) * reachMax }, [
    stop(Math.min(0.5, base / reachMax), mix(tint, pal.mid, 0.55), 1), stop(0.55, tint, 1), stop(1, lighten(tint, 0.3), 1)]));
  const petals = petalOutlines(f, o, base, rnd);
  if (o.gap > 0) out.push(el('ellipse', { cx: f.c.x, cy: f.c.y, rx: f.rx * (reachMax * 0.94), ry: f.ry * (reachMax * 0.94), fill: darken(pal.dark, 0.35), 'fill-opacity': +(0.85 * o.gap).toFixed(3) }));
  // Passe 51 : ombre portée d'un pétale sur ce qui est dessous, base assombrie, stries (mêmes gestes pour la seconde couronne).
  const drop = (d: string): void => { if (o.shade > 0) out.push(el('path', { d, fill: darken(pal.dark, 0.55), 'fill-opacity': +(0.55 * o.shade).toFixed(3), transform: `translate(${(f.rx * 0.012).toFixed(3)} ${(f.ry * 0.04).toFixed(3)})` })); };
  const paintInside = (p: (typeof petals)[number], d: string, col: string, tipRho: number, bid: string): void => {
    if (o.shade > 0) out.push(el('path', { d, fill: urlRef(bid), 'fill-opacity': +o.shade.toFixed(3) }));
    const half = (Math.PI / o.count) * o.width;
    for (let k = 0; k < o.striae; k++) {
      const u = o.striae === 1 ? 0 : (k / (o.striae - 1)) * 2 - 1; const stop1 = base + (tipRho - base) * (0.82 - 0.28 * Math.abs(u));
      const a1 = f.at(base + 0.02, p.angle + u * half * 0.12); const am = f.at(base + (stop1 - base) * 0.55, p.angle + u * half * 0.62); const a2 = f.at(stop1, p.angle + u * half * 0.6);
      if (!subPixel(f, f.rx * 0.013, minPx)) out.push(el('path', { d: `M${P(a1)}Q${P(am)} ${P(a2)}`, fill: 'none', stroke: col, 'stroke-width': +(f.rx * (k % 2 ? 0.013 : 0.022)).toFixed(3), 'stroke-opacity': k % 2 ? 0.6 : 0.85, 'stroke-linecap': 'round' }));
    }
  };
  const baseShade = (bid: string, col: string, reach: number): void => { if (o.shade > 0) defs.push(el('radialGradient', { id: bid, gradientUnits: 'userSpaceOnUse', cx: f.c.x, cy: f.c.y, r: ((f.rx + f.ry) / 2) * reach }, [stop(Math.min(0.6, base / reach), darken(col, 0.55), 0.95), stop(0.62, darken(col, 0.3), 0.15), stop(1, col, 0)])); };
  baseShade(`${gid}-s`, tint, reachMax);
  // Passe 52 — LUSTRE : virgule claire sur le même flanc de chaque pétale (les pétales se chevauchent en rosace) et filet de lumière au bout.
  const shine = (p: (typeof petals)[number], tipRho: number): void => {
    if (o.gloss <= 0 || subPixel(f, f.rx * 0.012, minPx)) return;
    const half = (Math.PI / o.count) * o.width; const at = (t: number, u: number): Pt => f.at(base + (tipRho - base) * t, p.angle + u * half);
    out.push(el('path', { d: `M${P(at(0.3, -0.3))}Q${P(at(0.66, -0.78))} ${P(at(0.84, -0.34))}Q${P(at(0.62, -0.5))} ${P(at(0.3, -0.3))}Z`, fill: '#ffffff', 'fill-opacity': +(0.85 * o.gloss).toFixed(3) }));
    out.push(el('path', { d: `M${P(at(0.83, -0.42))}Q${P(at(0.94, 0))} ${P(at(0.83, 0.42))}`, fill: 'none', stroke: '#ffffff', 'stroke-width': +(f.rx * 0.016).toFixed(3), 'stroke-opacity': +(0.7 * o.gloss).toFixed(3), 'stroke-linecap': 'round' }));
  };
  for (const p of petals) {
    const d = smoothClosed(p.pts); drop(d);
    out.push(el('path', { d, fill: urlRef(gid), 'fill-opacity': o.opacity }));
    if (o.rim > 0 && !subPixel(f, f.rx * 0.01, minPx)) out.push(el('path', { d, fill: 'none', stroke: darken(tint, 0.35), 'stroke-width': +(f.rx * 0.012).toFixed(3), 'stroke-opacity': +(0.7 * o.rim).toFixed(3), 'stroke-linejoin': 'round' }));
    paintInside(p, d, darken(tint, 0.38), reachMax, `${gid}-s`);
    shine(p, reachMax);
    if (o.vein > 0 && !subPixel(f, f.rx * 0.01, minPx)) out.push(el('path', { d: `M${P(f.at(base + 0.03, p.angle))}L${P(f.at(base + (Math.max(o.reach, base + 0.12) - base) * 0.78, p.angle))}`, fill: 'none', stroke: darken(tint, 0.4), 'stroke-width': +(f.rx * 0.014).toFixed(3), 'stroke-opacity': +(0.6 * o.vein).toFixed(3), 'stroke-linecap': 'round' }));
  }
  if (o.whorl) {
    const wt = o.whorl.tint ?? lighten(tint, 0.35); const wid = `${id}-flw2`;
    defs.push(el('radialGradient', { id: wid, gradientUnits: 'userSpaceOnUse', cx: f.c.x, cy: f.c.y, r: ((f.rx + f.ry) / 2) * reachMax * o.whorl.reach }, [stop(0.15, mix(wt, pal.mid, 0.4), 1), stop(0.7, wt, 1), stop(1, lighten(wt, 0.25), 1)]));
    baseShade(`${wid}-s`, wt, reachMax * o.whorl.reach);
    for (const p of whorlOutlines(f, o, base, seed)) {
      const d = smoothClosed(p.pts); drop(d); out.push(el('path', { d, fill: urlRef(wid), 'fill-opacity': o.whorl.opacity }));
      paintInside(p, d, darken(wt, 0.35), reachMax * o.whorl.reach, `${wid}-s`);
      shine(p, reachMax * o.whorl.reach);
      if (o.rim > 0 && !subPixel(f, f.rx * 0.01, minPx)) out.push(el('path', { d, fill: 'none', stroke: darken(wt, 0.3), 'stroke-width': +(f.rx * 0.011).toFixed(3), 'stroke-opacity': +(0.6 * o.rim).toFixed(3), 'stroke-linejoin': 'round' }));
    }
  }
  const ring = Math.max(0.05, base * 0.7); const dot = f.rx * 0.012;
  if (!subPixel(f, dot, minPx)) for (let i = 0; i < o.stamens; i++) { const c = f.at(ring, (i * TAU) / Math.max(1, o.stamens) + (o.twist * Math.PI) / 180); out.push(el('circle', { cx: c.x, cy: c.y, r: +dot.toFixed(3), fill: '#ffe9a8', 'fill-opacity': 0.9 })); }
  if (o.core) { const r = f.rx * o.coreSize; out.push(el('circle', { cx: f.c.x, cy: f.c.y, r: +(r * 1.9).toFixed(3), fill: o.core, 'fill-opacity': 0.28 }), el('circle', { cx: f.c.x, cy: f.c.y, r: +r.toFixed(3), fill: o.core, 'fill-opacity': 0.95 })); }
  return el('g', {}, out);
}
