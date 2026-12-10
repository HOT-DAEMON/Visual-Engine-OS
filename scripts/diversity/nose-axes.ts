import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../../src';
import { faceLandmarks, noseGeometry } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { rasterPixels } from '../lib/raster';
import { numericAxes } from './coverage-lib';

/**
 * PREUVE PAR AXE DU NEZ (`docs/TODO-RENFORCEMENT.md` : « chaque fonctionnalité doit avoir une preuve visuelle »). Même visage, même lumière : un seul axe passe de la borne
 * basse à la borne haute du schéma ; on compte les pixels qui changent dans un cadre de 260 × 400 px qui va de la racine du nez au philtrum (Δ somme RGB > 24).
 * Seuil de visibilité : 0,25 % du cadre (≈ 260 px) : la plus petite structure (une narine) y est visible. Usage : `npx tsx scripts/diversity/nose-axes.ts <veil|sculpted> <dossier> [graine] [filtre-regexp]`
 * Écrit `<dossier>/<finish>.json` (tableau des mesures).
 */
/** Un axe est visible DE PROFIL quand il déplace le profil du nez d'au moins 0,4 % de la hauteur de tête. */
export const PROFILE_VISIBLE = 0.004;
export const FRAME_W = 260, FRAME_H = 400, VISIBLE_PX = Math.round(FRAME_W * FRAME_H * 0.0025);
const W = 600, H = 700, SC = 1.9;
/** Axes sans effet tant qu'une condition manque : on pose la condition (une arête droite n'a pas de courbure à régler). */
export const PRECONDITIONS: Record<string, Record<string, unknown>> = {
  'dorsum.curvature': { 'dorsum.shape': 'convex' },
  'dorsum.deviation': { 'dorsum.shape': 'asymmetric' },
  'morph.bridge.humpAt': { 'morph.bridge.hump': 0.8 },
};

export function noseCrop(seed: number, finish: 'veil' | 'sculpted', edit: Record<string, unknown>): { pixels: Uint8Array } {
  const probe = generateRandomFace(seed, { id: 'f', hairEngine: 'classic' });
  const lm = faceLandmarks(probe.params, probe.width, probe.height);
  const F = generateRandomFace(seed, { id: 'f', hairEngine: 'classic', hair: { style: 'bald' } as never, facialHair: { beard: 'none', mustache: 'none' } as never, transform: { x: W / 2, y: H / 2 - ((lm.eyeY + lm.lips.topY) / 2) * SC, scale: SC } });
  const host = F.objects[0] as { face: Record<string, any> };
  const face = structuredClone(host.face);
  face.nose.finish = finish;
  for (const [path, v] of Object.entries(edit)) {
    const keys = path.split('.');
    let c = face.nose;
    for (const k of keys.slice(0, -1)) c = c[k];
    c[keys[keys.length - 1]!] = v;
  }
  const r = compileScene({ width: W, height: H, background: '#ffffff', objects: [{ ...host, face }, ...F.objects.slice(1)] } as never);
  if (!r.ok) throw new Error(r.issues.join(' ; '));
  const full = rasterPixels(r.svg);
  const x0 = (full.width - FRAME_W) / 2, y0 = (full.height - FRAME_H) / 2;
  const out = new Uint8Array(FRAME_W * FRAME_H * 4);
  for (let y = 0; y < FRAME_H; y++) out.set(full.pixels.subarray(((y0 + y) * full.width + x0) * 4, ((y0 + y) * full.width + x0 + FRAME_W) * 4), y * FRAME_W * 4);
  return { pixels: out };
}

/**
 * Écart maximal entre les profils du nez de deux réglages d'un même axe, rapporté à la hauteur de la tête (mesure géométrique, sans rendu).
 * Les points du profil sont échantillonnés identiquement pour tous les réglages : on les compare un à un.
 */
export function profileShift(seed: number, edit: Record<string, unknown>, other: Record<string, unknown>): number {
  const F = generateRandomFace(seed, { id: 'f', hairEngine: 'classic' });
  const shape = (e: Record<string, unknown>): readonly { x: number; y: number }[] => {
    const p = structuredClone(F.params) as Record<string, any>;
    for (const [path, v] of Object.entries(e)) {
      const keys = path.split('.');
      let c = p.nose;
      for (const k of keys.slice(0, -1)) c = c[k];
      c[keys[keys.length - 1]!] = v;
    }
    const face = FaceParams.parse(p);
    return noseGeometry(face, faceLandmarks(face, F.width, F.height)).profile;
  };
  const A = shape(edit), B = shape(other);
  return Math.max(...A.map((q, i) => Math.hypot(q.x - (B[i] as { x: number; y: number }).x, q.y - (B[i] as { x: number; y: number }).y))) / F.height;
}

export function changedPixels(a: Uint8Array, b: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 24) n++;
  return n;
}

if (process.argv[1]?.endsWith('nose-axes.ts')) {
  const finish = (process.argv[2] ?? 'sculpted') as 'veil' | 'sculpted';
  const dir = process.argv[3] ?? 'artefacts/nez-grammaire/axes';
  const seed = Number(process.argv[4] ?? 102);
  mkdirSync(dir, { recursive: true });
  const only = process.argv[5] ? new RegExp(process.argv[5]) : null;
  const axes = numericAxes().filter((a) => a.path.startsWith('nose.')).map((a) => ({ ...a, path: a.path.slice(5) })).filter((a) => !only || only.test(a.path));
  const rows = axes.map((a) => {
    const pre = PRECONDITIONS[a.path] ?? {};
    const px = changedPixels(noseCrop(seed, finish, { ...pre, [a.path]: a.lo }).pixels, noseCrop(seed, finish, { ...pre, [a.path]: a.hi }).pixels);
    const shift = profileShift(seed, { ...pre, [a.path]: a.lo }, { ...pre, [a.path]: a.hi });
    return { path: a.path, lo: a.lo, hi: a.hi, px, visible: px >= VISIBLE_PX, profileShift: Math.round(shift * 10000) / 10000, profileVisible: shift >= PROFILE_VISIBLE };
  });
  if (!only) writeFileSync(`${dir}/${finish}.json`, JSON.stringify({ seed, finish, frame: [FRAME_W, FRAME_H], thresholdPx: VISIBLE_PX, rows }, null, 1));
  console.log(finish, 'axes', rows.length, 'visibles', rows.filter((r) => r.visible).length);
  for (const r of rows.filter((x) => !x.visible)) console.log(r.profileVisible ? '  profil seul ' : '  invisible   ', r.px, 'px', r.profileShift, r.path);
}
