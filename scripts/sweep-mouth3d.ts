// Balayage systématique (géométrie + anatomie, sans rendu) : npx tsx scripts/sweep-mouth3d.ts
// Couvre : toutes les PAIRES d'expressions, la matrice menton × mâchoire × expression, et la diversité du générateur.
import { assemble, express, EXPRESSIONS, generateMouth, type ExpressionName, type Mouth3DInput } from '../src/mouth3d';
import { checkAnatomy } from '../src/mouth3d/verify/anatomy';
import { checkGeometry } from '../src/mouth3d/verify/geometry';

const failures = new Map<string, string[]>();
let count = 0;
function probe(label: string, q: Mouth3DInput): void {
  count++;
  const A = assemble(q);
  for (const c of [...checkGeometry(A), ...checkAnatomy(A)]) if (!c.ok) failures.set(c.id, [...(failures.get(c.id) ?? []), `${label} (${c.value})`]);
}
const names = Object.keys(EXPRESSIONS) as ExpressionName[];
names.forEach((a, i) => names.slice(i + 1).forEach((b) => probe(`${a}+${b}`, express({}, [{ name: a }, { name: b }]))));
for (const chin of [-1, 0, 1]) for (const open of [0, 0.5, 1]) for (const name of names) probe(`menton ${chin} · mâchoire ${open} · ${name}`, express({ cheeks: { chin }, jaw: { open } }, [{ name }]));

console.log(`${count} poses contrôlées, ${names.length} expressions`);
for (const [id, list] of failures) console.log(`✗ ${id} : ${list.length} échec(s), ex. ${list.slice(0, 3).join(' ; ')}`);

// Diversité : plus proche voisin, sur un descripteur de forme normalisé, parmi 400 bouches.
const D = Array.from({ length: 400 }, (_, i) => {
  const m = generateMouth(i + 1).mouth, L = m.lips!, T = m.teeth!, G = m.gums!, C = m.cheeks!;
  return [(L.width! - 36) / 36, (L.upper! - 3) / 11, (L.lower! - 4) / 12, L.projection! / 2, L.cupid!, L.tubercle!, L.curve! / 2, L.asymmetry ?? 0, (T.size! - 0.75) * 2, T.irregularity ?? 0, T.yellowing ?? 0, G.margin ?? 0.5, C.fat ?? 0.5, (C.chin ?? 0) / 2, m.nose?.width ?? 0.5, m.tongue?.width ?? 0.5];
});
const nn = D.map((a, i) => Math.min(...D.map((b, j) => (i === j ? Infinity : Math.hypot(...a.map((x, k) => x - b[k]!)))))).sort((a, b) => a - b);
console.log(`diversité (16 traits, 400 graines) : voisin le plus proche min ${nn[0]!.toFixed(3)}, médiane ${nn[200]!.toFixed(3)}`);
process.exitCode = failures.size ? 1 : 0;
