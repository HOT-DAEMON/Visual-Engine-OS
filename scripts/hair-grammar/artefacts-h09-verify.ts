import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ALL_BUILTIN } from '../../src/hair-grammar/repr/builtin';
import { verifyRestitution } from '../../src/hair-grammar/repr/render-verify';

/** Résultat de la couche de vérification du rendu (géométrie, anatomie, style) pour h09 (couche bandes), 4 graines → artefacts/hair-refs-h09/07-verification-h09.json */
const rep = ALL_BUILTIN.find((r) => r.id === 'ref-h09-braided_updo')!;
const out = [321, 7, 42, 1000].map((seed) => {
  const f = generateRandomFace(seed, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const v = verifyRestitution(rep, faceLandmarks(FaceParams.parse(h.face), h.width, h.height), { layers: 'bands' });
  return { seed, yawDeg: v.yawDeg, restituted: v.restituted, checks: [...v.geometry.checks, ...v.anatomy.checks, ...v.style.checks].map((c) => ({ name: c.name, ok: c.ok, value: c.value })) };
});
writeFileSync('artefacts/hair-refs-h09/07-verification-h09.json', JSON.stringify(out, null, 1));
console.log(out.map((o) => `${o.seed}: ${o.checks.filter((c) => c.ok).length}/${o.checks.length} contrôles verts, lacet ${o.yawDeg}`).join('\n'));
