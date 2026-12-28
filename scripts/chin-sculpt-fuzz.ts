/**
 * Banc du menton sculpté : contrôles géométriques, anatomiques et de style (`src/verify/chin.ts`) sur des visages tirés, un tiers ordinaires,
 * un tiers en grande variété, un tiers poussés (déviation, double menton, expression, mâchoire ouverte). Aucune image n'est produite.
 * Usage : `npx tsx scripts/chin-sculpt-fuzz.ts [nombre]`. Code de sortie 1 si un contrôle `error` échoue.
 */
import { generateRandomFace } from '../src';
import { checkChin } from '../src/verify';

const n = Number(process.argv[2] ?? 2000);
const failures = new Map<string, number[]>();
const t0 = Date.now();
for (let seed = 1; seed <= n; seed++) {
  const mode = seed % 3;
  const push = mode === 2 ? { asymmetry: { chinShift: seed % 2 ? 0.04 : -0.04 }, jaw: { submental: 0.9 }, softTissue: { fat: 0.8 }, mouth: { open: (seed % 5) / 5 }, deform: { expression: { disdain: 0.8 }, articulation: { jawShift: seed % 4 ? 0.8 : -0.8 } } } : {};
  const face = generateRandomFace(seed, { structure: { patch: push as never }, ...(mode === 1 ? { variety: 'wide' as never } : {}), anatomy: { chin: { finish: 'sculpted' } } });
  for (const c of checkChin(face)) if (!c.ok) {
    const k = `${c.severity} ${c.layer} ${c.id}`;
    failures.set(k, [...(failures.get(k) ?? []), seed]);
  }
}
console.log(`${n} visages en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
for (const [k, seeds] of failures) console.log(`${k} : ${seeds.length} (graines ${seeds.slice(0, 8).join(', ')}…)`);
if (failures.size === 0) console.log('aucune violation');
if ([...failures.keys()].some((k) => k.startsWith('error'))) process.exit(1);
