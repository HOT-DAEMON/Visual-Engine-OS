/** Passe 46 — COMPARE les trois modes (`null` / `'auto'` / `'rich'`) sur les MÊMES visages : règles de `verifyEye` en échec (erreur ou avertissement) par règle, feuilles remises à zéro par l'élagage, erreurs de schéma.
 * Usage : `npx tsx scripts/eye-modes46.ts [N=10] [fini=shaded] [sortie.json] [échelle=3] [première graine=1]`. */
import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../src';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';

const N = Number(process.argv[2] ?? 10); const FIN = (process.argv[3] ?? 'shaded') as 'shaded' | 'flat' | 'cel'; const OUT = process.argv[4] ?? '/tmp/modes46.json'; const SC = Number(process.argv[5] ?? 3); const S0 = Number(process.argv[6] ?? 1);
const MODES = [null, 'auto', 'rich'] as const; const res: Record<string, { eyes: number; schemaErrors: number; rules: Record<string, number> }> = {};
for (const m of MODES) res[String(m)] = { eyes: 0, schemaErrors: 0, rules: {} };
for (let s = S0; s < S0 + N; s++) for (const m of MODES) {
  const f: any = generateRandomFace(s, { id: 'f', transform: { x: 400, y: 420, scale: SC }, eyeSource: 'extended4', eyeFinish: FIN, eyeLidDetail: 'auto', eyeFeatureVariation: m } as never);
  for (const o of f.objects.filter((x: any) => x.kind === 'eye')) {
    const r = res[String(m)]!; r.eyes++; const sp = EyeSpec.safeParse({ ...o, id: 'e' }); if (!sp.success) { r.schemaErrors++; continue; }
    const v = verifyEye(sp.data); for (const c of [...v.failures, ...v.warnings]) r.rules[c.id] = (r.rules[c.id] ?? 0) + 1;
  }
}
writeFileSync(OUT, JSON.stringify(res, null, 1));
const all = new Set(MODES.flatMap((m) => Object.keys(res[String(m)]!.rules)));
console.log('mode      yeux  schéma-KO  règles en échec (total)'); for (const m of MODES) { const r = res[String(m)]!; console.log(String(m).padEnd(8), String(r.eyes).padStart(5), String(r.schemaErrors).padStart(9), String(Object.values(r.rules).reduce((a, b) => a + b, 0)).padStart(10)); }
for (const id of [...all].sort()) { const row = MODES.map((m) => res[String(m)]!.rules[id] ?? 0); if (row[2]! > row[0]! || row[1]! > row[0]!) console.log(' ', id.padEnd(42), row.join(' / ')); }
