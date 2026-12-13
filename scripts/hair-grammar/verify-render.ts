import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { GenFamily } from '../../src/hair-grammar/puff/generated';
import { issuesOf, measure, renderShot } from './lib-render-verify';

/**
 * Vérification de rendu de toutes les familles (docs/HAIR-RENDER-VERIFY-GEN.md). Usage : npx tsx scripts/hair-grammar/verify-render.ts <famille|all> [graines=1..24] [graine-visage=321] [largeur=700] [dossier-png]
 * Sans dossier : métriques seules. Code de sortie 1 si un défaut. Un dégradé (`TIP=#hex`) assouplit l'accord de teinte.
 */
const [famS = 'all', range = '1..24', faceS = '321', widthS = '700', out] = process.argv.slice(2);
const [lo, hi] = range.split('..').map(Number) as [number, number]; const fams: GenFamily[] = famS === 'all' ? ['puff', 'twin', 'braid', 'buns', 'hime', 'sleek', 'bob'] : [famS as GenFamily];
const tip = process.env.TIP; const look = tip ? { tipColor: tip, tipReach: 0.9 } : undefined; if (out) mkdirSync(out, { recursive: true });
let bad = 0; let n = 0; const lines: string[] = [];
for (const fam of fams) for (let seed = lo; seed <= hi; seed++) {
  const A = renderShot(fam, seed, false, { faceSeed: Number(faceS), width: Number(widthS), look }); const B = renderShot(fam, seed, true, { faceSeed: Number(faceS), width: Number(widthS) });
  const C = fam === 'buns' || fam === 'hime' || fam === 'sleek' || fam === 'bob' ? renderShot(fam, seed, false, { faceSeed: Number(faceS), width: Number(widthS), look, plain: true }) : undefined; const { mask: _m, ...m } = measure(A, B, C); void _m; const iss = issuesOf(m, fam, { gradient: !!look }); n++; if (iss.length) bad++;
  if (out) writeFileSync(join(out, `${fam}-${seed}.png`), A.png);
  lines.push(`${fam} ${seed}: ${iss.length ? 'DÉFAUT — ' + iss.join(' ; ') : 'ok'}  ${JSON.stringify(Object.fromEntries(Object.entries(m).filter(([k]) => k !== 'holeAt').map(([k, v]) => [k, +(v as number).toFixed(3)])))}`);
}
console.log(lines.join('\n')); console.log(`${n - bad}/${n} sans défaut de rendu`); process.exit(bad ? 1 : 0);
