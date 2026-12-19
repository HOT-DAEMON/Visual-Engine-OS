/** Artefacts de la passe 46 : `PART=heads|eyes|stats npx tsx scripts/artefacts-eyes-pass46.ts [dossier]` puis `python3 scripts/eye-refs/compare_pass46.py [dossier]`.
 * « avant » = sans variation, « auto » = passe 45, « rich » = passe 46 : même graine, même visage. Chaque PART est reprenable (une exécution < 5 min sur 1 cœur). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { featureVariationPatch } from '../src/generation/eye-feature-variation';
import { pruneLidDetail } from '../src/generation/eye-lid-prune';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { renderEyePng } from './lib/eye-iris-atoms';

const OUT = process.argv[2] ?? 'artefacts/eyes-pass46'; mkdirSync(OUT, { recursive: true }); const PART = process.env.PART ?? 'heads';
const OPT = { eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as const;
const MODES = [['avant', null], ['auto', 'auto'], ['rich', 'rich']] as const;
const face = (seed: number, scale: number, extra: Record<string, unknown> = {}): any => generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale }, ...OPT, ...extra } as never);
const eyes = (f: any): any[] => f.objects.filter((o: any) => o.kind === 'eye');
const png = (objects: unknown[], px: number): Buffer => new Resvg((compileScene({ width: 800, height: 800, background: '#f4ede6', objects } as never) as any).svg, { fitTo: { mode: 'width', value: px } }).render().asPng() as Buffer;
const solo = (o: any): any => { const e = JSON.parse(JSON.stringify(o)); delete e.transform; delete e.place; return { ...e, id: 'a' }; };
const raw = (e: any, scale = 3): Uint8Array => { const r: any = compileScene({ width: 700, height: 500, background: '#f4ede6', objects: [{ ...e, id: 'a', transform: { x: 350, y: 250, scale } }] } as never); return new Resvg(r.svg, { fitTo: { mode: 'width', value: 700 } }).render().pixels; };
const share = (a: Uint8Array, b: Uint8Array): number => { let n = 0, m = 0; for (let i = 0; i < a.length; i += 4) { if (a[i] !== 244 || a[i + 1] !== 237 || a[i + 2] !== 230) m++; if (Math.max(Math.abs(a[i]! - b[i]!), Math.abs(a[i + 1]! - b[i + 1]!), Math.abs(a[i + 2]! - b[i + 2]!)) > 12) n++; } return m ? n / m : 0; };

if (PART === 'heads') for (const seed of [3, 12, 36]) for (const [m, v] of MODES) writeFileSync(`${OUT}/tete-${seed}-${m}.png`, png(face(seed, 1.6, v ? { eyeFeatureVariation: v } : {}).objects, 1000));
if (PART === 'eyes') {
  for (const seed of [1, 3, 8, 12, 23, 36]) for (const [m, v] of MODES) writeFileSync(`${OUT}/gros-${seed}-${m}.png`, renderEyePng(solo(eyes(face(seed, 3, v ? { eyeFeatureVariation: v } : {}))[0]), 3.2).png);
  // matrice usure × humidité, mode rich (plages élargies) et les coins en mode auto pour comparaison
  const e0 = eyes(face(12, 3))[0]; delete e0.transform; delete e0.place; const info: Record<string, unknown> = {};
  for (const mode of ['rich', 'auto'] as const) for (const wear of [0, 0.5, 1]) for (const moist of [0, 0.5, 1]) {
    if (mode === 'auto' && !(wear !== 0.5 && moist !== 0.5)) continue;
    const patch = featureVariationPatch(12, 'shaded', e0, 768, undefined, { wear, moist }, mode); const { eye, pruned } = pruneLidDetail({ ...e0, ...patch } as never, { transform: { x: 500, y: 350, scale: 3.2 } });
    writeFileSync(`${OUT}/matrice-${mode}-w${wear}-m${moist}.png`, renderEyePng({ ...(eye as object), id: 'a' } as never, 3.2).png); info[`${mode}-w${wear}-m${moist}`] = { retire: pruned };
  }
  writeFileSync(`${OUT}/matrice.json`, JSON.stringify(info, null, 1));
  // réponse pupillaire : lumière 0,36 / 0,5 / 0,64 sur le même œil (follow 0 : la taille ne dépend que de `light`)
  for (const l of [0.36, 0.5, 0.64]) { const e: any = JSON.parse(JSON.stringify(e0)); e.pupil = { ...e.pupil, response: { model: 'circular', light: l, follow: 0 } }; writeFileSync(`${OUT}/pupille-${l}.png`, renderEyePng({ ...e, id: 'a' }, 3.2).png); }
  // liner : 5 yeux rich pris parmi les 40 premières graines
  let k = 0; for (let s = 1; s <= 40 && k < 4; s++) { const o = eyes(face(s, 3, { eyeFeatureVariation: 'rich' }))[0]; if (o.lids?.liner) { writeFileSync(`${OUT}/liner-${s}.png`, renderEyePng(solo(o), 3.2).png); k++; } }
}
if (PART === 'stats') {
  // 1. règles en échec par mode (24 visages × 2 yeux, fini ombré, échelle 3) + part de pixels qui diffèrent
  const rules: Record<string, Record<string, number>> = { avant: {}, auto: {}, rich: {} }; const diff: Record<string, number[]> = { 'avant→auto': [], 'avant→rich': [], 'auto→rich': [] };
  for (let s = 1; s <= 12; s++) { const px: Record<string, Uint8Array> = {};
    for (const [m, v] of MODES) { const f = face(s, 3, v ? { eyeFeatureVariation: v } : {}); const o = eyes(f)[0]; px[m] = raw(solo(o));
      for (const e of eyes(f)) for (const c of verifyEye(EyeSpec.parse({ ...e, id: 'e' })).checks.filter((c) => !c.ok)) { const key = `${c.severity}:${c.id}`; rules[m]![key] = (rules[m]![key] ?? 0) + 1; } }
    diff['avant→auto']!.push(share(px.avant!, px.auto!)); diff['avant→rich']!.push(share(px.avant!, px.rich!)); diff['auto→rich']!.push(share(px.auto!, px.rich!)); }
  const med = (a: number[]): number => { const s = [...a].sort((x, y) => x - y); return +((s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 * 100).toFixed(2); };
  writeFileSync(`${OUT}/verification-g-a-s.json`, JSON.stringify({ visages: 12, yeuxParMode: 24, reglesEnEchec: rules, partPixelsDifferentsMedianePct: Object.fromEntries(Object.entries(diff).map(([k, v]) => [k, med(v)])), partPixelsDifferents: diff }, null, 1));
  console.log(JSON.stringify({ rules, med: Object.fromEntries(Object.entries(diff).map(([k, v]) => [k, med(v)])) }));
}
console.log('ok', PART);
