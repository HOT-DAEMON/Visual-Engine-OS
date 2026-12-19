/** Passe 46 — DIAGNOSTIC de l'élagage : pour chaque œil, quelles règles de `PRUNE` remettent quelles feuilles à zéro, et sur quelle forme d'œil (rapport hauteur / largeur de l'ouverture). Reproduit la séquence du générateur (détail palpébral déjà posé → variation → élagage).
 * Usage : `npx tsx scripts/eye-prune46.ts [N=30] [mode=rich] [fini=shaded] [sortie.json] [échelle=3]`. */
import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../src';
import { featureVariationPatch } from '../src/generation/eye-feature-variation';
import { pruneLidDetail } from '../src/generation/eye-lid-prune';

const N = Number(process.argv[2] ?? 30); const MODE = (process.argv[3] ?? 'rich') as 'auto' | 'rich'; const FIN = (process.argv[4] ?? 'shaded') as 'shaded' | 'flat' | 'cel'; const OUT = process.argv[5] ?? '/tmp/prune46.json'; const SC = Number(process.argv[6] ?? 3);
const byRule: Record<string, number> = {}; const byClass: Record<string, { eyes: number; canthus: number }> = {}; let eyes = 0, canthusPruned = 0, withCanthus = 0; const cases: unknown[] = [];
for (let s = 1; s <= N; s++) {
  const f: any = generateRandomFace(s, { id: 'f', transform: { x: 400, y: 420, scale: SC }, eyeSource: 'extended4', eyeFinish: FIN, eyeLidDetail: 'auto', eyeFeatureVariation: null } as never);
  for (const o of f.objects.filter((x: any) => x.kind === 'eye')) {
    const tr = o.transform; const px = o.shape.width * (f.fits?.[o.id.endsWith('left') ? 'left' : 'right']?.scale ?? tr.scale); void px;
    const pxe = o.shape.width * tr.scale * SC; const un = { ...o, ...featureVariationPatch(s, FIN, o, pxe, undefined, undefined, MODE) };
    if (!(un as any).microdetail?.canthusLines) continue; withCanthus++; eyes++;
    const { pruned, eye } = pruneLidDetail(un as never, { transform: process.env.PROBE === 'real' ? { ...tr, scale: tr.scale * SC } : tr });
    for (const r of pruned) byRule[r] = (byRule[r] ?? 0) + 1;
    const lost = (eye as any).microdetail?.canthusLines == null || ((eye as any).microdetail?.canthusLines?.outer === 0 && (un as any).microdetail.canthusLines.outer > 0);
    const ratio = o.shape.height / o.shape.width; const cls = ratio < 0.3 ? 'ouverture < 0,30' : ratio < 0.42 ? '0,30–0,42' : '≥ 0,42'; const c = (byClass[cls] ??= { eyes: 0, canthus: 0 }); c.eyes++;
    if (lost) { canthusPruned++; c.canthus++; if (cases.length < 12) cases.push({ seed: s, id: o.id, ratio: +ratio.toFixed(3), pruned, outer: (un as any).microdetail.canthusLines.outer, inner: (un as any).microdetail.canthusLines.inner, px: Math.round(pxe) }); }
  }
}
writeFileSync(OUT, JSON.stringify({ N, MODE, FIN, eyes, withCanthus, canthusPruned, byRule, byClass, cases }, null, 1));
console.log({ eyes, canthusPruned, share: +(canthusPruned / Math.max(1, withCanthus)).toFixed(3) }, byRule, byClass); console.log(JSON.stringify(cases.slice(0, 8)));
