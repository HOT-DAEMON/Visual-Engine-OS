/** Passe 45 — mesure de la RICHESSE des yeux produits par `generateRandomFace` : pour chaque feuille du schéma `EyeSpec` (après parse, défauts compris), combien de valeurs distinctes et quelle part de la population reste à la valeur par défaut. 
 * Usage : `npx tsx scripts/eye-variety45.ts [N=120] [sortie.json] [auto|off] [échelle=3]` : N visages × 3 finis (galerie `extended4`, `eyeLidDetail: 'auto'`) ; `auto` active `eyeFeatureVariation`. L'échelle 3 allume le détail palpébral fin (≥ 140 px) ; la mesure de départ de la passe 45 avait été prise à 1,6. */
import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../src';
import { EyeSpec } from '../src/schema';

const N = Number(process.argv[2] ?? 120); const OUT = process.argv[3] ?? 'variety45.json'; const FEAT = process.argv[4] === 'auto' || process.argv[4] === 'rich' ? process.argv[4] : null; const SCALE = Number(process.argv[5] ?? 3);
type Leaf = Map<string, string>;
const flat = (v: unknown, p: string, out: Leaf): void => {
  if (v === null || v === undefined) { out.set(p, 'null'); return; }
  if (Array.isArray(v)) { out.set(`${p}#len`, String(v.length)); v.forEach((x, i) => { if (i < 3) flat(x, `${p}[]`, out); }); return; }
  if (typeof v === 'object') { for (const [k, x] of Object.entries(v as object)) flat(x, p ? `${p}.${k}` : k, out); return; }
  out.set(p, typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : String(v));
};
const defaults: Leaf = new Map(); { const d = EyeSpec.parse({ kind: 'eye', id: 'd' }); flat(d, '', defaults); }
const seen = new Map<string, Map<string, number>>(); let eyes = 0;
for (const finish of ['shaded', 'flat', 'cel'] as const) for (let s = 1; s <= N; s++) {
  const f: any = generateRandomFace(s, { id: 'f', transform: { x: 400, y: 420, scale: SCALE }, eyeSource: 'extended4', eyeFinish: finish, eyeLidDetail: 'auto', eyeFeatureVariation: FEAT } as never);
  const o = f.objects.find((x: any) => x.kind === 'eye'); const e = EyeSpec.parse({ ...o, id: 'e', transform: undefined }); const L: Leaf = new Map(); flat(e, '', L); eyes++;
  for (const [k, v] of L) { let m = seen.get(k); if (!m) seen.set(k, (m = new Map())); m.set(v, (m.get(v) ?? 0) + 1); }
}
const rows = [...seen].map(([k, m]) => { const def = defaults.get(k); const total = [...m.values()].reduce((a, b) => a + b, 0); const atDef = def !== undefined ? (m.get(def) ?? 0) / total : NaN; return { leaf: k, distinct: m.size, atDefault: +atDef.toFixed(3), sample: [...m.keys()].slice(0, 4) }; });
const allLeaves = new Set([...defaults.keys(), ...seen.keys()]);
const constant = rows.filter((r) => r.distinct === 1); const mostlyDefault = rows.filter((r) => r.distinct > 1 && r.atDefault >= 0.9);
const byComp = (p: string): string => p.split(/[.[#]/)[0]!;
const cnt = (a: typeof rows): Record<string, number> => a.reduce((acc: Record<string, number>, r) => { const c = byComp(r.leaf); acc[c] = (acc[c] ?? 0) + 1; return acc; }, {});
writeFileSync(OUT, JSON.stringify({ eyes, leaves: allLeaves.size, constant: constant.length, mostlyDefault: mostlyDefault.length, constantByComponent: cnt(constant), mostlyDefaultByComponent: cnt(mostlyDefault), constantList: constant.map((r) => `${r.leaf}=${r.sample[0]}`), mostlyDefaultList: mostlyDefault.map((r) => `${r.leaf} (${r.distinct} val, ${r.atDefault} def)`) }, null, 1));
console.log({ eyes, leaves: allLeaves.size, constant: constant.length, mostlyDefault: mostlyDefault.length });
