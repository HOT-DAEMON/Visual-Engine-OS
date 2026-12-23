import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { noseRegistry, probes, PRECONDITIONS } from './registry';
import { effect, PATHS, type Effect, type Path } from './probe';

/**
 * CAMPAGNE DE CONSOMMATION (spec §6, §10.3 « 100 % des paramètres »). Reprend où elle s'est arrêtée.
 * Usage : `npx tsx scripts/nose-audit/consumption.ts [graine] [secondes]` → `artefacts/nez-couverture/consommation-<graine>.jsonl`.
 */
export const OUT = 'artefacts/nez-couverture';
export interface Row { readonly path: string; readonly lo: unknown; readonly hi: unknown; readonly route: Path; readonly effect: Effect | null; readonly error?: string }

export const rowsOf = (seed: number): Row[] => {
  const f = `${OUT}/consommation-${seed}.jsonl`;
  return existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row) : [];
};

if (process.argv[1]?.endsWith('consumption.ts')) {
  const seed = Number(process.argv[2] ?? 102), budget = Number(process.argv[3] ?? 270) * 1000, start = Date.now();
  mkdirSync(OUT, { recursive: true });
  const done = new Set(rowsOf(seed).map((r) => `${r.path}|${String(r.hi)}|${r.route}`));
  let left = 0;
  for (const leaf of noseRegistry()) {
    if (leaf.path === 'finish') continue;   // sélecteur de chemin, pas un paramètre de forme
    const pre = PRECONDITIONS[leaf.path] ?? {};
    for (const [lo, hi] of probes(leaf)) for (const route of PATHS) {
      // Les paramètres volumétriques n'existent que dans le volume : les autres chemins ne les lisent pas (traçage statique).
      if (leaf.path.startsWith('volume.') && route !== 'volume') continue;
      if (done.has(`${leaf.path}|${String(hi)}|${route}`)) continue;
      if (Date.now() - start > budget) { left++; continue; }
      let row: Row;
      try { row = { path: leaf.path, lo, hi, route, effect: effect(route, seed, { ...pre, [leaf.path]: lo }, { ...pre, [leaf.path]: hi }) }; }
      catch (e) { row = { path: leaf.path, lo, hi, route, effect: null, error: String((e as Error).message).slice(0, 200) }; }
      appendFileSync(`${OUT}/consommation-${seed}.jsonl`, JSON.stringify(row) + '\n');
    }
  }
  console.log(`graine ${seed} : ${rowsOf(seed).length} mesures, ${left} restantes`);
}
