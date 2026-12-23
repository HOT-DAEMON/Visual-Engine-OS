import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { renderHead, defaultFrame } from '../../src/head-turntable';
import { noseCrop } from '../diversity/nose-axes';
import { headSpec, noseGeometryHash, LIGHT } from './probe';

/**
 * RÉGRESSION DE RENDU DU NEZ : empreintes exactes (pixels) de têtes de référence sur les quatre chemins.
 * `check` compare à `tests/fixtures/nose-fingerprints.json` et sort en échec au moindre pixel changé ; `update` réécrit (à justifier).
 * Usage : `npx tsx scripts/nose-audit/fingerprint.ts check|update`.
 */
/** La face 2D ne dépend pas de la famille demandée (graine seule) : une empreinte par fini. */
export const flat = (): Record<string, string> => Object.fromEntries((['veil', 'sculpted'] as const).map((f) => [f, sha(noseCrop(SEED, f, {}).pixels)]));
export const FILE = 'tests/fixtures/nose-fingerprints.json';
export const FAMILIES = ['droit', 'aquilin', 'retrousse', 'epate', 'charnu', 'fin'] as const;
export const SEED = 102;
const sha = (b: ArrayLike<number>): string => createHash('sha1').update(Uint8Array.from(b)).digest('hex').slice(0, 16);

export function fingerprint(family: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, volume] of [['regions3d', false], ['volume', true]] as const) {
    const spec = headSpec(SEED, volume, {}, { noseFamily: family });
    for (const yaw of [0, 35]) out[`${name}-${yaw}`] = sha(renderHead({ yaw, pitch: 0 }, spec, { frame: defaultFrame(420), ss: 1, background: '#ffffff', light: LIGHT }).rgba);
    out[`${name}-geom`] = noseGeometryHash(spec).slice(0, 16);
  }
  return out;
}

if (process.argv[1]?.endsWith('fingerprint.ts')) {
  const now: Record<string, Record<string, string>> = { '2d': flat(), ...Object.fromEntries(FAMILIES.map((f) => [f, fingerprint(f)])) };
  if (process.argv[2] === 'update' || !existsSync(FILE)) {
    mkdirSync('tests/fixtures', { recursive: true }); writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n'); console.log('empreintes écrites', FILE);
  } else {
    const ref = JSON.parse(readFileSync(FILE, 'utf8')) as typeof now;
    const bad = Object.keys(now).flatMap((f) => Object.keys(now[f]!).filter((k) => ref[f]?.[k] !== now[f]![k]).map((k) => `${f}:${k}`));
    console.log(bad.length ? `CHANGÉ (${bad.length}) : ${bad.join(' ')}` : 'identique sur toutes les empreintes');
    process.exitCode = bad.length ? 1 : 0;
  }
}
