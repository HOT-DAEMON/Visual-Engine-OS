/** Itération 22 : nuque cachée par les cheveux (défaut 2 de BODY-JUNCTIONS-21-REMAINING). Pour chaque cas : origine de la cible (`napeSource`), pixels de peau de la nuque de la tête, médiane RGB du cou du corps (G-buffer), et ΔE76 contre la nuque de la tête SANS cheveux (référence). `force` = référence chauve imposée même si la nuque est visible (validation : référence chauve contre vraie nuque). Usage : tsx hidden-nape.ts '<[{"n","arch","seed","yaw","persona","neg"}]>' [sortie.jsonl] */
import { appendFileSync, writeFileSync } from 'node:fs';
import { backFigure } from '../lib/figure-back';
import { backTint } from '../lib/tint-back';
const jobs: Array<{ n: string; arch: string; seed: number; yaw: number; persona?: unknown; neg?: Record<string, unknown> }> = JSON.parse(process.argv[2] ?? '[]'), out = process.argv[3];
if (out) writeFileSync(out, '');
for (const j of jobs) {
  const f = backFigure(j.arch, j.seed, j.yaw, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1 } }, ...(j.persona ? { persona: j.persona as never } : {}), ...(j.neg ?? {}) } as never);
  const t = backTint(f, j.seed), row = { n: j.n, source: f.napeSource, headSkinPx: t.headSkinPx, bodySkinPx: t.bodySkinPx, headRgb: t.headRgb, bodyRgb: t.bodyRgb, dE76: t.dE76, heldOutDE76: t.heldOutDE76, hiddenNapeRef: t.hiddenNapeRef ?? false };
  console.log(JSON.stringify(row)); if (out) appendFileSync(out, JSON.stringify(row) + '\n');
}
