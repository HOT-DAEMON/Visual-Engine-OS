import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { PHOTO4_IRIS_FAMILIES, photoIrisFamily4 } from '../src/generation/eye-iris-families-photo4';
import { renderEyePng } from './lib/eye-iris-atoms';

/** Artefacts de la passe 50 (voir docs/EYES-PASS-50.md). Sortie : artefacts/eyes-pass50/. Usage : `tsx scripts/artefacts-eyes-pass50.ts [section…]` (iris | heads). */
const OUT = 'artefacts/eyes-pass50'; mkdirSync(OUT, { recursive: true });
const want = new Set(process.argv.slice(2)); const on = (s: string): boolean => want.size === 0 || want.has(s);
const solo = (o: any): any => { const c = JSON.parse(JSON.stringify(o)); delete c.transform; delete c.place; return { ...c, id: 'a' }; };
const face = (s: number, extra: Record<string, unknown> = {}): any => generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1.0 }, eyePreset: 'full', ...extra } as never);
const eyeOf = (f: any): any => f.objects.find((o: any) => o.kind === 'eye');

if (on('iris')) {
  const base = solo(eyeOf(face(12)));
  for (const fam of PHOTO4_IRIS_FAMILIES.filter((x) => !process.env.FAM || process.env.FAM.split(',').includes(x))) for (const k of (process.env.K ? process.env.K.split(',').map(Number) : [1, 2])) {
    const e = applyIrisPreset(base, photoIrisFamily4(fam, mulberry32(k * 7919 + 3)), String(base.shape?.style ?? ''), false);
    writeFileSync(`${OUT}/iris-${fam}-v${k}.png`, renderEyePng({ ...e, id: 'a', seed: k } as any, 2.6).png);
  }
}

if (on('heads')) {
  const { Resvg } = await import('@resvg/resvg-js');
  const shot = (objects: any[], name: string): void => { const r: any = compileScene({ width: 900, height: 1013, background: '#f4ede6', objects } as never); if (!r.ok) throw new Error(`${name}: ${r.issues.join(' ')}`); writeFileSync(`${OUT}/${name}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 1350 } }).render().asPng()); };
  const rich = (s: number): any => generateRandomFace(s, { id: 'f0', transform: { x: 450, y: 500, scale: 1.0 }, eyePreset: 'full', eyeFeatureVariation: 'rich' } as never);
  if (!process.env.FORCED) for (const s of (process.env.SEEDS ?? '3,12,26,30').split(',').map(Number)) shot(rich(s).objects, `tete-naturelle-${s}`);
  if (!process.env.NATURAL) {
    const f = rich(12);
    for (const fam of (process.env.HF ?? 'sakura,camellia,sun-flare,scallop-bloom,crimson-star,wheel').split(',')) {
      const objs = f.objects.map((o: any) => { if (o.kind !== 'eye') return o; const e = applyIrisPreset(o, photoIrisFamily4(fam as never, mulberry32(11)), String(o.shape?.style ?? ''), false); return e; });
      shot(objs, `tete-forcee-${fam}`);
    }
  }
}
