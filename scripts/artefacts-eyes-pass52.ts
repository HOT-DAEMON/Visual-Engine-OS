import { TRACED_FAMILIES } from '../src/geometry/eye/opening-families';
import { applyShapeFamily } from '../src/generation/eye-shape-families51';
import { verifyEye } from '../src/verify/eye';
import { generateRandomFace } from '../src';
import { baseEye, png, sheet } from './artefacts-eyes-pass51';

/** Artefacts de la passe 52 (voir docs/EYES-PASS-52.md). Sortie : artefacts/eyes-pass52/. Usage : `tsx scripts/artefacts-eyes-pass52.ts [formes]`. */
export const OUT52 = 'artefacts/eyes-pass52';
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const want = new Set(process.argv.slice(2));
const direct = (process.argv[1] ?? '').endsWith('artefacts-eyes-pass52.ts');
const on = (s: string): boolean => direct && (want.size === 0 || want.has(s));
export const eyeCell = (label: string, e: Obj, w = 420, h = 360, scale = 0.95): { label: string; png: Buffer } => ({ label, png: png([{ ...e, transform: { x: w / 2, y: h * 0.64, scale } }], w, h, null, w * 2) });

if (on('formes')) {
  sheet(TRACED_FAMILIES.map((f) => {
    const e = applyShapeFamily(baseEye() as never, f) as Obj;
    const bad = verifyEye(e as never).checks.filter((c) => !c.ok && c.severity === 'error').map((c) => c.id); if (bad.length) console.log(f, 'erreurs', bad.join(','));
    return eyeCell(f, e);
  }), 5, 420, 360, 'planche-formes', OUT52);
}

/** Preuve : les paramètres de cils et de paupière agissent sur un œil TRACÉ (chaque vignette change un seul réglage). */
if (on('cils')) {
  const base = applyShapeFamily(baseEye() as never, 'calm') as Obj;
  const v = (label: string, upper: Obj, lids: Obj = {}): { label: string; png: Buffer } =>
    eyeCell(label, { ...base, lids: { ...base.lids, ...lids }, lashes: { ...base.lashes, upper: { ...base.lashes.upper, ...upper } } });
  sheet([v('neutre (référence)', {}), v('length 0,40', { length: 0.4 }), v('length 0,10', { length: 0.1 }), v('count 0', { count: 0 }),
    v('curl 1', { curl: 1 }), v('curl 0', { curl: 0 }), v('sweep 55', { sweep: 55 }), v('lids.thickness 0,095', {}, { thickness: 0.095 })], 4, 420, 360, 'planche-cils-traces', OUT52);
}

/** Preuve : plis recombinés (paupière d'une famille + pli d'une autre) sans trait doublé. */
if (on('plis')) {
  const pairs = [['calm', 'crown'], ['keen', 'velvet'], ['wedge', 'sleepy'], ['glamour', 'tall'], ['upswept', 'glamour'], ['tareme', 'calm'], ['velvet', 'fierce'], ['sleepy', 'keen']] as const;
  sheet(pairs.map(([up, crease]) => {
    const e = applyShapeFamily(baseEye() as never, up) as Obj; e.shape = { ...e.shape, ink: { upper: up, lower: up, crease } };
    return eyeCell(`${up} + pli ${crease}`, e);
  }), 4, 420, 360, 'planche-plis', OUT52);
}

/** Têtes entières issues du pipeline PAR DÉFAUT (aucune option d'œil) : la famille tracée de chaque visage est annotée. */
if (on('tetes')) {
  const cells: { label: string; png: Buffer }[] = [];
  for (let seed = 1; cells.length < 12 && seed < 120; seed++) {
    const f = generateRandomFace(seed, { id: 'f', transform: { x: 320, y: 420, scale: 1.05 } });
    const eye = (f.objects as Obj[]).find((o) => o.kind === 'eye')!;
    if (!eye.shape.ink && !(TRACED_FAMILIES as readonly string[]).includes(eye.shape.style)) continue;
    const ink = eye.shape.ink as { upper: string; lower: string } | undefined;
    cells.push({ label: `graine ${seed} - ${ink ? `${ink.upper} / ${ink.lower}` : eye.shape.style}`, png: png(f.objects as Obj[], 640, 820, null, 640) });
  }
  sheet(cells, 4, 640, 820, 'planche-tetes', OUT52);
}
