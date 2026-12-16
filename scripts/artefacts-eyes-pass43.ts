/** Artefacts de la passe 43 : `npx tsx scripts/artefacts-eyes-pass43.ts [dossier]` puis `python3 scripts/eye-refs/compare_pass43.py [dossier]`.
 * Les rendus « avant » (passe 42) sont ceux déjà commités dans artefacts/eyes-pass42/. */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { atomMetrics, renderEyePng } from './lib/eye-iris-atoms';
import { scleraGrain } from './lib/eye-sclera-grain';
import { irisRadialLum, irisTone } from './lib/eye-iris-tone';

const OUT = process.argv[2] ?? 'artefacts/eyes-pass43'; mkdirSync(OUT, { recursive: true });
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const eyeOf = (fam: 'ice-star' | 'fire-halo' | null, patch?: (e: any) => void, lashes = false): any => {
  const e: any = generateExtra2Eye(idx); e.shape = { ...(e.shape ?? {}), style: 'almond' }; e.microdetail = null; e.eyebrow = null; delete e.transform;
  const f: any = fam ? applyIrisPreset(e, photoIrisFamily2(fam, mulberry32(5)), 'almond', false) : e; if (!lashes) f.lashes = { upper: { count: 0 }, lower: { count: 0 } }; patch?.(f); return f;
};
const report: Record<string, unknown> = {}; const meta: Record<string, unknown> = {};
const png = (name: string, f: any, k: number): void => { const m = renderEyePng(f, k); writeFileSync(`${OUT}/${name}.png`, m.png); meta[name] = { cx: m.cx, cy: m.cy, rx: m.rx, ry: m.ry }; };

// 1. iris recalés + « avant » (passe 42, déjà commité) + mesures réf. / moteur
const A = JSON.parse(readFileSync('references/eyes/measures-iris-atoms.json', 'utf8')).eyes; const P = JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')).eyes;
const e42 = JSON.parse(readFileSync('artefacts/eyes-pass42/iris-ellipses.json', 'utf8'));
for (const [n, fam, id] of [['ice-10b', 'ice-star', '10b'], ['fire-10a', 'fire-halo', '10a']] as const) {
  const f = eyeOf(fam); png(n, f, 3.2); const m: any = atomMetrics(f); const t = irisTone(f);
  copyFileSync(`artefacts/eyes-pass42/${n}.png`, `${OUT}/${n}-passe42.png`); meta[`${n}-passe42`] = e42[n];
  report[`mesures-${n}`] = { partSombreParBande: m.darkByBand.map((b: any, i: number) => ({ rho: b.rho, moteur: [b.darkShare, b.lum], ref: [A[id].darkByBand[i].darkShare, A[id].darkByBand[i].lum] })), profilRadialMoteur: irisRadialLum(f as never).map((x) => (x == null ? null : Math.round(x))), profilRadialRef: P.find((e: any) => e.id === id).radial.map((b: any) => (b?.lum == null ? null : Math.round(b.lum))), ton: { moteur: [t.darkShare, t.lumMean], ref: [P.find((e: any) => e.id === id).tone.darkShare, P.find((e: any) => e.id === id).tone.lumMean] }, etoiles: m.starExtents };
}
// 2. suivi de la pupille : lumière 0,1 / 0,5 / 0,9 (la pupille se dilate / se contracte), pupilFollow 0 puis 1
for (const follow of [0, 1]) for (const light of [0.1, 0.5, 0.9]) png(`suivi-${follow}-lumiere-${light}`, eyeOf('ice-star', (e) => { e.pupil = { ...e.pupil, response: { model: 'circular', light, follow: 0 } }; e.iris = { ...e.iris, pupilFollow: follow }; }), 2.2);
// 3. grain de la sclère : sans / grain 0,35 / 0,7 / 1 (mesure fine, scripts/eye-refs/sclera_grain.py)
const md = (st: unknown) => (e: any): void => { e.microdetail = { vessels: null, chroma: null, tearFilm: null, occlusion: 0, imperfections: 0, scleraTexture: st }; };
const grains: Record<string, unknown> = {};
for (const [n, st] of [['sans', null], ['grain-0.35', { grain: 0.35, mottling: 0 }], ['grain-0.7', { grain: 0.7, mottling: 0 }], ['grain-1', { grain: 1, mottling: 0 }], ['marbrures-0.8', { grain: 0, mottling: 0.8 }]] as const) { png(`sclere-${n}`, eyeOf('ice-star', md(st)), 3.2); grains[n] = scleraGrain(eyeOf('ice-star', md(st))); }
report['grain-sclere-moteur'] = grains; report['grain-sclere-references'] = Object.fromEntries(Object.entries(JSON.parse(readFileSync('references/eyes/measures.json', 'utf8')).eyes as Record<string, any>).map(([k, v]) => [k, v.scleraGrain]));
writeFileSync(`${OUT}/iris-ellipses.json`, JSON.stringify(meta, null, 1));

// 4. têtes entières : ice-star (graine 12) et fire-halo (graine 41), pupille de repos puis lumière forte, avec suivi ; contrôles G/A/S des nouveautés
const NEW = /pupil-follow|sclera-/;
const head = (seed: number, fam: 'ice-star' | 'fire-halo', light: number | null, sc: number, name: string): void => {
  const g: any = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: sc }, eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as never);
  g.objects = g.objects.map((o: any) => { if (o.kind !== 'eye') return o; const e = applyIrisPreset(o, photoIrisFamily2(fam, mulberry32(seed)), o.shape?.style ?? 'almond', true); return light === null ? e : { ...e, pupil: { ...e.pupil, response: { model: 'circular', light, follow: 0 } } }; });
  const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never);
  writeFileSync(`${OUT}/${name}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 1600 } }).render().asPng());
  report[name] = g.objects.filter((o: any) => o.kind === 'eye').map((e: any) => ({ pupilFollow: e.iris?.pupilFollow ?? null, checks: verifyEye(EyeSpec.parse(e)).checks.filter((c) => NEW.test(c.id)).map((c) => ({ id: c.id, layer: c.layer, ok: c.ok })) }));
};
head(12, 'ice-star', null, 1, 'tete-12-ice-star'); head(12, 'ice-star', 0.9, 1, 'tete-12-ice-star-lumiere-forte'); head(41, 'fire-halo', null, 1, 'tete-41-fire-halo'); head(41, 'fire-halo', 0.1, 1, 'tete-41-fire-halo-pupille-dilatee');
head(12, 'ice-star', null, 3, 'tete-12-ice-star-gros-plan'); head(41, 'fire-halo', null, 3, 'tete-41-fire-halo-gros-plan');
writeFileSync(`${OUT}/verification-g-a-s.json`, JSON.stringify(report, null, 1));
console.log('ok', OUT);
