/** Artefacts de la passe 42 : `npx tsx scripts/artefacts-eyes-pass42.ts [dossier]` puis `python3 scripts/eye-refs/compare_pass42.py [dossier]` (comparaisons réf. / moteur, avant / après). */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { atomMetrics, renderEyePng } from './lib/eye-iris-atoms';
import { irisRadialLum } from './lib/eye-iris-tone';

const OUT = process.argv[2] ?? 'artefacts/eyes-pass42'; mkdirSync(OUT, { recursive: true });
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const eyeOf = (fam: 'ice-star' | 'fire-halo' | null, patch?: (e: any) => void, lashes = false): any => {
  const e: any = generateExtra2Eye(idx); e.shape = { ...(e.shape ?? {}), style: 'almond' }; e.microdetail = null; e.eyebrow = null; delete e.transform;
  const f: any = fam ? applyIrisPreset(e, photoIrisFamily2(fam, mulberry32(5)), 'almond', false) : e; if (!lashes) f.lashes = { upper: { count: 0 }, lower: { count: 0 } }; patch?.(f); return f;
};
const report: Record<string, unknown> = {}; const meta: Record<string, unknown> = {};
const png = (name: string, f: any, k: number): void => { const m = renderEyePng(f, k); writeFileSync(`${OUT}/${name}.png`, m.png); meta[name] = { cx: m.cx, cy: m.cy, rx: m.rx, ry: m.ry }; };

// 1. iris recalés (même rendu qu'en passe 41 : lashes 0, K = 3,2) + mesures réf. / moteur
const A = JSON.parse(readFileSync('references/eyes/measures-iris-atoms.json', 'utf8')).eyes; const P = JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')).eyes;
for (const [n, fam, id] of [['ice-10b', 'ice-star', '10b'], ['fire-10a', 'fire-halo', '10a']] as const) {
  const f = eyeOf(fam); png(n, f, 3.2); const m: any = atomMetrics(f);
  report[`mesures-${n}`] = { partSombreParBande: m.darkByBand.map((b: any, i: number) => ({ rho: b.rho, moteur: [b.darkShare, b.lum], ref: [A[id].darkByBand[i].darkShare, A[id].darkByBand[i].lum] })), profilRadialMoteur: irisRadialLum(f as never).map((x) => (x == null ? null : Math.round(x))), profilRadialRef: P.find((e: any) => e.id === id).radial.map((x: any) => Math.round(x.lum)), etoilesSeules: m.starExtents };
}
const base41 = process.argv[3] ?? '/tmp/p41base';   // rendus de la passe 41 (régénérés par artefacts-eyes-pass41.ts) : « avant »
if (existsSync(`${base41}/ice-10b.png`)) { copyFileSync(`${base41}/ice-10b.png`, `${OUT}/ice-10b-passe41.png`); copyFileSync(`${base41}/fire-10a.png`, `${OUT}/fire-10a-passe41.png`); const e41 = JSON.parse(readFileSync(`${base41}/iris-ellipses.json`, 'utf8')); meta['ice-10b-passe41'] = e41['ice-10b']; meta['fire-10a-passe41'] = e41['fire-10a']; }
// 2. convergence des bords libres : œil complet (cils compris), upperTaper 0 / 0,7
for (const t of [0, 0.7]) png(`bord-superieur-taper-${t}`, eyeOf('ice-star', (e) => { e.lashes = undefined; e.lids = { ...(e.lids ?? {}), liner: null, wing: 0, edge: { upperSharpness: 1, lowerProfile: 0.6, lowerContrast: 0.55, upperTaper: t } }; }, true), 2.2);
// 3. texture de la sclère : sans / grain 0,8 + marbrures 0,6
const md = (st: unknown) => (e: any): void => { e.microdetail = { vessels: null, chroma: null, tearFilm: null, occlusion: 0, imperfections: 0, scleraTexture: st }; };
png('sclere-sans-texture', eyeOf('ice-star', md(null)), 3.2); png('sclere-avec-texture', eyeOf('ice-star', md({ grain: 0.8, mottling: 0.6 })), 3.2);
// 4. croissance de la pupille : tailles 0,15 / 0,25 / 0,35 / 0,45
for (const s of [0.15, 0.25, 0.35, 0.45]) png(`pupille-${s}`, eyeOf('ice-star', (e) => { e.pupil = { ...(e.pupil ?? {}), size: s }; }), 2.2);
writeFileSync(`${OUT}/iris-ellipses.json`, JSON.stringify(meta, null, 1));

// 5. têtes entières (génération « auto ») + la même avec texture de sclère ; contrôles G/A/S des nouveautés
const NEW = /upper-edge|sclera-/;
// Gros plan (échelle 3 : 162 px de largeur d'œil) : les détails fins du visage ne s'allument qu'à partir de 140 px de largeur d'œil (LID_DETAIL_FINE_PX) : upperTaper n'est tiré que là.
for (const [seed, tex, sc] of [[12, false, 1], [41, false, 1], [12, true, 1], [12, false, 3], [12, true, 3]] as const) {
  const g: any = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: sc }, eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as never);
  if (tex) for (const o of g.objects) if (o.kind === 'eye') o.microdetail = { ...(o.microdetail ?? {}), scleraTexture: { grain: 0.8, mottling: 0.6 } };
  const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never); const name = `tete-${seed}${sc > 1 ? '-gros-plan' : ''}${tex ? '-sclere-texturee' : ''}`;
  writeFileSync(`${OUT}/${name}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 1600 } }).render().asPng());
  report[name] = g.objects.filter((o: any) => o.kind === 'eye').map((e: any) => ({ upperTaper: e.lids?.edge?.upperTaper ?? null, checks: verifyEye(EyeSpec.parse(e)).checks.filter((c) => NEW.test(c.id)).map((c) => ({ id: c.id, layer: c.layer, ok: c.ok })) }));
}
writeFileSync(`${OUT}/verification-g-a-s.json`, JSON.stringify(report, null, 1));
console.log('ok', OUT);
