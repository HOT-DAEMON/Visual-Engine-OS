import { mulberry32 } from '../../core/prng';
import type { OpeningGeometry } from './opening';
import { cubicAt, type Vec } from './primitives';

/**
 * EYE-07D (passe 28) — microrelief cutané périoculaire : pores et ridules, en coordonnées locales de l'œil (fonctions pures, sans SVG).
 * La peau périoculaire n'existe que HORS de l'ouverture : les marques sont posées sur deux bandes, la peau de la paupière haute (au-dessus du bord libre,
 * entre le bord et le pli : 0,08 à 0,55 × hauteur) et la peau de la paupière basse (sous le bord : 0,06 à 0,28 × hauteur). Chaque marque est tirée par un PRNG
 * dédié (graine de l'œil) : retirer une marque ne déplace jamais les autres, et un LOD plus bas ne retire que les dernières.
 */
export interface SkinPore { readonly x: number; readonly y: number; readonly r: number; readonly side: 'upper' | 'lower' }
export interface SkinLine { readonly a: Vec; readonly b: Vec; readonly c: Vec; readonly w: number; readonly side: 'upper' | 'lower' }
export interface SkinReliefMarks { readonly pores: readonly SkinPore[]; readonly lines: readonly SkinLine[] }
export const SKIN_PORES_MAX = 40;
export const SKIN_LINES_MAX = 8;

export function skinReliefMarks(g: OpeningGeometry, params: { readonly pores: number; readonly lines: number }, seed: number, fine: number): SkinReliefMarks {
  const pores: SkinPore[] = []; const lines: SkinLine[] = [];
  if (fine <= 0) return { pores, lines };
  const rnd = mulberry32((seed ^ 0x27d4eb2f) >>> 0);
  const h = g.hEff;
  const nP = Math.round(params.pores * SKIN_PORES_MAX); const nL = Math.round(params.lines * SKIN_LINES_MAX);
  for (let i = 0; i < nP; i++) {
    const upper = rnd() < 0.62; const t = 0.12 + 0.76 * rnd(); const d = rnd(); const rr = rnd(); const keep = rnd();
    const e = upper ? cubicAt(g.pi, g.u1, g.u2, g.po, t) : cubicAt(g.po, g.l1, g.l2, g.pi, t);
    const off = upper ? -h * (0.08 + 0.47 * d) : h * (0.06 + 0.22 * d);
    if (keep > fine) continue;
    pores.push({ x: e.x, y: e.y + off, r: h * (0.006 + 0.009 * rr), side: upper ? 'upper' : 'lower' });
  }
  for (let i = 0; i < nL; i++) {
    const upper = i % 3 !== 2; const t0 = 0.18 + 0.5 * rnd(); const len = 0.1 + 0.16 * rnd(); const d = rnd(); const bow = rnd() - 0.5; const keep = rnd();
    if (keep > fine) continue;
    const t1 = Math.min(0.92, t0 + len);
    const a0 = upper ? cubicAt(g.pi, g.u1, g.u2, g.po, t0) : cubicAt(g.po, g.l1, g.l2, g.pi, t0);
    const b0 = upper ? cubicAt(g.pi, g.u1, g.u2, g.po, t1) : cubicAt(g.po, g.l1, g.l2, g.pi, t1);
    const off = upper ? -h * (0.12 + 0.34 * d) : h * (0.09 + 0.16 * d);
    const a = { x: a0.x, y: a0.y + off }; const b = { x: b0.x, y: b0.y + off };
    lines.push({ a, b, c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + h * 0.03 * bow }, w: h * (0.006 + 0.004 * rnd()), side: upper ? 'upper' : 'lower' });
  }
  return { pores, lines };
}
