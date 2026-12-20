import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { renderEyePng } from './lib/eye-iris-atoms';

/**
 * Artefacts de la passe 47 : têtes entières (eyePreset 'full'), gros plans d'yeux, planche de pupilles, inclinaison de la caroncule, statistiques de vérification.
 * Les comparaisons AVANT / APRÈS des cils du bas sont produites par `git stash` sur le code d'origine (voir docs/EYES-PASS-47.md).
 */
const OUT = 'artefacts/eyes-pass47'; mkdirSync(OUT, { recursive: true });
const SEEDS = [1, 2, 3, 5, 7, 8];
const face = (s: number): any => generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1.0 }, eyePreset: 'full' } as never);
const png = (svg: string, w: number): Buffer => new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng();
const solo = (o: any): any => { const c = JSON.parse(JSON.stringify(o)); delete c.transform; delete c.place; return { ...c, id: 'a' }; };

for (const s of SEEDS) {
  const f = face(s); const r: any = compileScene({ width: 800, height: 900, background: '#f4ede6', objects: f.objects } as never);
  writeFileSync(`${OUT}/tete-${s}.png`, png(r.svg, 900));
  const e = f.objects.find((o: any) => o.kind === 'eye'); writeFileSync(`${OUT}/gros-${s}.png`, renderEyePng(solo(e), 3.2).png);
}
// planche de pupilles : une même base d'œil, toutes les silhouettes et profondeurs
const base = solo(face(12).objects.find((o: any) => o.kind === 'eye'));
const PUP: [string, any][] = [['lens', { shape: 'lens', size: 0.4 }], ['lens-h', { shape: 'lens', size: 0.4, orientationDeg: 90 }], ['teardrop', { shape: 'teardrop', size: 0.42 }], ['heart', { shape: 'heart', size: 0.42 }], ['crescent', { shape: 'crescent', size: 0.45 }],
  ['sparkle', { shape: 'star', size: 0.5, lobes: { count: 4, inner: 0.35, curve: -0.6 } }], ['flower', { shape: 'star', size: 0.45, lobes: { count: 6, inner: 0.6, curve: 0.7, rounding: 0.5 } }],
  ['profondeur', { shape: 'round', size: 0.4, depth: { core: '#1c2f6b', coreSize: 0.6, focus: 0.5, rim: '#9ad0ff', rimOpacity: 0.6, shade: 0.5 } }], ['lens-profondeur', { shape: 'lens', size: 0.42, depth: { core: '#3a0f20', rim: '#ffb0a0', shade: 0.4 } }]];
for (const [n, p] of PUP) writeFileSync(`${OUT}/pupille-${n}.png`, renderEyePng({ ...base, pupil: { ...base.pupil, response: { model: 'fixed', light: 0.5, follow: 0 }, ...p } }, 2.2).png);
// caroncule : 0 / 12 / 24 / −12 degrés
const e5 = solo(face(5).objects.find((o: any) => o.kind === 'eye'));
for (const t of [0, 12, 24, -12]) writeFileSync(`${OUT}/caroncule-${t}.png`, renderEyePng({ ...e5, canthi: { ...e5.canthi, inner: { ...e5.canthi.inner, caruncle: 0.8, tilt: t } } }, 3.2).png);
// statistiques de vérification
const fails: Record<string, number> = {}; const shapes: Record<string, number> = {}; let n = 0, cores = 0, rims = 0, tilted = 0;
for (let s = 1; s <= 100; s++) for (const o of face(s).objects.filter((o: any) => o.kind === 'eye')) { n++; const e = EyeSpec.parse({ ...o, id: 'e' }); shapes[e.pupil.shape] = (shapes[e.pupil.shape] ?? 0) + 1; if (e.pupil.depth.core) cores++; if (e.pupil.depth.rim) rims++; if (e.canthi.inner.tilt > 0) tilted++;
  for (const c of verifyEye(e).checks.filter((c) => !c.ok)) { const k = `${c.severity}:${c.id}`; fails[k] = (fails[k] ?? 0) + 1; } }
writeFileSync(`${OUT}/verification-pass47.json`, JSON.stringify({ yeux: n, formesDePupille: shapes, coeursTeintes: cores, lisereInterne: rims, caronculesInclinees: tilted, reglesEnEchec: fails }, null, 1));
console.log('artefacts ok', n);
