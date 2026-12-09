/** Passe 36 — artefacts : (1) biais angulaire = lumière + reflets (mesures), (2) iris de contrôle (relief, ramifications), (3) têtes entières avec les deux atomes sur les yeux, (4) vérification G/A/S, (5) frange de la graine 7. Planches : scripts/py/compose_pass36.py (lit raw/, écrit les 4 planches ; raw/ — 9 Mo — n'est pas versionné, à supprimer après composition). */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { verifyEye } from '../src/verify/eye';
import { bandFragments } from './lib/hair-band-fragments';
import { fibreMetric, renderEyePng } from './lib/eye-iris-atoms';
import { irisTexture, pearson, reliefControlEye } from './lib/eye-relief-proof';

const OUT = 'artefacts/eyes-pass36'; mkdirSync(`${OUT}/raw`, { recursive: true });
const report: any = { biais: {}, croissance: {}, relief: {}, tetes: {}, verification: {}, frange7: {} };
const ratio = (s: number[]): number => ((s[3]! + s[4]! + s[5]!) / 3) / ((s[7]! + s[8]! + s[9]!) / 3);
const gm = (r: number[]): number => Math.exp(r.reduce((a, v) => a + Math.log(v), 0) / r.length);
// (1) biais : 8 yeux standards, trois conditions
const rc = extra2Recipes(); const idx = rc.map((r, i) => (r.irisFamily === null ? i : -1)).filter((i) => i >= 0).slice(0, 8);
const noH = (e: any) => ({ ...e, highlights: { primary: { size: 0.03, opacity: 0 }, secondary: null, list: [] } });
for (const [name, az, f] of [['lumière 330° (défaut)', 330, (e: any) => e], ['lumière 240°', 240, (e: any) => e], ['330° sans reflets', 330, noH]] as const) {
  const prof = idx.map((i) => fibreMetric<{ sectors: number[] }>(f(generateExtra2Eye(i)) as never, 'sectors', { azimuthDeg: az, elevationDeg: 55 }).sectors);
  const norm = prof.map((s) => s.map((v) => v / (s.reduce((a, b) => a + b, 0) / s.length)));
  report.biais[name] = { ratioGeo: +gm(prof.map(ratio)).toFixed(3), plusRichesVers60_105: prof.filter((s) => ratio(s) > 1).length, profilMoyen: norm[0]!.map((_, k) => +(norm.reduce((a, s) => a + s[k]!, 0) / norm.length).toFixed(3)) };
}
// (2) croissance de densité des fibres (références / contrôle)
const ref = JSON.parse(readFileSync('references/eyes/measures-iris-fibres.json', 'utf8'));
report.croissance.references = Object.fromEntries(Object.entries<any>(ref.eyes).map(([k, v]) => [k, { growth: v.rings.growth, radiusPx: v.rings.radiusPx }])); report.croissance.resume = ref.summary;
const med = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!;
for (const [name, d] of [['sans', {}], ['rate 0,5', { branching: { rate: 0.5, reach: 0.4, spreadDeg: 10 } }], ['rate 1', { branching: { rate: 1, reach: 0.4, spreadDeg: 10 } }]] as const)
  report.croissance[name] = +med([11, 22, 33, 44, 55].map((s) => fibreMetric<{ growth: number }>(reliefControlEye(s, d) as never, 'rings').growth)).toFixed(3);
// (3) iris de contrôle
const ctl: Record<string, object> = { a_sans: {}, b_relief05: { relief: { strength: 0.5, width: 0.7 } }, c_relief1: { relief: { strength: 1, width: 0.7 } }, d_ramif: { branching: { rate: 1, reach: 0.4, spreadDeg: 12 } }, e_les_deux: { branching: { rate: 0.7, reach: 0.4, spreadDeg: 12 }, relief: { strength: 0.6, width: 0.7 } } };
for (const [k, d] of Object.entries(ctl)) { const m = renderEyePng(reliefControlEye(22, d), 2.6); writeFileSync(`${OUT}/raw/iris-${k}.png`, m.png); report.relief[k] = { corr330_150: +pearson(irisTexture(reliefControlEye(22, d), 330).tex, irisTexture(reliefControlEye(22, d), 150).tex).toFixed(3) }; }
// (4) têtes entières : yeux sans détail / avec détail seul / avec détail + relief + ramifications (graines 12, 23) ; graine 7 pour la frange. Gros plan = même SVG, viewBox resserrée sur les yeux.
const detail = { density: 0.6, contrast: 0.9 };
const atoms = { ...detail, relief: { strength: 0.5, width: 0.7 }, branching: { rate: 0.5, reach: 0.45, spreadDeg: 12 } };
const variants: Record<string, object | null> = { base: null, detail, atomes: atoms };
for (const s of [12, 23, 7]) for (const [vn, det] of Object.entries(variants)) {
  if (s === 7 && vn !== 'base') continue;
  const g: any = generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeLidDetail: 'auto' } as never);
  if (det) for (const o of g.objects) if (o.kind === 'eye') o.iris = { ...o.iris, detail: { ...(o.iris.detail ?? {}), ...det } };
  const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never); if (!r.ok) throw new Error(r.issues.join());
  const svg = r.svg as string; const tag = `${s}-${vn}`;
  writeFileSync(`${OUT}/raw/tete-${tag}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: 800 } }).render().asPng());
  writeFileSync(`${OUT}/raw/zoom-${tag}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: 4000 } }).render().asPng()); // recadré puis supprimé par compose_pass36.py
  report.tetes[tag] = { svgKo: Math.round(svg.length / 1024) };
  if (s === 7) report.frange7 = bandFragments(svg, g.objects[0].width ?? 336);
}
// (5) vérification G/A/S des iris avec atomes
for (const [k, d] of Object.entries({ ...ctl, f_trop: { relief: { strength: 0.95, width: 0.7 }, branching: { rate: 1, reach: 0.4, spreadDeg: 40 } } })) {
  const v: any = verifyEye(reliefControlEye(22, d)); const mine = (v.checks as any[]).filter((c) => ['fibre-daughter-after-pupil', 'fibre-daughter-in-iris', 'fibre-branching-growth', 'relief-strength-natural'].includes(c.id));
  report.verification[k] = { ok: v.ok, controlesFibres: mine.map((c) => `${c.layer}/${c.id}: ${c.ok ? 'ok' : c.severity}`), echecsErreur: (v.checks as any[]).filter((c) => !c.ok && c.severity === 'error').map((c) => c.id) };
}
writeFileSync(`${OUT}/rapport.json`, JSON.stringify(report, null, 1)); console.log(JSON.stringify({ biais: report.biais, croissance: { sans: report.croissance['sans'], r05: report.croissance['rate 0,5'], r1: report.croissance['rate 1'] }, frange7: report.frange7 }));
