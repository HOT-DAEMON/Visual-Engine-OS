/** Passe 37 — artefacts : (1) détecteur de fibres durci (contrôle nul, références, moteur), (2) têtes entières ombrées et cel avec yeux, vérification G/A/S + fibres, (3) constats : teinte d'ombre peau / paupière, `hair.highlight`. Planches : scripts/py/compose_pass37.py. */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, expandScene, generateRandomFace, SceneSpec } from '../src';
import { darken, parseHex } from '../src/core/color';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { skinAppearance } from '../src/render/face/face';
import { checkEyePair } from '../src/verify/eye-pair';
import { verifyEye } from '../src/verify/eye';
import { fibreMetric, renderEyePng } from './lib/eye-iris-atoms';
import { reliefControlEye } from './lib/eye-relief-proof';
import { FIBRE_AMP_FLOOR, FIBRE_AMP_MAX, FIBRE_COHERENCE_MIN, checkFibreEvidence, fibreEvidence, wantsFibres } from './lib/verify-eye-fibres';

const OUT = 'artefacts/eyes-pass37'; mkdirSync(`${OUT}/raw`, { recursive: true });
const report: any = { seuils: { FIBRE_COHERENCE_MIN, FIBRE_AMP_FLOOR, FIBRE_AMP_MAX }, detecteur: {}, references: {}, moteur: {}, tetes: {}, teinte: {}, highlight: {} };
const noDetail = (seed: number): Record<string, unknown> => { const e = reliefControlEye(seed, {}) as { iris: object }; return { ...e, iris: { ...e.iris, detail: null } }; };
const strip = (e: any, withTransform: boolean) => { const { place, ...r } = e; if (!withTransform) delete r.transform; return r as Record<string, unknown>; };

// (1) détecteur : contrôle nul. Ancien détecteur (`sectors`, énergie moyenne) contre nouveau (`coherence`, amplitude radiale).
for (const seed of [11, 22, 33]) {
  const nw = fibreEvidence(reliefControlEye(seed, {})), nn = fibreEvidence(noDetail(seed));
  const ow = fibreMetric<{ meanEnergy: number }>(reliefControlEye(seed, {}), 'sectors'), on = fibreMetric<{ meanEnergy: number }>(noDetail(seed), 'sectors');
  report.detecteur[`graine ${seed}`] = { avecFibres: nw, sansFibres: nn, ancienDetecteur: { avecFibres: ow.meanEnergy, sansFibres: on.meanEnergy, nulSurSignal: +(on.meanEnergy / ow.meanEnergy).toFixed(3) }, nouveauDetecteur: { nulSurSignal: +((nn.radialAmp ?? 0) / (nw.radialAmp ?? 1)).toFixed(4) } };
  if (seed === 22) { writeFileSync(`${OUT}/raw/iris-avec-fibres.png`, renderEyePng(reliefControlEye(seed, {}), 2.6).png); writeFileSync(`${OUT}/raw/iris-sans-fibres.png`, renderEyePng(noDetail(seed), 2.6).png); }
}
const refs = JSON.parse(readFileSync('references/eyes/measures-iris-coherence.json', 'utf8')); report.references = { resume: refs.summary, yeux: Object.fromEntries(Object.entries<any>(refs.eyes).map(([k, v]) => [k, { coherence: v.coherence, radialAmp: v.radialAmp }])) };
const rc = extra2Recipes(); const idx = rc.map((r, i) => (r.irisFamily === null ? i : -1)).filter((i) => i >= 0).slice(0, 10);
for (const i of idx) { const e: any = generateExtra2Eye(i); const ev = fibreEvidence(e); report.moteur[`#${i}`] = { detail: !!e.iris.detail, ...ev, echecs: checkFibreEvidence(ev).filter((c) => !c.ok).map((c) => c.id) }; }

// (1b) cas de la passe 36 : yeux STANDARDS de la galerie (tout le reste de l'iris conservé : collerette, anneau limbique, ombre…), fibres retirées (`fibers: 0`, `detail: null`). Ancien détecteur : énergie moyenne ; nouveau : amplitude radiale.
report.sansFibresGalerie = {};
for (const i of idx.slice(0, 6)) {
  const e: any = generateExtra2Eye(i), bare = { ...e, iris: { ...e.iris, fibers: 0, detail: null } };
  const nw = fibreEvidence(e), nb = fibreEvidence(bare); const ow = fibreMetric<{ meanEnergy: number }>(e, 'sectors'), ob = fibreMetric<{ meanEnergy: number }>(bare, 'sectors');
  report.sansFibresGalerie[`#${i}`] = { ancien: { avec: ow.meanEnergy, sans: ob.meanEnergy, nulSurSignal: +(ob.meanEnergy / ow.meanEnergy).toFixed(3) }, nouveau: { avec: nw.radialAmp, sans: nb.radialAmp, nulSurSignal: +((nb.radialAmp ?? 0) / (nw.radialAmp ?? 1)).toFixed(3) } };
}
// (2) têtes entières : ombrées (défaut) et cel ; yeux étendus 4 + détail palpébral automatique + fini accordé à la tête
const heads: { tag: string; seed: number; cel: boolean }[] = [12, 23, 41].flatMap((seed) => [{ tag: `${seed}-ombre`, seed, cel: false }, { tag: `${seed}-cel`, seed, cel: true }]);
for (const h of heads) {
  const g: any = generateRandomFace(h.seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeSource: 'extended4', eyeFinish: 'auto', eyeLidDetail: 'auto', ...(h.cel ? { anatomy: { style: 'cel' } } : {}) } as never);
  const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never); if (!r.ok) throw new Error(r.issues.join());
  writeFileSync(`${OUT}/raw/tete-${h.tag}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 800 } }).render().asPng());
  writeFileSync(`${OUT}/raw/zoom-${h.tag}.png`, new Resvg(r.svg, { fitTo: { mode: 'width', value: 4000 } }).render().asPng());
  const eyes = g.objects.filter((o: any) => o.kind === 'eye');
  // Positions MONDE des yeux (les transformations des yeux sont relatives aux ancres des canthi) : scène développée.
  const ex: any = expandScene(SceneSpec.parse({ width: 800, height: 800, background: '#f4ede6', objects: g.objects })); const wp = (Array.isArray(ex) ? ex : ex.objects).filter((o: any) => o.kind === 'eye').map((e: any) => e.transform);
  const eyeW = eyes[0].shape.width * wp[0].scale; const cx = (wp[0].x + wp[1].x) / 2, cy = (wp[0].y + wp[1].y) / 2, half = Math.abs(wp[0].x - wp[1].x) / 2 + 0.75 * eyeW;
  const per = eyes.map((e: any) => { const v: any = verifyEye(strip(e, true)); const fails = (v.checks as any[]).filter((c) => !c.ok); return { ok: v.ok, finish: e.finish, controles: v.checks.length, erreurs: fails.filter((c) => c.severity === 'error').map((c) => `${c.layer}/${c.id}`), avertissements: fails.filter((c) => c.severity === 'warn').map((c) => `${c.layer}/${c.id}`) }; });
  const paire = checkEyePair(g).filter((c) => !c.ok).map((c) => `${c.layer}/${c.id}/${c.severity}`);
  const e0 = eyes[0]; const fib = wantsFibres(e0) ? (() => { const ev = fibreEvidence(strip(e0, false)); return { ...ev, echecs: checkFibreEvidence(ev).filter((c) => !c.ok).map((c) => c.id) }; })() : 'non applicable (aplats / sans fibres)';
  report.tetes[h.tag] = { yeux: per, paireEchecs: paire, fibres: fib, crop800: { x: +(cx - half).toFixed(1), y: +(cy - half * 0.62).toFixed(1), w: +(2 * half).toFixed(1), h: +(1.24 * half).toFixed(1) } };
}

// (3a) constat : teinte de l'ombre cel de la peau de la tête / encre des paupières (`darken(peau, 0,5)`, utilisée par l'œil quand `appearance` est nulle)
const hue = (hex: string): number => { const [r, g, b] = parseHex(hex).map((v) => v / 255) as [number, number, number]; const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (d < 1e-6) return NaN; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const dh = (a: number, b: number): number => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const ds: number[] = []; for (let s = 1; s <= 60; s++) { const f: any = generateRandomFace(s); const skin = f.objects[0].material.color as string; ds.push(dh(hue(skinAppearance(skin, f.params).cel().shade), hue(darken(skin, 0.5)))); }
ds.sort((a, b) => a - b); const q = (p: number): number => +ds[Math.floor(p * (ds.length - 1))]!.toFixed(1); report.teinte = { n: ds.length, dHueDegres: { p10: q(0.1), mediane: q(0.5), p90: q(0.9), max: q(1) }, valeurs: ds.map((v) => +v.toFixed(1)) };
// (3b) hair.highlight
const sha = (s: string): string => createHash('sha1').update(s).digest('hex'); let same = 0, diff = 0;
for (let seed = 1; seed <= 14; seed++) { const at = (hl: number): string => { const f: any = generateRandomFace(seed, { hair: { highlight: hl } as never }); const r: any = compileScene({ width: 500, height: 600, background: '#333333', objects: f.objects } as never); return sha(r.svg); }; if (at(0) === at(1)) same++; else diff++; }
report.highlight = { graines: '1 à 14', rendusIdentiques: same, rendusDifferents: diff };
writeFileSync(`${OUT}/rapport.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify({ detecteur: report.detecteur, tetes: Object.fromEntries(Object.entries<any>(report.tetes).map(([k, v]) => [k, { yeuxOk: v.yeux.map((y: any) => y.ok), paire: v.paireEchecs, fibres: v.fibres }])), teinte: { ...report.teinte, valeurs: undefined }, highlight: report.highlight }, null, 1));
