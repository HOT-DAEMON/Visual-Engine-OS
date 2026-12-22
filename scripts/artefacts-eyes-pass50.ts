import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { PHOTO4_IRIS_FAMILIES, photoIrisFamily4 } from '../src/generation/eye-iris-families-photo4';
import { renderEyePng } from './lib/eye-iris-atoms';

/** Artefacts de la passe 50 (voir docs/EYES-PASS-50.md). Sortie : artefacts/eyes-pass50/. Usage : `tsx scripts/artefacts-eyes-pass50.ts [section…]` (iris | lids | envelopes | heads). */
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

/** Parures de paupière : fard (réfs 33 rose, 36 orange à points, 38 fumée), marge, pli renforcé / double pli. */
export const DRESSINGS: Record<string, any> = {
  'rose-aile': { shadow: { color: '#e0508f', color2: '#f7a6c8', height: 0.7, spread: 0.8, opacity: 0.75, lower: 0.3, dots: 0 }, margin: { width: 0.6, visibility: 0.7, tint: null, edge: 0.5 }, crease: { weight: 0.5, echo: 0 } },
  'orange-points': { shadow: { color: '#f07a10', color2: '#ffc04a', height: 0.8, spread: 0.7, opacity: 0.8, lower: 0.2, dots: 9 }, margin: { width: 0.5, visibility: 0.6, tint: null, edge: 0.4 }, crease: { weight: 0.3, echo: 0 } },
  'fumee-grise': { shadow: { color: '#5d5a66', color2: '#9a98a3', height: 1.1, spread: 0.3, opacity: 0.8, lower: 0.6, dots: 0 }, margin: { width: 0.8, visibility: 0.6, tint: null, edge: 0.6 }, crease: { weight: 0.8, echo: 0.6 } },
};
if (on('lids')) {
  const base = solo(eyeOf(face(12)));
  const render = (name: string, extra: any): void => writeFileSync(`${OUT}/lids-${name}.png`, renderEyePng({ ...base, id: 'a', lids: { ...base.lids, ...extra } } as any, 2.0).png);
  render('0-avant', { shadow: null, margin: null, crease: { ...base.lids.crease, weight: 0, echo: 0 } });   // l'œil du visage 12 porte déjà une famille d'enveloppe en mode rich : on la retire pour montrer l'AVANT
  for (const [k, v] of Object.entries(DRESSINGS)) render(k, { margin: v.margin, shadow: v.shadow, crease: { ...base.lids.crease, ...v.crease } });
}

/** Enveloppes : les 14 familles posées sur le même œil (même iris), pour les comparer. */
if (on('envelopes')) {
  const { ENV_FAMILIES, envelopeLids, envelopeRnd } = await import('../src/generation/eye-envelope-families50');
  const base = solo(eyeOf(face(12)));
  for (const fam of (process.env.ENV ? process.env.ENV.split(',') : ENV_FAMILIES)) writeFileSync(`${OUT}/enveloppe-${fam}.png`, renderEyePng({ ...base, id: 'a', lids: envelopeLids(fam as never, envelopeRnd(5), { ...base.lids, shadow: null, margin: null, crease: { ...base.lids.crease, weight: 0, echo: 0 } }, 400) } as any, 1.7).png);
}

/** Têtes entières (compilées comme la galerie : aucune retouche d'image) : 4 visages riches NATURELS (graines 3, 12, 26, 30) et 6 familles FORCÉES sur le visage 12 (iris de la famille + enveloppe de la même référence sur les deux yeux). */
if (on('heads')) {
  const { Resvg } = await import('@resvg/resvg-js');
  const { ENV_OF_IRIS, envelopeLids, envelopeRnd } = await import('../src/generation/eye-envelope-families50');
  const shot = (objects: any[], name: string): void => { const r: any = compileScene({ width: 900, height: 1013, background: '#f4ede6', objects } as never); if (!r.ok) throw new Error(`${name}: ${r.issues.join(' ')}`); writeFileSync(`${OUT}/${name}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 1350 } }).render().asPng()); };
  const rich = (s: number): any => generateRandomFace(s, { id: 'f0', transform: { x: 450, y: 500, scale: 1.0 }, eyePreset: 'full', eyeFeatureVariation: 'rich' } as never);
  if (!process.env.FORCED) for (const s of (process.env.SEEDS ?? '3,12,26,30').split(',').map(Number)) shot(rich(s).objects, `tete-naturelle-${s}`);
  if (!process.env.NATURAL) {
    const f = rich(12);
    for (const fam of (process.env.HF ?? 'sakura,camellia,sun-flare,scallop-bloom,crimson-star,wheel').split(',')) {
      const objs = f.objects.map((o: any) => { if (o.kind !== 'eye') return o; const e = applyIrisPreset(o, photoIrisFamily4(fam as never, mulberry32(11)), String(o.shape?.style ?? ''), false) as any; return { ...e, lids: envelopeLids(ENV_OF_IRIS[fam]!, envelopeRnd(11), e.lids ?? {}, 200) }; });
      shot(objs, `tete-forcee-${fam}`);
    }
  }
}
