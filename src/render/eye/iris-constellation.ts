import { darken, lighten, mix } from '../../core/color';
import { el, urlRef } from '../../core/svg';
import { gradientStop as stop } from '../../materials';
import type { z } from 'zod';
import type { IrisDetail as IrisDetailSchema } from '../../schema/eye-iris-pupil';
import { P, smoothClosed } from './helpers';
import { subPixel, type IrisFrame, type IrisPalette } from './iris-strands';
import { irisLod } from '../../geometry/eye';

type Cst = NonNullable<z.infer<typeof IrisDetailSchema>['constellation']>;
type Rnd = () => number;
type Pt = { x: number; y: number };
const TAU = Math.PI * 2;
const SPECK_COLOURS = ['#ffb347', '#ffe27a', '#ffffff', '#7fd8ff'] as const;

/** Angles des étoiles : `count` secteurs égaux, décalés de `jitter` degrés (tirage de la graine dédiée). Source UNIQUE du rendu et de la vérification. */
export function constellationAngles(count: number, jitterDeg: number, rnd: Rnd): number[] {
  const off = -Math.PI / 2 + (rnd() - 0.5) * 0.2;
  return Array.from({ length: count }, (_, k) => off + (k * TAU) / count + (rnd() - 0.5) * 2 * jitterDeg * (Math.PI / 180));
}

/** Contour d'une étoile à `points` branches : la branche j (angle a0 + j·2π/points) a la longueur `L·(1 + (radial − 1)·cos²(écart à l'axe radial))` ; pointes alternées avec des creux à 22 % de la branche. */
export function starPath(f: IrisFrame, c: Pt, a0: number, size: number, radial: number, points: number): string {
  const pts: Pt[] = [];
  for (let j = 0; j < points; j++) {
    const da = (j * TAU) / points; const L = size * f.rx * (1 + (radial - 1) * Math.cos(da) ** 2); const a = a0 + da; const half = TAU / points / 2;
    for (const [ang, len] of [[a, L], [a + half, L * 0.42 * (0.6 + 0.4 * Math.cos(da + half) ** 2)]] as const) pts.push({ x: c.x + Math.cos(ang) * len, y: c.y + Math.sin(ang) * len * (f.ry / f.rx) });
  }
  return `M${pts.map(P).join('L')}Z`;
}

/**
 * CONSTELLATION (passe 40) : pétales de nébuleuse sombre tachetés → bras fins du cœur aux étoiles → étoiles de l'anneau (halo d'émission, cœur crème, liseré cyan) → étoile centrale.
 * Les pétales sont les secteurs ENTRE deux étoiles voisines (rotation d'un demi-pas) ; les bras suivent les angles des étoiles. Rien ici ne dépend d'une référence : c'est l'atome, la recette
 * (`ice-star`) lui donne les valeurs mesurées.
 */
export function constellation(f: IrisFrame, pal: IrisPalette, rnd: Rnd, o: Cst, id = 'cst', defs: string[] = []): string {
  const out: string[] = []; const ang = constellationAngles(o.count, o.jitter, rnd); const cell = TAU / o.count;
  const bloom = o.bloom ?? lighten(pal.light, 0.35); const core = o.tint ?? '#fff6e6'; const minPx = irisLod(f.pxPerUnit === null ? null : 1).minAtomPx;
  // 1. pétales sombres : teardrop entre deux étoiles, de 0,2 à 0,8 de l'anneau
  if (o.petals > 0) {
    const ink = mix(darken(pal.dark, 0.4), '#02030a', 0.8);
    for (let k = 0; k < o.count; k++) {
      const mid = ang[k]! + ((ang[(k + 1) % o.count]! - ang[k]! + TAU) % TAU) / 2; const half = ((ang[(k + 1) % o.count]! - ang[k]! + TAU) % TAU) / 2;
      const r0 = 0.17, r1 = Math.min(0.97, o.ringRho * 0.98); const N = 10;
      // bords fondus SANS filtre (passe 41) : trois contours emboîtés (large + léger → étroit + dense), la nébuleuse de la réf. 10b n'a pas de bord net
      // six contours de 1,4 à 0,8 : chaque marche reste sous le seuil d'arête du détecteur de cellules (un contour franc compterait comme une facette), l'opacité cumulée vaut `petals`
      const STEP = 6; const op = 1 - (1 - Math.min(1, o.petals)) ** (1 / STEP);
      for (let q = 0; q < STEP; q++) {
        const wide = 1.4 - (0.6 * q) / (STEP - 1);
        const left: Pt[] = []; const right: Pt[] = [];
        for (let i = 0; i <= N; i++) { const u = i / N; const hw = half * 0.7 * wide * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) ** 0.55; const rho = r0 + (r1 - r0) * u; left.push(f.at(rho, mid - hw)); right.unshift(f.at(rho, mid + hw)); }
        out.push(el('path', { d: smoothClosed([...left, ...right]), fill: ink, 'fill-opacity': +op.toFixed(3) }));
      }
    }
    // 2. points colorés dans les pétales (poussière d'étoiles)
    for (let i = 0; i < o.specks; i++) {
      const k = Math.floor(rnd() * o.count); const mid = ang[k]! + ((ang[(k + 1) % o.count]! - ang[k]! + TAU) % TAU) / 2; const a = mid + (rnd() - 0.5) * cell * 0.6; const rho = 0.24 + (o.ringRho * 0.8 - 0.24) * rnd();
      const c = f.at(rho, a); const r = f.rx * (0.005 + 0.008 * rnd()); const col = SPECK_COLOURS[Math.floor(rnd() * SPECK_COLOURS.length)]!;
      if (subPixel(f, r, minPx)) continue;
      out.push(el('circle', { cx: c.x, cy: c.y, r: r * 2.4, fill: col, 'fill-opacity': 0.18 }), el('circle', { cx: c.x, cy: c.y, r, fill: col, 'fill-opacity': +(0.7 + 0.3 * rnd()).toFixed(3) }));
    }
  }
  // 3. bras fins du centre aux étoiles
  if (o.spokes > 0) {
    for (let k = 0; k < o.count; k++) {
      const a = ang[k]!; const tip = f.at(o.ringRho * 0.95, a); const w = f.rx * 0.014; const nx = -Math.sin(a) * w, ny = Math.cos(a) * w * (f.ry / f.rx);
      const d = `M${P(f.at(0.08, a))}L${P({ x: tip.x + nx * 0.4, y: tip.y + ny * 0.4 })}L${P({ x: tip.x - nx * 0.4, y: tip.y - ny * 0.4 })}Z`;
      out.push(el('path', { d, fill: bloom, 'fill-opacity': +(0.3 * o.spokes).toFixed(3), stroke: bloom, 'stroke-width': w * 2, 'stroke-opacity': +(0.12 * o.spokes).toFixed(3), 'stroke-linejoin': 'round' }), el('path', { d, fill: core, 'fill-opacity': +(0.75 * o.spokes).toFixed(3) }));
    }
  }
  // 4. étoiles de l'anneau : lueur douce (UN dégradé radial partagé, plus trois cercles durs : passe 41), cœur à dégradé blanc → crème, liseré cyan fin
  defs.push(el('radialGradient', { id: `${id}-cst-bloom`, cx: 0.5, cy: 0.5, r: 0.5 }, [stop(0, bloom, 0.62), stop(0.35, bloom, 0.26), stop(0.7, bloom, 0.07), stop(1, bloom, 0)]));
  defs.push(el('radialGradient', { id: `${id}-cst-core`, cx: 0.5, cy: 0.5, r: 0.5 }, [stop(0, '#ffffff', 1), stop(0.4, core, 1), stop(1, mix(core, bloom, 0.4), 0.94)]));
  for (let k = 0; k < o.count; k++) {
    const a = ang[k]!; const c = f.at(o.ringRho * (0.9 + 0.2 * rnd()), a); const sz = o.size * (0.85 + 0.3 * rnd());
    if (subPixel(f, sz * f.rx * 0.3, minPx)) continue;
    const R = sz * f.rx; const reach = R * (1 + (o.radial - 1) * 0.5) * 1.6;
    out.push(el('circle', { cx: c.x, cy: c.y, r: reach, fill: urlRef(`${id}-cst-bloom`), 'fill-opacity': +Math.min(1, o.glow).toFixed(3) }));
    out.push(el('path', { d: starPath(f, c, a, sz, o.radial, o.points), fill: urlRef(`${id}-cst-core`), stroke: bloom, 'stroke-width': R * 0.05, 'stroke-opacity': 0.55, 'stroke-linejoin': 'round' }), el('circle', { cx: c.x, cy: c.y, r: R * 0.13, fill: '#ffffff' }));
  }
  // 5. étoile centrale : 8 branches fines, rayons alternés, cœur blanc
  if (o.centre > 0) {
    const R = o.centre * f.rx; const c = f.c; const lav = mix(bloom, '#cdb8ff', 0.5);
    out.push(el('circle', { cx: c.x, cy: c.y, r: R * 1.5, fill: lav, 'fill-opacity': +(0.16 * o.glow).toFixed(3) }), el('circle', { cx: c.x, cy: c.y, r: R * 0.8, fill: lav, 'fill-opacity': +(0.3 * o.glow).toFixed(3) }));
    out.push(el('path', { d: starPath(f, c, -Math.PI / 2, o.centre, 1.7, 8), fill: '#ffffff', stroke: lav, 'stroke-width': R * 0.06, 'stroke-opacity': 0.6, 'fill-opacity': 0.97 }));
  }
  return el('g', {}, out);
}
