import { mulberry32 } from '../../core/prng';
import type { Microdetail } from '../../schema/eye-microdetail';
import { type Lod } from './micro-detail';
import type { OpeningGeometry } from './opening';
import { cubicAt, type Vec } from './primitives';

/**
 * EYE-07I (passe 42) — Texture de la sclère : grain fin + marbrures. Mesure de départ (références 03, 04, 05, 07, 10b) : bruit fin de la sclère
 * (écart absolu médian d'un passe-bande σ = R/90 · [0,6 ; 2,5]) de 0,6 à 2,4 ; le moteur, aplat parfait, donnait 0,0.
 * Pure et déterministe. Invariants testés : toutes les marques sont DANS l'ouverture et HORS de l'iris ; mêmes graines = mêmes marques ;
 * le LOD ne fait que retirer des grains (les marbrures sont gardées jusqu'à 70 px).
 */
export interface ScleraGrain { readonly x: number; readonly y: number; readonly r: number; readonly alpha: number; readonly warm: boolean; }
export interface ScleraMottle { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number; readonly alpha: number; readonly warm: boolean; }

/** Ordonnées de la paupière haute et de la basse à l'abscisse x (courbes cubiques monotones en x). `null` hors de l'ouverture. */
export function openingSpanAt(g: OpeningGeometry, x: number): { top: number; bottom: number } | null {
  const solve = (a: Vec, b: Vec, c: Vec, d: Vec): number | null => {
    const lo0 = Math.min(a.x, d.x); const hi0 = Math.max(a.x, d.x);
    if (x < lo0 || x > hi0) return null;
    let lo = 0; let hi = 1; const rising = d.x >= a.x;
    for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; const px = cubicAt(a, b, c, d, m).x; if ((px < x) === rising) lo = m; else hi = m; }
    return cubicAt(a, b, c, d, (lo + hi) / 2).y;
  };
  const top = solve(g.pi, g.u1, g.u2, g.po); const bottom = solve(g.pi, g.l1, g.l2, g.po);
  return top === null || bottom === null ? null : { top: Math.min(top, bottom), bottom: Math.max(top, bottom) };
}

const irisNorm = (x: number, y: number, c: Vec, rx: number, ry: number): number => Math.hypot((x - c.x) / rx, (y - c.y) / ry);

/** Grains et marbrures de la sclère. `grain` = couverture (≈ 0,24 × grain de la sclère visible), `mottling` = nombre et force des marbrures. */
export function scleraTexture(g: OpeningGeometry, c: Vec, irisRx: number, irisRy: number, p: NonNullable<Microdetail['scleraTexture']>, seed: number, lod: Lod): { grain: ScleraGrain[]; mottle: ScleraMottle[] } {
  const rnd = mulberry32((seed ^ 0x2c1b3c6d) >>> 0); const b = g.bbox;
  const grain: ScleraGrain[] = []; const mottle: ScleraMottle[] = [];
  const inside = (x: number, y: number, pad: number): boolean => { const s = openingSpanAt(g, x); return !!s && y > s.top + pad && y < s.bottom - pad && irisNorm(x, y, c, irisRx, irisRy) >= 1.08; };
  // Aire visible de la sclère (ouverture moins iris) estimée par 4000 tirages de la boîte : la couverture du grain se rapporte à elle, pas à la boîte.
  const probe = mulberry32((seed ^ 0x51ed270b) >>> 0); let hit = 0;
  for (let i = 0; i < 4000; i++) if (inside(b.x + b.w * probe(), b.y + b.h * probe(), 0)) hit++;
  const area = (hit / 4000) * b.w * b.h;
  if (p.grain > 0 && lod.fine > 0 && area > 0) {
    const r0 = irisRy * 0.0055; const rMean = r0 * 1.3; const n = Math.round((p.grain * 0.24 * area) / (Math.PI * rMean * rMean));
    let kept = 0;
    for (let tries = 0; kept < n && tries < n * 60; tries++) {
      const x = b.x + b.w * rnd(); const y = b.y + b.h * rnd(); const r = r0 * (0.6 + 1.4 * rnd()); const keep = rnd(); const a = 0.09 + 0.14 * rnd();
      if (!inside(x, y, r)) continue;
      kept++; if (keep > lod.fine) continue;
      grain.push({ x, y, r, alpha: a, warm: Math.abs(x - c.x) > irisRx * 1.5 });
    }
  }
  if (p.mottling > 0 && area > 0) {
    const n = 4 + Math.round(p.mottling * 10);
    for (let tries = 0; mottle.length < n && tries < n * 80; tries++) {
      const x = b.x + b.w * rnd(); const y = b.y + b.h * rnd(); const k0 = 0.25 + 0.3 * rnd(); const a = 0.05 + 0.09 * p.mottling * rnd();
      if (!inside(x, y, 0)) continue;
      // La tache ne déborde jamais sur l'iris : son plus grand demi-axe (1,4 k × rayon d'iris) reste à 95 % de la distance au limbe.
      const k = Math.min(k0, ((irisNorm(x, y, c, irisRx, irisRy) - 1) * 0.95) / 1.4); if (k < 0.08) continue;
      mottle.push({ x, y, rx: irisRx * k * 1.4, ry: irisRy * k * 0.9, alpha: a, warm: Math.abs(x - c.x) > irisRx * 1.5 });
    }
  }
  return { grain, mottle };
}
