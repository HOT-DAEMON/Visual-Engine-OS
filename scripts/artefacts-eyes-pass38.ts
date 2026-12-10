/** Passe 38 — artefacts : (1) attribution des stries radiales par ablation (6 yeux de galerie), (2) `fibreFlatten` 0 / 0,5 / 1 (gros plans + croissance remesurée sur la galerie), (3) têtes entières avec et sans `eyeShade: 'head'`, vérification G/A/S + fibres + croissance. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, expandScene, generateRandomFace, SceneSpec } from '../src';
import { fromHsl, hueDelta, pullHue, toHsl } from '../src/appearance/hsl';
import { darken } from '../src/core/color';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { skinAppearance } from '../src/render/face/face';
import { verifyEye } from '../src/verify/eye';
import { checkEyePair } from '../src/verify/eye-pair';
import { fibreMetric } from './lib/eye-iris-atoms';
import { fibreAttribution } from './lib/fibre-attribution';
import { makeKit } from './lib/artefacts-kit';
import { reliefControlEye } from './lib/eye-relief-proof';
import { checkFibreEvidence, checkFibreGrowth, fibreEvidence, fibreGrowth, wantsFibres } from './lib/verify-eye-fibres';

const OUT = 'artefacts/eyes-pass38'; mkdirSync(`${OUT}/raw`, { recursive: true });
const kit = makeKit(OUT); const report: any = { attribution: {}, croissance: {}, tetes: {}, teinte: {} };
const med = (x: number[]): number => [...x].sort((a, b) => a - b)[Math.floor(x.length / 2)]!;
const strip = (e: any, withTransform: boolean) => { const { place, ...r } = e; if (!withTransform) delete r.transform; return r as Record<string, unknown>; };

// (1) attribution par ablation : galerie 4 yeux sans famille photo
const rc = extra2Recipes(); const idx = rc.map((r, i) => (r.irisFamily === null ? i : -1)).filter((i) => i >= 0).slice(0, 6);
for (const i of idx) { const e: any = generateExtra2Eye(i); const a = fibreAttribution(e); report.attribution[`#${i}`] = { pupille: e.pupil.shape, ...a }; }

// (2a) gros plans fibreFlatten 0 / 0,5 / 1 (œil de contrôle, graine 22) + croissance médiane de 5 graines
const cells: { img: Buffer; label: string }[] = [];
for (const t of [0, 0.5, 1]) {
  const g = [11, 22, 33, 44, 55].map((s) => (fibreMetric(reliefControlEye(s, { fibreFlatten: t }), 'rings') as { growth: number }).growth);
  report.croissance[`controle fibreFlatten ${t}`] = { medianeCinqGraines: +med(g).toFixed(3), valeurs: g };
  cells.push({ img: kit.png(kit.eyeScene(reliefControlEye(22, { fibreFlatten: t }), 3.4, 600, 500), 600), label: `fibreFlatten ${t} — croissance ${med(g).toFixed(2)}` });
}
kit.sheet('01-fibre-flatten.png', cells, 600, 500, 3);

// (2b) croissance remesurée sur les yeux à détail de la galerie étendue 2 (fiables : rayon ≥ 60 px)
const rows: { i: number; growth: number; r: number }[] = [];
for (let i = 0; i < rc.length; i++) { const e: any = generateExtra2Eye(i); if (!e.iris.detail) continue; const m: any = fibreMetric(e, 'rings'); if (m.growth != null && m.radiusPx >= 60) rows.push({ i, growth: m.growth, r: m.radiusPx }); }
report.croissance.galerie = { yeuxMesurables: rows.length, mediane: +med(rows.map((r) => r.growth)).toFixed(3), max: Math.max(...rows.map((r) => r.growth)), auDessusDe1_8: rows.filter((r) => r.growth > 1.8).map((r) => ({ i: r.i, growth: r.growth })) };

// (3) têtes entières : sans / avec eyeShade, yeux ombrés + détail palpébral automatique ; vérifications G/A/S + fibres + croissance
const heads = [12, 23, 41].flatMap((seed) => [{ tag: `${seed}-sans`, seed, shade: false }, { tag: `${seed}-eyeShade`, seed, shade: true }]);
const headCells: { img: Buffer; label: string }[] = [];
for (const h of heads) {
  const g: any = generateRandomFace(h.seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto', ...(h.shade ? { eyeShade: 'head' } : {}) } as never);
  const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never); if (!r.ok) throw new Error(r.issues.join());
  writeFileSync(`${OUT}/raw/tete-${h.tag}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 800 } }).render().asPng());
  const ex: any = expandScene(SceneSpec.parse({ width: 800, height: 800, background: '#f4ede6', objects: g.objects })); const wp = (Array.isArray(ex) ? ex : ex.objects).filter((o: any) => o.kind === 'eye').map((e: any) => e.transform);
  const eyes = g.objects.filter((o: any) => o.kind === 'eye'); const eyeW = eyes[0].shape.width * wp[0].scale; const cx = (wp[0].x + wp[1].x) / 2, cy = (wp[0].y + wp[1].y) / 2, half = Math.abs(wp[0].x - wp[1].x) / 2 + 0.75 * eyeW;
  const zoom = 4000 / 800; headCells.push({ img: kit.cropPng(r.svg, zoom, cx - half, cy - half * 0.62, 2 * half, 1.24 * half), label: `tête ${h.seed} ${h.shade ? 'avec eyeShade' : 'sans'}` });
  const per = eyes.map((e: any) => { const v: any = verifyEye(strip(e, true)); const f = (v.checks as any[]).filter((c) => !c.ok); return { ok: v.ok, controles: v.checks.length, erreurs: f.filter((c) => c.severity === 'error').map((c) => `${c.layer}/${c.id}`), avertissements: f.filter((c) => c.severity === 'warn').map((c) => `${c.layer}/${c.id}`) }; });
  const e0 = eyes[0]; const fib = wantsFibres(e0) ? (() => { const ev = fibreEvidence(strip(e0, false)); return { ...ev, echecs: checkFibreEvidence(ev).filter((c) => !c.ok).map((c) => c.id), croissance: checkFibreGrowth(fibreGrowth(strip(e0, false))).filter((c) => !c.ok).map((c) => c.id) }; })() : 'non applicable (aplats / sans fibres)';
  report.tetes[h.tag] = { yeux: per, paireEchecs: checkEyePair(g).filter((c) => !c.ok).map((c) => `${c.layer}/${c.id}/${c.severity}`), fibres: fib };
}
kit.sheet('02-tetes-sans-et-avec-eyeShade.png', headCells, 900, 560, 2);

// (3b) mesure de teinte, 60 graines
const before: number[] = [], after: number[] = [];
for (let s = 1; s <= 60; s++) { const f: any = generateRandomFace(s, { eyeFinish: 'shaded', eyeShade: 'head' }); const skin = f.objects[0].material.color as string; const ra = skinAppearance(skin, f.params); const ref = toHsl(ra.cel().shade).h;
  before.push(Math.abs(hueDelta(ref, toHsl(darken(skin, 0.5)).h))); after.push(Math.abs(hueDelta(ref, toHsl(fromHsl(pullHue(toHsl(ra.shadow), ref, 1))).h))); }
const q = (a: number[], p: number): number => +[...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))]!.toFixed(1);
report.teinte = { n: 60, avantDegres: { mediane: q(before, 0.5), p90: q(before, 0.9), max: q(before, 1) }, apresDegres: { mediane: q(after, 0.5), p90: q(after, 0.9), max: q(after, 1) } };
writeFileSync(`${OUT}/rapport.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify({ attribution: Object.fromEntries(Object.entries<any>(report.attribution).map(([k, v]) => [k, { pupille: v.pupille, fibreShare: v.fibres.fibreShare, sans: v.fibres.withoutShare, premier: v.premierHorsFibres }])), croissance: report.croissance, teinte: report.teinte, tetes: Object.fromEntries(Object.entries<any>(report.tetes).map(([k, v]) => [k, { ok: v.yeux.map((y: any) => y.ok), err: v.yeux.map((y: any) => y.erreurs), paire: v.paireEchecs, fib: typeof v.fibres === 'string' ? v.fibres : v.fibres.echecs.concat(v.fibres.croissance) }])) }, null, 1));
