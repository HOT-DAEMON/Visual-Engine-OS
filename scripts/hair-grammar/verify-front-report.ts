import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../../src';
import { faceLandmarks } from '../../src/face';
import { HAIR_REFS_FRONT } from '../../src/hair-grammar/repr/builtin-refs-front';
import { verifyRestitution } from '../../src/hair-grammar/repr/render-verify';
import { FaceParams } from '../../src/schema';

/** Rapport de la couche de vérification du rendu (géométrie / anatomie / style) pour les références de face, 4 graines. Usage : npx tsx scripts/hair-grammar/verify-front-report.ts <sortie.json> */
const out = process.argv[2] ?? 'artefacts/hair-pass18/09-verification-08-14.json';
const rows: unknown[] = [];
for (const rep of HAIR_REFS_FRONT) for (const seed of [321, 7, 42, 1000]) {
  const f = generateRandomFace(seed, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const lm = faceLandmarks(FaceParams.parse(h.face), h.width, h.height); const t0 = performance.now(); const v = verifyRestitution(rep, lm, { layers: 'bands' });
  rows.push({ ref: rep.id, seed, restituted: v.restituted, yawDeg: v.yawDeg, contourGap: v.measures['contour_gap'], ms: Math.round(performance.now() - t0),
    checks: Object.fromEntries((['geometry', 'anatomy', 'style'] as const).map((k) => [k, v[k].checks.map((c) => ({ name: c.name, ok: c.ok, value: c.value }))])),
    note: v.restituted ? undefined : 'repli procédural : écart de contour > tolérance (visage trop large pour la référence), rien n\'est déformé' });
}
writeFileSync(out, JSON.stringify(rows, null, 1)); console.log(out, rows.length);
