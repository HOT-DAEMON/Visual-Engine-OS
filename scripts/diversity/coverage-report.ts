import { writeFileSync } from 'node:fs';
import { type Coverage, coverageOf, numericAxes, sampleFaces } from './coverage-lib';

/**
 * RAPPORT DE COUVERTURE par composant : générateur historique contre `variety`, mêmes graines. Écrit un JSON (consommé par `docs/FACE-VARIETY.md`).
 * Un axe « figé » a un intervalle P1–P99 nul ; la couverture est (P99 − P1) / plage permise par le schéma.
 * Usage : `npx tsx scripts/diversity/coverage-report.ts [N] [sortie.json]`
 */
export const COMPONENT = (path: string): string => (path.includes('.') ? path.split('.')[0]! : /^(jawWidth|chinWidth|templeY|jawY|eyeLine|eyeGap)$/.test(path) ? 'proportions' : 'autre');
export interface ComponentStats { readonly component: string; readonly axes: number; readonly frozen: number; readonly medianShare: number }

export function statsOf(rows: readonly Coverage[]): ComponentStats[] {
  const by = new Map<string, Coverage[]>();
  for (const r of rows) (by.get(COMPONENT(r.path)) ?? by.set(COMPONENT(r.path), []).get(COMPONENT(r.path))!).push(r);
  return [...by].map(([component, v]) => ({ component, axes: v.length, frozen: v.filter((a) => a.share === 0).length, medianShare: Math.round(v.map((a) => a.share).sort((a, b) => a - b)[Math.floor(v.length / 2)]! * 100) / 100 }));
}

if (process.argv[1]?.endsWith('coverage-report.ts')) {
  const n = Number(process.argv[2] ?? 600);
  const axes = numericAxes().filter((a) => COMPONENT(a.path) !== 'autre' && !/^(hair|facialHair|skin|skinMaterial|lighting|stylization|asymmetry\.(?!mouth))/.test(a.path));
  const legacy = coverageOf(sampleFaces(n), axes);
  const wide = coverageOf(sampleFaces(n, { variety: 'wide' }), axes);
  const extreme = coverageOf(sampleFaces(n, { variety: 'extreme' }), axes);
  const out = { n, legacy: statsOf(legacy), wide: statsOf(wide), extreme: statsOf(extreme), axes: axes.map((a, i) => ({ path: a.path, legacy: legacy[i]!.share, wide: wide[i]!.share, extreme: extreme[i]!.share })) };
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
  const line = (s: ComponentStats[], c: string): string => { const r = s.find((x) => x.component === c); return r ? `${r.frozen}/${r.axes} figés, couverture médiane ${r.medianShare}` : '-'; };
  for (const c of [...new Set(legacy.map((r) => COMPONENT(r.path)))]) console.log(c.padEnd(12), '| historique', line(out.legacy, c), '| wide', line(out.wide, c), '| extreme', line(out.extreme, c));
}
