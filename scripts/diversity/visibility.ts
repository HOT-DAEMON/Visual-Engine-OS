import { writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../../src';
import { rasterPixels } from '../lib/raster';
import { numericAxes, readPath, type Axis } from './coverage-lib';

/**
 * VISIBILITÉ DES AXES (tous composants hors nez, cheveux, peau, lumière) : un seul axe passe de sa borne basse à sa borne haute DU SCHÉMA,
 * même graine, tête entière chauve (et cheveux absents) ; on compte les pixels qui changent (Δ somme RGB > 24).
 * Usage : `npx tsx scripts/diversity/visibility.ts [classic|structured] [sortie.json]`
 */
export const GROUPS = /^(jawWidth|chinWidth|templeY|jawY|eyeLine|eyeGap|chin\.|jaw\.|mouth\.|ears\.|cheek\.|mandible\.|softTissue\.|asymmetry\.|neck\.)/;
const W = 360, H = 480, SEEDS = [77, 1203];

export function pixelsOf(seed: number, engine: 'classic' | 'structured', edit: Record<string, number>): Uint8Array {
  const F = generateRandomFace(seed, { id: 'f', transform: { x: W / 2, y: H * 0.45, scale: 0.85 }, hair: { style: 'bald' } as never, facialHair: { beard: 'none', mustache: 'none' } as never });
  const host = F.objects[0] as { face: Record<string, any> };
  const face = structuredClone(host.face);
  face.anatomyEngine = engine;
  // Bouche entrouverte : sans cela les axes de l'intérieur de la bouche seraient jugés invisibles à tort.
  face.mouth.open = 0.45;
  for (const [path, v] of Object.entries(edit)) {
    const keys = path.split('.');
    let c = face;
    for (const k of keys.slice(0, -1)) c = c[k];
    c[keys[keys.length - 1]!] = v;
  }
  const r = compileScene({ width: W, height: H, background: '#ffffff', objects: [{ ...host, face }, ...F.objects.slice(1)] } as never);
  if (!r.ok) throw new Error(r.issues.join(' ; '));
  return rasterPixels(r.svg).pixels;
}

export function changed(a: Uint8Array, b: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 24) n++;
  return n;
}

export function visibilityOf(axis: Axis, engine: 'classic' | 'structured'): number {
  let sum = 0, used = 0;
  for (const seed of SEEDS) {
    try { sum += changed(pixelsOf(seed, engine, { [axis.path]: axis.lo }), pixelsOf(seed, engine, { [axis.path]: axis.hi })); used++; } catch { /* borne refusée par la scène pour cette graine : comptée comme absente */ }
  }
  return used ? Math.round(sum / used) : -1;
}

if (process.argv[1]?.endsWith('visibility.ts')) {
  const engine = (process.argv[2] ?? 'classic') as 'classic' | 'structured';
  const face = generateRandomFace(SEEDS[0]!).params;
  const axes = numericAxes().filter((a) => GROUPS.test(a.path) && typeof readPath(face, a.path) === 'number');
  const rows = axes.map((a) => ({ path: a.path, lo: a.lo, hi: a.hi, px: visibilityOf(a, engine) }));
  rows.sort((a, b) => b.px - a.px);
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(rows, null, 1));
  for (const r of rows) console.log(String(r.px).padStart(6), r.path, `[${r.lo} ; ${r.hi}]`);
}
