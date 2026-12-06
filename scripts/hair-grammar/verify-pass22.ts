/** Vérification G/A/S de la référence 04 (passe 22) + COMPLÉMENT (masse flottante, fente crâne–cheveux, symétrie) sur TOUTES les références de face × 4 graines ; sortie copiée dans artefacts/hair-engine-pass22/verification-GAS.txt. docs/HAIR-PASS22.md. */
import { generateRandomFace } from '../../src';
import { faceLandmarks } from '../../src/face';
import { HAIR_REFS_FRONT } from '../../src/hair-grammar/repr/builtin-refs-front';
import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';
import { verifyRestitution } from '../../src/hair-grammar/repr/render-verify';
import { verifyRestitutionExtra } from '../../src/hair-grammar/repr/render-verify-extra';
import { FaceParams } from '../../src/schema';
ensureBuiltinRepresentations();
console.log('# verifyRestitution (G/A/S) + verifyRestitutionExtra (masse flottante, fentes crâne–cheveux, symétrie du haut), couche bands, 4 graines');
for (const rep of HAIR_REFS_FRONT) {
  for (const seed of [321, 7, 42, 1000]) {
    const f = generateRandomFace(seed, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
    const lm = faceLandmarks(FaceParams.parse(h.face), h.width, h.height); const v = verifyRestitution(rep, lm, { layers: 'bands' }); const x = verifyRestitutionExtra(rep, lm, { symmetric: false });
    const bad = [...v.geometry.checks, ...v.anatomy.checks, ...v.style.checks, ...x.geometry.checks, ...x.anatomy.checks].filter((c) => !c.ok).map((c) => `${c.name}=${Number(c.value).toFixed(3)} [${c.min},${c.max}]`);
    const m = x.measures; const ms = x.restituted ? `flottante ${m['masse_flottante']!.toFixed(3)} fentes ${m['fentes_crane_nb']} (${m['fentes_crane_H']!.toFixed(3)} H) symétrie-haut ${m['symetrie_haut']!.toFixed(3)} totale ${m['symetrie_totale']!.toFixed(3)}` : 'repli procédural nommé';
    console.log(rep.id.padEnd(28), String(seed).padStart(4), 'restituée', v.restituted, 'ok', v.ok && x.ok, '|', ms, bad.length ? '| ÉCHECS: ' + bad.join(' ; ') : '');
  }
}
