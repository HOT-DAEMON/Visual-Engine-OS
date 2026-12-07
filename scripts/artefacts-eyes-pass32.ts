import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { openingGeometry } from '../src/geometry/eye';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { makeKit } from './lib/artefacts-kit';

/**
 * Artefacts de la PASSE 32 : `MODE=before npx tsx scripts/artefacts-eyes-pass32.ts` (depuis un worktree du commit de base : écrit les SVG « avant » dans BEFORE),
 * puis `npx tsx scripts/artefacts-eyes-pass32.ts` (planches AVANT | APRÈS réelles + rapport) ; les planches 01 et 02 viennent de
 * `python3 scripts/py/annotate_measures.py artefacts/eyes-pass32` et `python3 scripts/eye-refs/measure_canthi.py --proof`.
 *   03 : cernes sous peau claire / mate / foncée (marge 0,6 et 0,8, œil de 140 px, ×2) ;  04 : canthi d'emerald (almond, sharp, drooping) et d'ice, avant | après ;
 *   05 : têtes entières (graines 7 et 23, `eyeLidDetail: 'auto'`, ×1 et gros plan ×6) ;  rapport.json : vérification sur 15 visages × yeux, règles margin-shade-within-measure.
 */
const OUT = 'artefacts/eyes-pass32'; const BEFORE = process.env.BEFORE_FILE ?? '/home/claude/work/before-pass32.json'; const MODE = process.env.MODE ?? 'after';
mkdirSync(OUT, { recursive: true }); const { cropPng, sheet } = makeKit(OUT);
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const SK = { claire: '#eec9ad', mate: '#b07a52', foncee: '#6e4429' } as const;
const plain = (margin: number): any => {
  const e: any = generateExtra2Eye(idx); e.microdetail = null; e.eyebrow = null; e.lashes = { upper: { count: 0 }, lower: { count: 0 } }; delete e.transform;
  e.lids = { ...(e.lids ?? {}), crease: { height: 0.25, depth: 0.7 }, thickness: 0.07, lower: { bulge: 0.3, crease: null } };
  e.periocular = { visibility: 1, volume: 0.7, transition: 0.5, orbit: { brow: 0.5, malar: 0.5, margin }, cheekJoin: { shadow: 0.55, lift: 0.45 } }; return e;
};
const eyeSvg = (e: any, skin: string, px: number, W = 300, H = 200): string => {
  const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); const k = px / openingGeometry(p.shape, p.canthi).w;
  const r: any = compileScene({ width: W, height: H, background: skin, objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: W / 2, y: H / 2, scale: k } }] } as never); if (!r.ok) throw new Error(JSON.stringify(r.issues)); return r.svg;
};
const fam = (style: string, f: 'emerald-facets' | 'ice-star'): any => { const e: any = generateExtra2Eye(idx); e.shape = { ...(e.shape ?? {}), style }; e.microdetail = null; e.eyebrow = null; delete e.transform; return applyIrisPreset(e, photoIrisFamily2(f, mulberry32(5)), style, false); };
const cases: Record<string, string> = {};
for (const [n, s] of Object.entries(SK)) for (const m of [0.6, 0.8]) cases[`cerne-${n}-${m}`] = eyeSvg(plain(m), s, 140);
for (const st of ['almond', 'sharp', 'drooping']) cases[`emerald-${st}`] = eyeSvg(fam(st, 'emerald-facets'), '#eec9ad', 150, 340, 230);
cases['ice-almond'] = eyeSvg(fam('almond', 'ice-star'), '#eec9ad', 150, 340, 230);
const heads: Record<string, string> = {};
for (const s of [7, 23]) { const g = generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 400, scale: 1 }, eyeLidDetail: 'auto', expression: { kind: (s === 7 ? 'drowsy' : 'smiling') as never, intensity: 1 } } as never); const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never); heads[`tete-${s}`] = r.svg; }
if (MODE === 'before') { writeFileSync(BEFORE, JSON.stringify({ cases, heads })); console.log('before écrit', Object.keys(cases).length + Object.keys(heads).length); process.exit(0); }

const before = JSON.parse(readFileSync(BEFORE, 'utf8')) as { cases: Record<string, string>; heads: Record<string, string> };
const pair = (keys: string[], label: (k: string) => string): { svg: string; label: string }[] => keys.flatMap((k) => [{ svg: before.cases[k]!, label: `AVANT — ${label(k)}` }, { svg: cases[k]!, label: `APRÈS — ${label(k)}` }]);
sheet('03-cernes-avant-apres.png', pair(Object.keys(cases).filter((k) => k.startsWith('cerne')), (k) => k.replace('cerne-', 'peau ').replace('-', ', marge ')) as any, 300, 200, 4);
sheet('04-canthi-emerald-ice.png', pair(Object.keys(cases).filter((k) => /^(emerald|ice)/.test(k)), (k) => k.replace('-', ' / ')) as any, 340, 230, 2);
sheet('05-tetes-completes.png', Object.keys(heads).flatMap((k) => [{ img: cropPng(before.heads[k]!, 1, 0, 0, 800, 800), label: `AVANT — ${k}` }, { img: cropPng(heads[k]!, 1, 0, 0, 800, 800), label: `APRÈS — ${k}` }]) as any, 800, 800, 2);
sheet('06-tetes-gros-plan-x6.png', Object.keys(heads).flatMap((k) => [{ img: cropPng(before.heads[k]!, 6, 235, 325, 150, 110), label: `AVANT x6 ${k}` }, { img: cropPng(heads[k]!, 6, 235, 325, 150, 110), label: `APRÈS x6 ${k}` }]) as any, 900, 660, 2);

// vérification : 15 visages, toutes les règles, dont margin-shade-within-measure
let n = 0; let err = 0; let shade = 0; const warn: Record<string, number> = {};
for (let seed = 1; seed <= 15; seed++) for (const ob of generateRandomFace(seed * 7919, { id: 'f', eyeLidDetail: 'auto' } as never).objects.filter((x: any) => x.kind === 'eye')) {
  const r = verifyEye(EyeSpec.parse(ob)); n++; err += r.failures.length; shade += r.checks.filter((c) => c.id === 'margin-shade-within-measure').length; for (const w of r.warnings) warn[w.id] = (warn[w.id] ?? 0) + 1;
}
const m = JSON.parse(readFileSync('references/eyes/measures-periocular.json', 'utf8')).aggregate;
writeFileSync(`${OUT}/rapport.json`, JSON.stringify({ yeuxVerifies: n, erreurs: err, regleMargeOmbreEvaluee: shade, avertissements: warn, adoptees: m.adopted, medianes: m.median_w, ci90: m.ci90, n: m.n, refs: m.refs }, null, 1));
console.log({ n, err, shade, warn });
