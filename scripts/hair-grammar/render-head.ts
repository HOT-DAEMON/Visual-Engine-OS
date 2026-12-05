import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { ALL_BUILTIN } from '../../src/hair-grammar/repr/builtin';
import { fitYaw } from '../../src/hair-grammar/repr';
import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { FaceParams } from '../../src/schema';

// Chargement EXPLICITE du registre (docs/HAIR-REPR-INIT.md) : le rendu principal ignore en silence une référence non enregistrée.
if (!ensureBuiltinRepresentations().complete) throw new Error('registre des représentations incomplet');

/**
 * Rend UNE représentation restituée sur la tête COMPLÈTE du moteur principal, en grand (outil de diagnostic et d'artefacts).
 * Usage : npx tsx scripts/hair-grammar/render-head.ts <ref-id> <sortie.png> [couleur=#d9a441] [graine=321] [largeur-px=1320] [couches=ribbons|bands|auto] [cadrage=serré|large|xlarge]
 */
const [id, out, col0 = '#d9a441', seedS = '321', widthS = '1320', layers = 'ribbons', framing = 'serré', palettePath = ''] = process.argv.slice(2);
// `palette` (facultatif, passe 21) : tout argument non vide active `hair.reference.colors = 'observed'` (palette observée du profil, `attach-palette.py`) ; sinon rampe du moteur recolorable (`col0`).
const col = col0;
const XWIDE = framing === 'xlarge';   // xlarge : coiffure bien plus large que la tête (touffes jumelles de la réf. 43) : tête réduite, toile carrée
const WIDE = framing === 'large' || XWIDE;   // large : toute la coiffure (chignon haut, longues tresses) tient dans le cadre
if (!id || !out) throw new Error('usage : render-head.ts <ref-id> <sortie.png> [couleur] [graine] [largeur]');
const rep = ALL_BUILTIN.find((r) => r.id === id);
if (!rep?.faithful) throw new Error(`représentation fidèle introuvable : ${id}`);
const f = generateRandomFace(Number(seedS), { id: 'h', transform: XWIDE ? { x: 500, y: 640, scale: 0.62 } : WIDE ? { x: 430, y: 520, scale: 0.9 } : { x: 330, y: 300, scale: 1.25 }, hair: { style: 'bald' as never, color: col, seed: 4 } });
const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height);
const fit = fitYaw(rep.faithful as RibbonProfile, rep.anchor, lm);
host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers, ...(palettePath ? { colors: 'observed' } : {}) } } };
const sc = compileScene({ width: XWIDE ? 1000 : WIDE ? 860 : 660, height: XWIDE ? 1000 : WIDE ? 1000 : 820, background: '#efece6', objects: f.objects } as SceneInput);
if (!sc.ok) throw new Error(sc.issues.join('\n'));
writeFileSync(out, new Resvg(sc.svg, { fitTo: { mode: 'width', value: Number(widthS) } }).render().asPng());
console.log(id, 'lacet', fit.yawDeg, 'écart', fit.gap.toFixed(4));
