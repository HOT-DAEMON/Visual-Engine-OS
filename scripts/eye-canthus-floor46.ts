/** Passe 46 — AMPLITUDE MINIMALE VISIBLE des ridules de canthi, mesurée sur le vérificateur : plus petite amplitude (outer = inner) pour laquelle `canthus-lines-visible` ne signale rien, selon la taille de l'œil en pixels et sa forme.
 * Sert à poser la présence des ridules par la visibilité réelle plutôt que par tirage + élagage. Usage : `npx tsx scripts/eye-canthus-floor46.ts [sortie.json]`. */
import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../src';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { featureVariationPatch } from '../src/generation/eye-feature-variation';

const rows: { seed: number; scale: number; px: number; ratio: number; floor: number | null }[] = [];
for (const seed of [1, 6, 16, 20, 25]) for (const scale of [2, 3, 4.5, 6]) {
  const f: any = generateRandomFace(seed, { id: 'f', transform: { x: 400, y: 420, scale }, eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto', eyeFeatureVariation: null } as never);
  const o = f.objects.find((x: any) => x.id.endsWith('eye-left')); const px = o.shape.width * o.transform.scale * scale;
  const un: any = { ...o, ...featureVariationPatch(seed, 'shaded', o, px, undefined, { wear: 1 }, 'auto') }; if (!un.microdetail?.canthusLines) { rows.push({ seed, scale, px: Math.round(px), ratio: +(o.shape.height / o.shape.width).toFixed(2), floor: null }); continue; }
  const okAt = (a: number): boolean => { const e = { ...un, microdetail: { ...un.microdetail, canthusLines: { ...un.microdetail.canthusLines, outer: a, inner: a } } }; const sp = EyeSpec.parse({ ...e, transform: o.transform, id: 'x' }); const r = verifyEye(sp); return !r.warnings.concat(r.failures).some((c) => c.id === 'canthus-lines-visible'); };
  let lo = 0.01, hi = 1; if (!okAt(hi)) { rows.push({ seed, scale, px: Math.round(px), ratio: +(o.shape.height / o.shape.width).toFixed(2), floor: 9 }); continue; }
  for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; if (okAt(mid)) hi = mid; else lo = mid; }
  rows.push({ seed, scale, px: Math.round(px), ratio: +(o.shape.height / o.shape.width).toFixed(2), floor: +hi.toFixed(3) });
}
writeFileSync(process.argv[2] ?? '/tmp/canthus-floor.json', JSON.stringify(rows, null, 1)); console.table(rows);
