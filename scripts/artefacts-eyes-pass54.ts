import { mkdirSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { generateRandomFace } from '../src';
import { isolatedEye } from './eye-iris-fidelity';
import { applyIrisFamily, irisFamilyForSeed, irisVariantForSeed } from '../src/generation/eye-iris-pipeline';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { irisEntry } from '../src/generation/eye-iris-registry';
import { PHOTO5_IRIS_FAMILIES } from '../src/generation/eye-iris-families-photo5';
import { varyIris, irisAxesOf } from '../src/generation/eye-iris-variation';
import { mulberry32 } from '../src/core/prng';
import { png, sheet } from './artefacts-eyes-pass51';

/**
 * Preuves visuelles de la passe 54 : `tsx scripts/artefacts-eyes-pass54.ts [tetes|juge|rotation]` -> artefacts/eyes-pass54.
 * Comparaison iris / références : `tsx scripts/eye-iris-fidelity.ts .cache/fid54 <familles…>` puis `python3 scripts/eye-refs/iris_polar.py compare .cache/fid54 artefacts/eyes-pass54/iris-vs-references.png`.
 */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const OUT = 'artefacts/eyes-pass54';
const only = process.argv[2];
const run = (n: string): boolean => !only || only === n;
mkdirSync(OUT, { recursive: true });
const face = (seed: number, o: Obj = {}, x = 320): Obj[] => generateRandomFace(seed, { id: 'f', transform: { x, y: 420, scale: 1.05 }, ...o } as never).objects as Obj[];

if (run('tetes')) {
  const cells = PHOTO5_IRIS_FAMILIES.map((id, i) => ({ label: `${irisEntry(id).ref} ${id} (graine ${i + 1})`, png: png(face(i + 1, { eyeIris: id, eyeIrisVariation: 0 }), 640, 820, null, 640) }));
  sheet(cells.slice(0, 10), 5, 640, 820, 'tetes-familles-1', OUT);
  sheet(cells.slice(10), 5, 640, 820, 'tetes-familles-2', OUT);
  const drawn = [] as { label: string; png: Buffer }[];
  for (let seed = 1; drawn.length < 10; seed++) {
    const fam = irisFamilyForSeed(seed);
    if (fam) drawn.push({ label: `graine ${seed} : ${fam}, variante ${irisVariantForSeed(seed)}`, png: png(face(seed), 640, 820, null, 640) });
  }
  sheet(drawn, 5, 640, 820, 'tetes-tirage-par-defaut', OUT);
}
if (run('juge')) {
  const fams = ['molten-core', 'sun-medallion', 'pop-halftone', 'sunburst-gold', 'confetti-mosaic', 'kaleido-star'];
  const cells = fams.flatMap((id) => {
    const base = isolatedEye(id) as Obj, canon = irisEntry(id).build(mulberry32(7 ^ 0x2545f491));
    const draw = (iris: ReturnType<typeof varyIris>, label: string) => ({ label: `${id} ${label}`, png: png([{ ...(applyIrisPreset(base as never, iris, 'almond', false) as Obj), transform: { x: 190, y: 180 } }], 380, 360, null, 380) });
    return [draw(canon, '(référence)'), draw(varyIris(canon, 41, irisAxesOf(41), false), 'v41 sans juge'), draw(varyIris(canon, 41), 'v41 jugée')];
  });
  sheet(cells, 6, 380, 360, 'juge-avant-apres', OUT);
}
if (run('rotation')) {
  const fams = ['koi-flame', 'ocean-halo', 'astrolabe-moon', 'pearl-burst', 'kaleido-star', 'dragon-ember', 'sun-gold', 'pen-sketch'];
  // Scène entière (visage de face + tête tournée), puis recadrage des deux paires d'yeux en grand.
  const cells = fams.map((id, i) => {
    const full = png([...face(i + 3, { eyeIris: id, eyeIrisVariation: 0 }), { kind: 'head_3d', id: 't', host: 'f', yaw: 20, resolution: 2, transform: { x: 940, y: 0, scale: 2 } }], 1280, 820, null, 2560);
    const crop = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="510" viewBox="1430 340 660 280"><image width="2560" height="1640" href="data:image/png;base64,${full.toString('base64')}"/></svg>`).render().asPng();
    return { label: `${id} : tête tournée (lacet 20°), yeux`, png: Buffer.from(crop) };
  });
  sheet(cells, 2, 1200, 510, 'rotation-meches-embleme', OUT);
}
