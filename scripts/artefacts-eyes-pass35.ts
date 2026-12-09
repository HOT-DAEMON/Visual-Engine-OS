/** Passe 35 — artefacts : têtes entières (yeux + vérification géométrique / anatomique / style) et preuve de la mesure EYE-04O (détecteur `fibre_sectors`, références contre moteur). Planche : scripts/py/compose_pass35.py. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { checkFaceEngine } from '../src/verify/face-engine';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { atomMetrics } from './lib/eye-iris-atoms';

const OUT = 'artefacts/eyes-pass35/raw'; mkdirSync(OUT, { recursive: true });
const report: any = { tetes: {}, secteurs: { references: {}, moteur: [] } };
for (const s of [7, 12, 23, 41]) {
  const g: any = generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 400, scale: 1 }, eyeLidDetail: 'auto' } as never);
  const svg = (compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never) as any).svg as string;
  writeFileSync(`${OUT}/tete-${s}.png`, new Resvg(svg, { fitTo: { mode: 'zoom', value: 1 } }).render().asPng());
  const checks = checkFaceEngine(g); const byLayer: Record<string, { ok: number; ko: number }> = {};
  for (const c of checks as any[]) { const L = byLayer[c.layer] ??= { ok: 0, ko: 0 }; if (c.ok) L.ok++; else L.ko++; }
  report.tetes[s] = { svgKo: Math.round(svg.length / 1024), controles: byLayer, echecsErreur: (checks as any[]).filter((c) => !c.ok && c.severity === 'error').map((c) => c.id) };
}
const ref = JSON.parse(readFileSync('references/eyes/measures-iris-atoms.json', 'utf8')).eyes as Record<string, any>;
for (const [k, v] of Object.entries(ref)) report.secteurs.references[k] = v.sectors;
const rc = extra2Recipes(); const idx = rc.map((r, i) => (r.irisFamily === null ? i : -1)).filter((i) => i >= 0).slice(0, 12);
for (const i of idx) report.secteurs.moteur.push({ recette: i, ...atomMetrics(generateExtra2Eye(i) as never).sectors });
writeFileSync('artefacts/eyes-pass35/rapport.json', JSON.stringify(report, null, 1)); console.log(JSON.stringify(report.tetes));
