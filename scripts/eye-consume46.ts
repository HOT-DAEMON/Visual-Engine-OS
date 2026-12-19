/** Passe 46 — SONDE de consommation : une feuille est « consommée » si la changer change les PIXELS rendus (pas seulement le SVG). Part des pixels de l'œil changés (> 12 / 255, canal max) pour chaque levier, par fini.
 * Usage : `npx tsx scripts/eye-consume46.ts [sortie.json]`. Sert à décider quels paramètres la génération peut varier sans créer d'orphelins. */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, EyeSpec, generateRandomFace } from '../src';

type Obj = Record<string, any>;
const set = (o: Obj, path: string, v: unknown): Obj => { const c = JSON.parse(JSON.stringify(o)); const ks = path.split('.'); let t = c; for (const k of ks.slice(0, -1)) { if (t[k] == null || typeof t[k] !== 'object') t[k] = {}; t = t[k]; } t[ks.at(-1)!] = v; return c; };
const raw = (e: Obj): Uint8Array => { const r: any = compileScene({ width: 700, height: 500, background: '#f4ede6', objects: [{ ...e, id: 'a', transform: { x: 350, y: 250, scale: 3 } }] } as never); if (!r.ok) throw new Error(r.issues.join('\n')); return new Resvg(r.svg as string, { fitTo: { mode: 'width', value: 700 } }).render().pixels; };
const share = (a: Uint8Array, b: Uint8Array): number => { let n = 0, m = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i]! - b[i]!), Math.abs(a[i + 1]! - b[i + 1]!), Math.abs(a[i + 2]! - b[i + 2]!)); if (a[i]! !== 244 || a[i + 1]! !== 237 || a[i + 2]! !== 230) m++; if (d > 12) n++; } return m ? n / m : 0; };
const LEVERS: [string, unknown, unknown][] = [
  ['pupil.response', { model: 'fixed', light: 0.5, follow: 0 }, { model: 'circular', light: 0.25, follow: 0 }],
  ['appearance.reflection.intensity', 0.5, 0.15], ['appearance.shading.castShadow', 0, 1], ['appearance.shading.highlightBand', 0, 1], ['appearance.opacity', 1, 0.8], ['appearance.reflection.size', 0.5, 1], ['appearance.reflection.tint', null, '#fff2d8'],
  ['appearance.contrast', 0, 0.4], ['appearance.saturation', 0, 0.4], ['appearance.brightness', 0, 0.25],
  ['iris.material.roughness', 0.3, 0.0], ['iris.material.clearcoat', 0.3, 1], ['cornea', null, { enabled: true }],
  ['lashes.lower.length', 0.07, 0.16], ['lashes.lower.thickness', 0.3, 0.8], ['lashes.lower.count', 3, 9], ['lashes.lower.positionDispersion', 0.3, 0.8], ['lashes.lower.orientationVariation', 4, 14], ['lashes.lower.lengthVariation', 0.2, 0.5], ['lashes.lower.curl', 0.6, 0.1], ['lashes.lower.sweep', 25, 55],
  ['lids.liner', null, { thickness: 1.2, wing: { length: 0.4, liftDeg: 25 } }],
];
const out: Record<string, Record<string, number>> = {};
for (const finish of ['shaded', 'flat', 'cel']) {
  const f0: any = generateRandomFace(Number(process.env.SEED ?? 3), { id: 'f', transform: { x: 400, y: 420, scale: 3 }, eyeSource: 'extended4', eyeFinish: finish, eyeLidDetail: 'auto' } as never); const base: Obj = JSON.parse(JSON.stringify(f0.objects.find((x: any) => x.kind === 'eye'))); delete base.place; base.finish = finish; base.microdetail = null; base.eyebrow = null; delete base.transform; base.lashes = { ...(base.lashes ?? {}), lower: { ...(base.lashes?.lower ?? {}), count: 4, length: 0.08, thickness: 0.3 } };
  EyeSpec.parse({ ...base, id: 'a' }); const b = raw(base);
  for (const [path, v0, v1] of LEVERS) { const a = path === 'pupil.response' ? set(base, path, v0) : set(base, path, v0); const e1 = set(base, path, v1); try { EyeSpec.parse({ ...e1, id: 'a' }); (out[path] ??= {})[finish] = +(share(raw(a), raw(e1)) * 100).toFixed(2); } catch (err) { (out[path] ??= {})[finish] = NaN; } void b; }
}
console.table(out); writeFileSync(process.argv[2] ?? '/tmp/consume46.json', JSON.stringify(out, null, 1));
