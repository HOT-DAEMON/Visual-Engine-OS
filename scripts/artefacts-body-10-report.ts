/** `npx tsx scripts/artefacts-body-10-report.ts > artefacts/body-10/rapport-verification.md` — les 8 contrôles de la main (itération 10) sur les 13 archétypes + détail adultMale. */
import { ARCHETYPES, type BodyInput } from '../src/body';
import { bodyVolumes } from '../src/body/volume';
import { handChecks10 } from '../src/verify/body-10';
import { bodyHost } from './lib/body-host';

const H = bodyHost(), names = Object.keys(ARCHETYPES), rows = new Map<string, string[]>(), detail: string[] = [];
for (const n of names) {
  const raw = (ARCHETYPES as Record<string, unknown>)[n] as BodyInput, cs = handChecks10(bodyVolumes(raw, H.a, {}), raw, H.a);
  for (const c of cs) { const r = rows.get(c.id) ?? []; r.push(!c.ok ? '✗' : c.detail.startsWith('non applicable') ? 'n/a' : '✓'); rows.set(c.id, r); if (n === 'adultMale') detail.push(`- \`${c.id}\` — ${c.detail}`); }
}
console.log(`# Itération 10 — rapport de vérification des mains\n\nGénéré par \`scripts/artefacts-body-10-report.ts\`. ✓ réussi · ✗ échec · n/a non applicable (style non prouvé : palier 2 de musculature non atteint).\n`);
console.log(`| contrôle | ${names.join(' | ')} |\n|---|${names.map(() => ':-:').join('|')}|`);
for (const [id, r] of rows) console.log(`| \`${id}\` | ${r.join(' | ')} |`);
console.log(`\n## Détail, adultMale\n\n${detail.join('\n')}`);
