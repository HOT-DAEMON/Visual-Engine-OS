/** Vérification G/A/S des références segmentées de la passe 21 (16, 41) sur 4 graines ; sortie copiée dans artefacts/hair-engine-pass21/verification-GAS.txt. docs/HAIR-SEGMENT.md. */
import { generateRandomFace } from '../../src';
import { faceLandmarks } from '../../src/face';
import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';
import { getRepresentation } from '../../src/hair-grammar/repr/registry';
import { verifyRestitution } from '../../src/hair-grammar/repr/render-verify';
import { FaceParams } from '../../src/schema';
ensureBuiltinRepresentations();
for (const id of ['ref-h16-blond_curl_crown', 'ref-h41-braided_locks_center']) {
  const rep = getRepresentation(id)!;
  for (const seed of [321, 7, 42, 1000]) {
    const f = generateRandomFace(seed, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
    const lm = faceLandmarks(FaceParams.parse(h.face), h.width, h.height); const v = verifyRestitution(rep, lm, { layers: 'bands' });
    const bad = [...v.geometry.checks, ...v.anatomy.checks, ...v.style.checks].filter((c) => !c.ok).map((c) => `${c.name}=${Number(c.value).toFixed(3)} [${c.min},${c.max}]`);
    console.log(id, seed, 'restituée', v.restituted, 'écart', Number(v.measures['contour_gap']).toFixed(4), 'ok', v.ok, bad.length ? 'ÉCHECS: ' + bad.join(' | ') : '');
  }
}
