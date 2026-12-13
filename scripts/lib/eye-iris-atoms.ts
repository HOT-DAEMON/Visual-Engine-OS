import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src';
import { openingGeometry } from '../../src/geometry/eye';
import { resolveEye } from '../../src/render/eye/eye';
import { irisCenter, irisRadii } from '../../src/render/eye/helpers';
import { EyeSpec } from '../../src/schema';

/**
 * MESURE ATOMIQUE D'UN ŒIL DU MOTEUR (passe 12) : l'œil est rendu en grand (échelle `K`), puis `scripts/eye-refs/extract_iris_atoms.py --png` applique les MÊMES détecteurs
 * que sur les références (fentes, cellules, étoiles, anneau, part sombre par bande). Aucune formule dupliquée côté TypeScript : un seul détecteur, deux sources.
 */
export interface AtomMetrics {
  readonly darkByBand: { rho: number[]; darkShare: number; lum: number | null }[];
  readonly slits: { persistentCount: number; meanWidthDeg: number | null; meanDepth: number | null; meanDriftPerRho?: number | null };
  readonly cells: { count: number; areaMedian: number; areaCV: number; areaP10: number; areaP90: number; elongationMedian: number | null; solidityMedian: number | null };
  readonly stars: { count: number; top: { feretOverR: number; rho: number }[]; feretTop6Mean: number | null };
  /** Passe 41 : ÉTOILES SEULES (longueur radiale / largeur tangentielle à mi-hauteur de chaque pic, halos et anneaux exclus). */
  readonly starExtents: { count: number; lenMedian: number | null; widMedian: number | null; lenP25: number | null; lenP75: number | null; stars: { angDeg: number; rho: number; lenOverR: number; widOverR: number }[] };
  readonly ring: { ringRho: number; ringWidthRho: number; angularDashes: number };
  /** Passe 35 (EYE-04O) : variation angulaire de l'énergie des fibres (moitié basse de l'iris). */
  readonly sectors: { cv: number; minOverMax: number; meanEnergy: number; sectors: number[] };
}
const W = 1000, H = 700, K = 3.2;
export function renderEyePng(input: Record<string, unknown>, k = K, light?: { azimuthDeg: number; elevationDeg: number }): { png: Buffer; cx: number; cy: number; rx: number; ry: number } {
  const eye = resolveEye(EyeSpec.parse({ ...input, eyebrow: null })); const g = openingGeometry(eye.shape, eye.canthi);
  const r: any = compileScene({ width: W, height: H, background: '#f4ede6', ...(light ? { light } : {}), objects: [{ kind: 'eye', id: 'a', transform: { x: W / 2, y: H / 2, scale: k }, ...input, eyebrow: null }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  const png = Buffer.from(new Resvg(r.svg as string, { fitTo: { mode: 'width', value: W } }).render().asPng());
  const c = irisCenter(eye, g); const { rx, ry } = irisRadii(eye);
  return { png, cx: W / 2 + c.x * k, cy: H / 2 + c.y * k, rx: rx * k, ry: ry * k };
}
export function atomMetrics(input: Record<string, unknown>, k = K): AtomMetrics {
  const m = renderEyePng(input, k); const dir = mkdtempSync(join(tmpdir(), 'atoms-')); const f = join(dir, 'e.png'); writeFileSync(f, m.png);
  return JSON.parse(execFileSync('python3', ['scripts/eye-refs/extract_iris_atoms.py', '--png', f, String(m.cx), String(m.cy), String(m.rx), String(m.ry)], { encoding: 'utf8' })) as AtomMetrics;
}

/** Passe 36 : UN détecteur de fibres (`sectors` = EYE-04O, `rings` = EYE-04N) sur un rendu du moteur, sous une lumière donnée — même code Python que pour les références (`extract_iris_atoms.py --png … <détecteur>`). */
export function fibreMetric<T = unknown>(input: Record<string, unknown>, which: 'sectors' | 'rings' | 'coherence' | 'relief', light?: { azimuthDeg: number; elevationDeg: number }): T {
  const m = renderEyePng(input, K, light); const dir = mkdtempSync(join(tmpdir(), 'fib-')); const f = join(dir, 'e.png'); writeFileSync(f, m.png);
  return JSON.parse(execFileSync('python3', ['scripts/eye-refs/extract_iris_atoms.py', '--png', f, String(m.cx), String(m.cy), String(m.rx), String(m.ry), which], { encoding: 'utf8' })) as T;
}

/**
 * Passe 41 : les détecteurs de CELLULES (arêtes de Canny) dépendent de la résolution : un iris rendu à 288 px de rayon (K = 3,2) montre plus d'arêtes que la photo de 118 px.
 * Pour comparer à une référence on rend donc le moteur AU RAYON D'IRIS DE LA RÉFÉRENCE (`refRadiusPx`).
 */
export function atomMetricsAtRefResolution(input: Record<string, unknown>, refRadiusPx: number): AtomMetrics {
  const probe = renderEyePng(input, K); const k = (K * refRadiusPx) / ((probe.rx + probe.ry) / 2);
  return atomMetrics(input, k);
}
