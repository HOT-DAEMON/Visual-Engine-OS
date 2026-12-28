import { mkdirSync } from 'node:fs';
import { generateRandomFace } from '../src';
import { isolatedEye } from './eye-iris-fidelity';
import { applyIrisFamily, irisFamilyForSeed, irisVariantForSeed } from '../src/generation/eye-iris-pipeline';
import { applyLashFamily, LASH_FAMILY_IDS } from '../src/generation/eye-lash-families';
import { png, sheet } from './artefacts-eyes-pass51';

/**
 * Preuves visuelles de la passe 53 : `tsx scripts/artefacts-eyes-pass53.ts [tetes|fermes|variantes]` -> artefacts/eyes-pass53.
 * Comparaison iris / références : `tsx scripts/eye-iris-fidelity.ts` puis `python3 scripts/eye-refs/iris_polar.py compare .cache/iris-fidelity artefacts/eyes-pass53/iris-vs-references.png`.
 */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const OUT = 'artefacts/eyes-pass53';
const only = process.argv[2];
const run = (n: string): boolean => !only || only === n;
mkdirSync(OUT, { recursive: true });
const head = (seed: number, o: Obj = {}): Buffer => png(generateRandomFace(seed, { id: 'f', transform: { x: 320, y: 420, scale: 1.05 }, ...o } as never).objects as Obj[], 640, 820, null, 640);

if (run('tetes')) {
  const cells = [] as { label: string; png: Buffer }[];
  for (let seed = 1; cells.length < 12; seed++) {
    const fam = irisFamilyForSeed(seed);
    if (fam) cells.push({ label: `graine ${seed} : ${fam}, variante ${irisVariantForSeed(seed)}`, png: head(seed) });
  }
  sheet(cells, 4, 640, 820, 'tetes-familles', OUT);
  sheet([10, 35].flatMap((s) => (['open', 'rest', 'smile', 'wink'] as const).map((m) => ({ label: `graine ${s} : ${m}`, png: head(s, m === 'open' ? {} : { eyeClosed: m }) }))), 4, 640, 820, 'tetes-yeux-fermes', OUT);
}
if (run('fermes')) {
  const base: Obj = { kind: 'eye', id: 'e', seed: 9, shape: { width: 300, height: 180 }, eyebrow: null, lids: { thickness: 0.06 }, iris: { radius: 0.4 } };
  const cells = LASH_FAMILY_IDS.slice(0, 10).flatMap((f) => (['open', 'rest', 'smile', 'tight'] as const).map((m) => {
    const e = applyLashFamily(base, f) as unknown as Obj;
    return { label: `${f} : ${m}`, png: png([{ ...(m === 'open' ? e : { ...e, lids: { ...e.lids, closed: { mood: m } } }), transform: { x: 230, y: 150 } }], 460, 300, null, 460) };
  }));
  sheet(cells, 8, 460, 300, 'yeux-fermes-cils', OUT);
}
if (run('variantes')) {
  const fams = ['sunburst-gold', 'pop-halftone', 'camellia', 'wheel', 'gold-filigree', 'full-moon'];
  const cells = fams.flatMap((id) => [0, 101, 202, 303, 404, 505, 606, 707].map((v) => {
    const base = isolatedEye(id) as Obj;
    const eye = applyIrisFamily({ ...base, iris: { radius: 0.4 } } as never, id, 7, v) as unknown as Obj;
    return { label: `${id} ${v ? `v${v}` : '(référence)'}`, png: png([{ ...eye, transform: { x: 190, y: 180 } }], 380, 360, null, 380) };
  }));
  sheet(cells, 8, 380, 360, 'variantes-iris', OUT);
}
