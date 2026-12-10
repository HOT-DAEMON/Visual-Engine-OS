import { mkdirSync, writeFileSync } from 'node:fs';
import { generateRandomFace, verifyProfile, type RandomFaceOptions } from '../../src';
import { checkNoseMorphology, verifyFace } from '../../src/verify';

/**
 * CAMPAGNE DE VALIDITÉ (`docs/TODO-RENFORCEMENT.md` : NOSE-GEO-01/02, NOSE-RND-08 et la couche de cohérence anatomique) : N visages par amplitude, trois niveaux de contrôle.
 *  1. nez composé : `checkNoseMorphology` (géométrie, anatomie, style) ; 2. profil du crâne : `verifyProfile` ; 3. vérification complète du dépôt : `verifyFace`.
 * Rien n'est corrigé en silence : chaque échec est compté avec ses graines d'exemple. Usage : `npx tsx scripts/diversity/campaign.ts <historique|natural|wide|extreme> [N nez] [N profil] [N complet] [dossier]`
 */
const amp = process.argv[2] ?? 'wide';
const [nNose, nProfile, nFull] = [Number(process.argv[3] ?? 1000), Number(process.argv[4] ?? 400), Number(process.argv[5] ?? 100)];
const dir = process.argv[6] ?? 'artefacts/nez-grammaire/rapports';
const options: RandomFaceOptions = amp === 'historique' ? {} : { variety: amp as 'natural' | 'wide' | 'extreme' };

interface Tally { run: number; errors: number; failed: number; byRule: Record<string, { count: number; seeds: number[] }> }
const tally = (): Tally => ({ run: 0, errors: 0, failed: 0, byRule: {} });
const note = (t: Tally, id: string, seed: number): void => { const r = (t.byRule[id] ??= { count: 0, seeds: [] }); r.count++; if (r.seeds.length < 3) r.seeds.push(seed); };

function run(n: number, check: (seed: number) => { id: string; blocking: boolean }[]): Tally {
  const t = tally();
  for (let s = 1; s <= n; s++) {
    t.run++;
    try {
      const fails = check(s);
      for (const f of fails) note(t, f.id, s);
      if (fails.some((f) => f.blocking)) t.failed++;
    } catch { t.errors++; }
  }
  return t;
}

const t0 = Date.now();
const nose = amp === 'historique' ? null : run(nNose, (s) => checkNoseMorphology(generateRandomFace(s, options)).filter((c) => !c.ok).map((c) => ({ id: c.id, blocking: c.severity === 'error' })));
const profile = run(nProfile, (s) => verifyProfile(generateRandomFace(s, options).params).failures.map((f) => ({ id: f.id, blocking: true })));
const full = run(nFull, (s) => (verifyFace(generateRandomFace(s, options)).failures ?? []).map((f) => ({ id: f.id, blocking: true })));
const report = { amplitude: amp, seconds: Math.round((Date.now() - t0) / 100) / 10, nose, profile, full };
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/campagne-${amp}.json`, JSON.stringify(report, null, 1));
const line = (name: string, t: Tally | null): string => (t ? `${name}: ${t.failed}/${t.run} en échec, ${t.errors} erreurs ${JSON.stringify(Object.fromEntries(Object.entries(t.byRule).map(([k, v]) => [k, v.count])))}` : `${name}: —`);
console.log(amp, report.seconds + 's\n ', line('nez', nose), '\n ', line('profil', profile), '\n ', line('complet', full));
