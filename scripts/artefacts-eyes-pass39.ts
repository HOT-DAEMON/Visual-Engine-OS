/**
 * Passe 39 — artefacts (`npx tsx scripts/artefacts-eyes-pass39.ts <a|b|c>`, trois étapes pour tenir dans le temps d'un appel ; chaque étape fusionne ses mesures dans rapport.json) :
 *   a : têtes ENTIÈRES (fini cel et ombré) sans / avec `eyeShade`, gros plans des yeux, vérifications géométrie / anatomie / style, écart de teinte mesuré sur 12 graines par fini ;
 *   b : croissance de densité des fibres (galerie 2, estimateur ajusté), #23 sans / avec aplatissement, #71 sans / avec, attribution par résidu de #14 et #31 ;
 *   c : relief (œil de contrôle éclairé, 0 / 0,2 / 0,5 / 1) et signature mesurée, références comprises.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, expandScene, generateRandomFace, SceneSpec } from '../src';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { verifyEye } from '../src/verify/eye';
import { checkEyePair } from '../src/verify/eye-pair';
import { fibreMetric } from './lib/eye-iris-atoms';
import { fibreAttribution } from './lib/fibre-attribution';
import { makeKit } from './lib/artefacts-kit';
import { reliefLitEye } from './lib/eye-relief-proof';
import { checkEyeShade, eyeShadeEvidence } from './lib/verify-eye-shade';

const OUT = 'artefacts/eyes-pass39'; mkdirSync(`${OUT}/raw`, { recursive: true });
const kit = makeKit(OUT); const RJ = `${OUT}/rapport.json`;
const report: any = existsSync(RJ) ? JSON.parse(readFileSync(RJ, 'utf8')) : {};
const save = (): void => writeFileSync(RJ, JSON.stringify(report, null, 1));
const med = (x: number[]): number => [...x].sort((a, b) => a - b)[Math.floor(x.length / 2)]!;
const strip = (e: any): Record<string, unknown> => { const { place, ...r } = e; return r; };
const step = process.argv[2] ?? 'a';

if (step === 'a') {
  report.tetes = {}; const cells: { img: Buffer; label: string }[] = []; const full: { img: Buffer; label: string }[] = [];
  for (const fin of ['cel', 'shaded'] as const) for (const seed of [12, 23, 41]) for (const shade of [false, true]) {
    const g: any = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeSource: 'extended4', eyeFinish: fin, eyeLidDetail: 'auto', ...(shade ? {} : { eyeShade: null }) } as never);
    const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never); if (!r.ok) throw new Error(r.issues.join());
    const tag = `${fin}-${seed}-${shade ? 'eyeShade' : 'sans'}`; const png = new Resvg(r.svg, { fitTo: { mode: 'width', value: 800 } }).render().asPng(); writeFileSync(`${OUT}/raw/tete-${tag}.png`, png);
    const ex: any = expandScene(SceneSpec.parse({ width: 800, height: 800, background: '#f4ede6', objects: g.objects })); const wp = (Array.isArray(ex) ? ex : ex.objects).filter((o: any) => o.kind === 'eye').map((e: any) => e.transform);
    const eyes = g.objects.filter((o: any) => o.kind === 'eye'); const eyeW = eyes[0].shape.width * wp[0].scale; const cx = (wp[0].x + wp[1].x) / 2, cy = (wp[0].y + wp[1].y) / 2, half = Math.abs(wp[0].x - wp[1].x) / 2 + 0.75 * eyeW;
    cells.push({ img: kit.cropPng(r.svg, 5, cx - half, cy - half * 0.62, 2 * half, 1.24 * half), label: `${fin} · tête ${seed} · ${shade ? 'avec eyeShade (défaut)' : 'sans (null)'}` });
    if (shade) full.push({ img: png, label: `tête entière ${fin} · graine ${seed}` });
    const per = eyes.map((e: any) => { const v: any = verifyEye(strip(e)); const f = (v.checks as any[]).filter((c) => !c.ok); return { ok: v.ok, controles: v.checks.length, erreurs: f.filter((c) => c.severity === 'error').map((c) => `${c.layer}/${c.id}`), avertissements: f.filter((c) => c.severity === 'warn').map((c) => `${c.layer}/${c.id}`) }; });
    report.tetes[tag] = { yeux: per, paireEchecs: checkEyePair(g).filter((c) => !c.ok).map((c) => `${c.layer}/${c.id}/${c.severity}`) };
  }
  kit.sheet('01-yeux-sans-et-avec-eyeShade.png', cells, 900, 560, 2); kit.sheet('02-tetes-entieres.png', full, 560, 560, 3);
  report.teinte = {};
  for (const fin of ['shaded', 'cel'] as const) { const rows = Array.from({ length: 12 }, (_, i) => { const ev = eyeShadeEvidence(i + 1, fin); const cs = checkEyeShade(ev); return { seed: i + 1, echecs: cs.filter((c) => !c.ok).map((c) => c.id), ecartTeinteDeg: +(cs.find((c) => c.id === 'eye-shade-hue-matches')?.value ?? NaN).toFixed(2) }; });
    report.teinte[fin] = { graines: 12, echecs: rows.flatMap((r) => r.echecs), ecartMedianDeg: med(rows.map((r) => r.ecartTeinteDeg)), ecartMaxDeg: Math.max(...rows.map((r) => r.ecartTeinteDeg)) }; }
  const flat = eyeShadeEvidence(2, 'flat'); report.teinte.flat = { identiqueOctetPourOctet: flat.base === flat.shaded };
  save();
} else if (step === 'b') {
  const rc = extra2Recipes(); const rows: { i: number; growth: number; ends: number }[] = [];
  for (let i = 0; i < rc.length; i++) { const e: any = generateExtra2Eye(i); if (!e.iris.detail) continue; const m: any = fibreMetric(e, 'rings'); if (m.growth != null && m.radiusPx >= 60) rows.push({ i, growth: m.growth, ends: m.growthEnds }); }
  report.croissance = { yeuxMesurables: rows.length, medianeAjustee: +med(rows.map((r) => r.growth)).toFixed(3), maxAjuste: Math.max(...rows.map((r) => r.growth)), auDessusDe2_04: rows.filter((r) => r.growth > 2.04).map((r) => r.i), medianeDeuxAnneaux: +med(rows.map((r) => r.ends)).toFixed(3), auDessusDe1_8DeuxAnneaux: rows.filter((r) => r.ends > 1.8).map((r) => ({ i: r.i, ends: r.ends })) };
  const cells: { img: Buffer; label: string }[] = []; report.yeux23_71 = {};
  const e23: any = generateExtra2Eye(23), e71: any = generateExtra2Eye(71);
  for (const [name, e, f] of [['23', e23, 0], ['23', e23, 1], ['71', e71, 0], ['71', e71, 1]] as const) {
    const eye = { ...e, iris: { ...e.iris, detail: { ...e.iris.detail, fibreFlatten: f } } }; const m: any = fibreMetric(eye, 'rings');
    report.yeux23_71[`#${name} fibreFlatten ${f}`] = { croissanceAjustee: m.growth, deuxAnneaux: m.growthEnds, perDeg: m.perDeg }; cells.push({ img: kit.png(kit.eyeScene(eye, 3.4, 600, 500), 600), label: `#${name} fibreFlatten ${f} — croissance ajustée ${m.growth}` });
  }
  kit.sheet('03-yeux-23-et-71.png', cells, 600, 500, 2);
  const fac: { img: Buffer; label: string }[] = []; report.facettes = {};
  for (const i of [14, 31]) { const e: any = generateExtra2Eye(i); const a = fibreAttribution(e, undefined, true, true); report.facettes[`#${i}`] = { partHorsFibres: a.fibres.withoutShare, residuel: a.residuel, explique: a.explique };
    fac.push({ img: kit.png(kit.eyeScene(e, 3.4, 600, 500), 600), label: `#${i} complet — hors fibres ${a.fibres.withoutShare}` }); const e2 = { ...e, iris: { ...e.iris, detail: { ...e.iris.detail, facets: undefined } } };
    fac.push({ img: kit.png(kit.eyeScene(e2, 3.4, 600, 500), 600), label: `#${i} sans facettes — hors fibres ${a.residuel!.facets}` }); }
  kit.sheet('04-facettes-14-et-31.png', fac, 600, 500, 2); save();
} else {
  const cells: { img: Buffer; label: string }[] = []; report.relief = { moteur: {} };
  for (const s of [0, 0.2, 0.5, 1]) { const eye = reliefLitEye(22, s); const m: any = fibreMetric(eye, 'relief', { azimuthDeg: 130, elevationDeg: 55 }); report.relief.moteur[`force ${s}`] = { r2: m.r2, delta: m.delta, detecte: m.detected };
    cells.push({ img: kit.png(kit.eyeScene(eye, 3.4, 600, 500), 600), label: `relief ${s} — r² ${m.r2} · détecté ${m.detected}` }); }
  const refs = JSON.parse(readFileSync('references/eyes/measures-iris-relief.json', 'utf8')); report.relief.references = refs.summary; report.relief.plafondNaturel = 0.2;
  kit.sheet('05-relief-0-0.2-0.5-1.png', cells, 600, 500, 2); save();
}
console.log(JSON.stringify(step === 'a' ? { teinte: report.teinte } : step === 'b' ? { croissance: report.croissance, facettes: report.facettes } : report.relief).slice(0, 1500));
