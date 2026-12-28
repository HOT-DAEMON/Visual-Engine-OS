import { darken, lighten } from '../../core/color';
import { mulberry32 } from '../../core/prng';
import { el, urlRef } from '../../core/svg';
import { gradientStop as stop } from '../../materials';
import type { z } from 'zod';
import type { IrisDetail as IrisDetailSchema } from '../../schema/eye-iris-pupil';
import { irisLod } from '../../geometry/eye';
import { irisPupilRho } from '../../geometry/eye/pupil-follow';
import { subPixel, type IrisFrame, type IrisPalette } from './iris-strands';

type Motif = NonNullable<z.infer<typeof IrisDetailSchema>['motifs']>[number];
export type RosetteMotif = Extract<Motif, { kind: 'rosette' }>;
export type BeadsMotif = Extract<Motif, { kind: 'beads' }>;
type Pt = { x: number; y: number };
const TAU = Math.PI * 2;
const f2 = (n: number): string => (Math.round(n * 100) / 100).toString();
const poly = (p: readonly Pt[]): string => `M${p.map((q) => `${f2(q.x)},${f2(q.y)}`).join('L')}Z`;

/** Graine dédiée des perles (flux `seed ^ MOTIF_SALT ^ rang du motif`) : ne touche à aucun autre tirage de l'iris. */
export const MOTIF_SALT = 0x50a7c3d1;
/** Plancher du rayon intérieur au-dessus du bord de la pupille (fraction de l'iris) : un motif naît à son bord et la suit. */
export const MOTIF_PUPIL_GAP = 0.02;

/** Rayons effectifs d'une rosace : `inner` remonté au bord de la pupille (0 = disque plein), `outer` au moins 0,05 au-dessus. Source UNIQUE du rendu, de la vérification et de la tête en rotation. */
export function rosetteRadii(o: RosetteMotif, rhoP: number): { readonly inner: number; readonly outer: number } {
  if (o.petals === 0) return { inner: 0, outer: o.outer };   // disque / anneau : seul `outer` compte
  const inner = o.inner > 0 ? Math.max(o.inner, rhoP + MOTIF_PUPIL_GAP) : 0;
  return { inner, outer: Math.min(1, Math.max(o.outer, inner + 0.05)) };
}
/** Rayon de la rosace dans la direction θ (repère de l'iris, 0 = droite) : `petals` = 0 → disque ; sinon festons (`sharp` < 1) ou rayons (`sharp` > 1). */
export function rosetteRadius(o: RosetteMotif, rhoP: number, theta: number): number {
  const { inner, outer } = rosetteRadii(o, rhoP);
  if (o.petals === 0) return outer;
  const c = Math.abs(Math.cos((o.petals * (theta - (o.twist * Math.PI) / 180)) / 2));
  return inner + (outer - inner) * c ** o.sharp;
}
/** Contour fermé (96 sommets) de la rosace, repère de l'iris. */
export function rosetteOutline(f: IrisFrame, o: RosetteMotif, rhoP: number): Pt[] {
  const N = 96; const out: Pt[] = [];
  for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + (i / N) * TAU; out.push(f.at(rosetteRadius(o, rhoP, a + Math.PI / 2), a)); }
  return out;
}

/** Perles : centres tirés à graine propre sur l'anneau `rho` (± `spread`), rayon `size` (± `jitter`), contour = ellipse allongée radialement de `elong`, pointue vers l'extérieur de `taper`. */
export function beadsOutlines(f: IrisFrame, o: BeadsMotif, rhoP: number, seed: number, rank: number): { readonly c: Pt; readonly rho: number; readonly size: number; readonly pts: Pt[] }[] {
  const rnd = mulberry32((seed ^ MOTIF_SALT ^ (rank * 0x9e3779b1)) >>> 0); const out: { c: Pt; rho: number; size: number; pts: Pt[] }[] = [];
  const phase = (o.twist * Math.PI) / 180;
  for (let i = 0; i < o.count; i++) {
    const a = phase + (i / o.count) * TAU + (rnd() - 0.5) * (TAU / o.count) * o.jitter; const rho = Math.min(0.97, Math.max(rhoP + MOTIF_PUPIL_GAP + 0.02, o.rho + (rnd() - 0.5) * 2 * o.spread));
    const size = o.size * (1 + (rnd() - 0.5) * 2 * o.jitter); const ca = Math.cos(a); const sa = Math.sin(a); const A = size * o.elong; const B = size; const pts: Pt[] = [];
    if (o.shape === 'wedge') {
      // Pan d'anneau : arc externe puis arc interne (parcouru en sens inverse).
      const r0 = Math.max(rhoP + MOTIF_PUPIL_GAP, rho - size * o.elong), r1 = Math.min(0.99, rho + size * o.elong), half = size / Math.max(0.1, rho), inner = half * Math.max(0.05, 1 + o.taper);
      const arc = (r: number, h: number, dir: 1 | -1): Pt[] => Array.from({ length: 9 }, (_, k) => f.at(r, a + dir * h * (k / 4 - 1)));
      out.push({ c: f.at(rho, a), rho, size, pts: [...arc(r1, half, 1), ...arc(r0, inner, -1)] });
      continue;
    }
    const points = o.points ?? 0, wave = o.wave ?? 0; const N = points > 0 ? points * 2 : wave !== 0 ? 28 : 20;
    for (let k = 0; k < N; k++) {
      const p = (k / N) * TAU; const cp = Math.cos(p);
      // Éclat à branches : sommets alternés pointe / creux (creux à 22 % du rayon) ; sinon ellipse effilée d'un côté.
      const star = points > 0 ? (k % 2 ? 0.22 : 1) : 1;
      const tip = points > 0 ? 1 : 1 - 0.85 * Math.abs(o.taper) * Math.max(0, cp * Math.sign(o.taper || 1)) ** 1.4;
      const lx = A * cp * star; const ly = B * Math.sin(p) * star * tip + (wave !== 0 ? wave * B * Math.sin(Math.PI * cp) : 0);
      const ux = rho * ca + lx * ca - ly * sa; const uy = rho * sa + lx * sa + ly * ca; pts.push({ x: f.c.x + ux * f.rx, y: f.c.y + uy * f.ry });
    }
    out.push({ c: f.at(rho, a), rho, size, pts });
  }
  return out;
}

type CrescentMotif = Extract<Motif, { kind: 'crescent' }>;
/** Croissant : arc effilé de `span` degrés centré sur `angle`, épaisseur maximale `width` au milieu, nulle aux pointes. */
export function crescentOutline(f: IrisFrame, o: CrescentMotif): Pt[] {
  const N = 40; const mid = (o.angle * Math.PI) / 180; const half = (o.span * Math.PI) / 360;
  const side = (sign: 1 | -1): Pt[] => Array.from({ length: N + 1 }, (_, i) => {
    const u = (i / N) * 2 - 1; const rho = Math.min(0.99, o.rho + sign * (o.width / 2) * Math.max(0, 1 - u * u) ** 0.8);
    return f.at(rho, mid + u * half);
  });
  return [...side(1), ...side(-1).reverse()];
}

/** Bord de la pupille vu par les motifs : 0 quand la pupille est INVISIBLE (`pupil.visible` = false : lune, roue, soleil — le motif central ne doit pas être caché par une pupille qui n'est pas dessinée), sinon son rayon d'iris. */
export const motifPupilRho = (pupil: { readonly shape: string; readonly size: number; readonly visible?: boolean }): number => (pupil.visible === false ? 0 : irisPupilRho(pupil.shape as never, pupil.size));

/** Rayon maximal (fraction de l'iris) atteint par un motif : sert à la vérification « dans l'iris ». */
export const motifReach = (o: Motif, rhoP: number): number => (o.kind === 'rosette' ? rosetteRadii(o, rhoP).outer : o.kind === 'crescent' ? Math.min(0.99, o.rho + o.width / 2) : Math.min(0.97, o.rho + o.spread) + o.size * (1 + o.jitter) * Math.max(1, o.elong));

/** Décalage de l'ombre portée d'un motif modelé, en fraction du rayon d'iris. */
export const MOTIF_SHADOW_OFFSET = 0.035;

/**
 * MOTIFS (passe 50) : chaque motif dans l'ordre de la liste, sous la pupille ; rien ici ne dépend d'une référence (les familles donnent les valeurs).
 * Passe 51 (`shade` > 0) : ombre portée à l'opposé de la lumière, aplat, puis modelé (dégradé par boîte englobante : un seul `defs` par motif).
 */
export function motifs(f: IrisFrame, pal: IrisPalette, list: readonly Motif[], rhoP: number, seed: number, light: Pt = { x: 0, y: -1 }, id = 'iris', defs: string[] = []): string {
  const out: string[] = []; const minPx = irisLod(f.pxPerUnit === null ? null : 1).minAtomPx;
  const len = Math.hypot(light.x, light.y) || 1; const lx = light.x / len; const ly = light.y / len;
  /** Contour d'un motif ; `continuity` < 1 = tirets de plus en plus espacés (même loi que les ornements). */
  const border = (d: string, color: string, width: number, continuity: number, opacity: number): string => {
    const w = f.rx * width;
    return el('path', { d, fill: 'none', stroke: color, 'stroke-width': +w.toFixed(3), 'stroke-opacity': opacity, 'stroke-linejoin': 'round', ...(continuity < 1 ? { 'stroke-linecap': 'round', 'stroke-dasharray': `${f2(w * 1.5 + f.rx * 0.12 * continuity)} ${f2(w * 1.5 + f.rx * 0.2 * (1 - continuity))}` } : {}) });
  };
  list.forEach((m, rank) => {
    const k = m.shade; let ref: string | null = null;
    if (k > 0) {
      const gid = `${id}-mo${rank}`;
      defs.push(el('radialGradient', { id: gid, cx: +(0.5 + 0.22 * lx).toFixed(3), cy: +(0.5 + 0.22 * ly).toFixed(3), r: 0.72 }, [stop(0, '#ffffff', 0.55 * k), stop(0.45, '#ffffff', 0), stop(1, darken(m.fill ?? pal.dark, 0.6), 0.7 * k)]));
      ref = urlRef(gid);
    }
    const paint = (d: string, fill: string): void => {
      if (ref) out.push(el('path', { d, fill: darken(pal.edge, 0.7), 'fill-opacity': +(0.45 * k * m.opacity).toFixed(3), transform: `translate(${f2(-lx * MOTIF_SHADOW_OFFSET * f.rx)} ${f2(-ly * MOTIF_SHADOW_OFFSET * f.ry)})` }));
      out.push(el('path', { d, fill, 'fill-opacity': m.opacity }));
      if (ref) out.push(el('path', { d, fill: ref, 'fill-opacity': m.opacity }));
    };
    if (m.kind === 'rosette') {
      const fill = m.fill ?? (m.stroke ? null : lighten(pal.light, 0.5)); const d = poly(rosetteOutline(f, m, rhoP));
      if (fill) paint(d, fill);
      if (m.stroke && !subPixel(f, m.strokeWidth * f.rx, minPx)) out.push(border(d, m.stroke, m.strokeWidth, m.continuity ?? 1, m.opacity));
    } else if (m.kind === 'crescent') {
      // Lumière RÉFLÉCHIE, pas un autocollant : trois croissants emboîtés (halo large et faible → cœur étroit et vif), bords fondus par paliers.
      if (!subPixel(f, m.width * f.rx, minPx)) for (const [kw, ks, ko] of [[1.7, 1.08, 0.24], [1, 1, 0.4], [0.42, 0.82, 0.75]] as const) out.push(el('path', { d: poly(crescentOutline(f, { ...m, width: m.width * kw, span: Math.min(300, m.span * ks) })), fill: m.fill ?? lighten(pal.light, 0.7), 'fill-opacity': +(m.opacity * ko).toFixed(3) }));
    } else if (!subPixel(f, m.size * f.rx * 0.6, minPx)) {
      const fill = m.fill ?? lighten(pal.light, 0.7);
      const beads = beadsOutlines(f, m, rhoP, seed, rank).map((b) => poly(b.pts));
      for (const d of beads) paint(d, fill);
      if (m.stroke) out.push(border(beads.join(''), m.stroke, m.strokeWidth ?? 0.014, m.continuity ?? 1, m.opacity));
    }
  });
  return out.length ? el('g', {}, out) : '';
}
