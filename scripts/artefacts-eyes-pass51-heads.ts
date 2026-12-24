import { generateRandomFace } from '../src';
import { shapeFamilyForSeed } from '../src/generation/eye-shape-families51';
import { png, sheet } from './artefacts-eyes-pass51';

/** Têtes entières (mode `rich`) dont les yeux tirent une enveloppe tracée. Usage : `tsx scripts/artefacts-eyes-pass51-heads.ts [début] [nombre] [nom]`. */
const [from = '1', count = '8', name = 'planche-tetes'] = process.argv.slice(2);
const seeds: number[] = [];
for (let s = Number(from); seeds.length < Number(count); s++) if (shapeFamilyForSeed(s)) seeds.push(s);
const cells = seeds.map((seed) => {
  const f = generateRandomFace(seed, { id: 'f0', transform: { x: 450, y: 520, scale: 1 }, eyePreset: 'full', eyeFeatureVariation: 'rich' } as never) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const eye = f.objects.find((o: any) => o.kind === 'eye'); // eslint-disable-line @typescript-eslint/no-explicit-any
  const m = eye.shape.ink; const label = `#${seed} ${eye.shape.style}${m ? ` ← ${m.upper}/${m.lower}/${m.crease}` : ''}`;
  return { label, png: png(f.objects, 900, 1050, seeds.indexOf(seed) === 0 ? `tete-${seed}` : null) };
});
sheet(cells, 4, 450, 525, name);
