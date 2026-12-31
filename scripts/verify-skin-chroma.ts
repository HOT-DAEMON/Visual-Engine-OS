import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { labOfLinear, lin } from '../src/relief/oklab';
import { verifySkinChroma } from '../src/verify/skin-chroma';
import { createSampler } from '../src/skin/chroma/compose';
import { SkinComplexion, type SkinComplexionInput } from '../src/schema';
import { portraitSvg } from './lib/skin-chroma';
import { PARAMS, type Param } from './lib/skin-chroma-params';

/** Usage : `npx tsx scripts/verify-skin-chroma.ts sweep <début> <fin>` puis `npx tsx scripts/verify-skin-chroma.ts report`. */
const OUT = 'artefacts/skin-chroma', DATA = `${OUT}/mesures.json`;
mkdirSync(OUT, { recursive: true });
type Row = { name: string; changed: number; peak: number };

const pixels = (c: SkinComplexionInput, p: Param): Uint8Array => {
  const complexion = { ...c, translation: { resolution: 1.2, ...c.translation } };
  return new Resvg(portraitSvg({ complexion, skin: p.skin ?? '#c99a76', ...(p.zoom ? { zoom: { x: -0.45, y: 0.1, k: 2.6 } } : {}) }, 300, 370)).render().pixels;
};
/** Part des pixels dont la couleur change (ΔE OKLab > 0,012) et 99ᵉ centile de ces écarts, sur l'IMAGE FINALE. */
function diff(a: Uint8Array, b: Uint8Array): { changed: number; peak: number } {
  const d: number[] = [];
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2]) continue;
    const x = labOfLinear(lin(a[i]!), lin(a[i + 1]!), lin(a[i + 2]!)), y = labOfLinear(lin(b[i]!), lin(b[i + 1]!), lin(b[i + 2]!)), e = Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b);
    if (e > 0.012) d.push(e);
  }
  d.sort((p, q) => p - q);
  return { changed: d.length / (a.length / 4), peak: d.length ? d[Math.floor(d.length * 0.99)]! : 0 };
}

const [mode, from, to] = process.argv.slice(2);
if (mode === 'sweep') {
  const rows: Row[] = existsSync(DATA) ? (JSON.parse(readFileSync(DATA, 'utf8')) as Row[]) : [];
  const cache = new Map<string, Uint8Array>();
  for (const p of PARAMS.slice(Number(from), Number(to))) {
    const key = JSON.stringify([p.off ?? {}, p.zoom, p.skin]);
    let off = cache.get(key);
    if (!off) cache.set(key, (off = pixels(p.off ?? {}, p)));
    const r = { name: p.name, ...diff(pixels(p.on, p), off) };
    const i = rows.findIndex((x) => x.name === p.name);
    if (i >= 0) rows[i] = r; else rows.push(r);
    writeFileSync(DATA, JSON.stringify(rows));
    console.log(p.name, (r.changed * 100).toFixed(2) + ' %', r.peak.toFixed(3));
  }
} else {
  const rows = JSON.parse(readFileSync(DATA, 'utf8')) as Row[];
  const verdict = (r: Row): string => (r.changed === 0 ? '**ORPHELIN**' : r.changed < 0.001 ? 'discret' : 'visible');
  const table = ['# Visibilité mesurée de chaque paramètre (image finale, 300×370)', '', 'Pixels changés = ΔE OKLab > 0,012 entre le rendu avec et sans le paramètre.', '', '| paramètre | pixels changés | ΔE (99ᵉ c.) | verdict |', '|---|---:|---:|---|',
    ...PARAMS.map((p) => { const r = rows.find((x) => x.name === p.name); return r ? `| ${p.name} | ${(r.changed * 100).toFixed(2)} % | ${r.peak.toFixed(3)} | ${verdict(r)} |` : `| ${p.name} | — | — | non mesuré |`; })];
  writeFileSync(`${OUT}/mesures.md`, table.join('\n') + '\n');

  const FACES: readonly (readonly [string, unknown, string])[] = [['neutre clair', {}, '#e8cbb8'], ['tête tournée 25°', { headPose: { yawDeg: 25 } }, '#c99a76'], ['visage foncé', {}, '#5a3322']];
  const cx: SkinComplexionInput = { identity: { unevenness: 0.3 }, pigmentation: { marks: [{ family: 'freckles', density: 0.8 }, { family: 'nevus', density: 0.6 }] }, vascular: { cheeks: 0.5 }, surface: { pores: { density: 0.7 }, microrelief: 0.6, wrinkles: { depth: 0.4 } } };
  const lines = ['# Vérification de rendu : géométrie, anatomie, style', '', 'Produit par `scripts/verify-skin-chroma.ts report` à partir de `src/verify/skin-chroma.ts`.'];
  for (const [name, face, skin] of FACES) {
    const found = verifySkinChroma({ face, complexion: { ...cx, translation: { resolution: 1.5 } }, skin });
    lines.push('', `## ${name} : ${found.filter((f) => f.ok).length}/${found.length}`, '', '| contrôle | famille | valeur | état | règle |', '|---|---|---:|---|---|', ...found.map((f) => `| ${f.id} | ${f.category} | ${f.value} | ${f.ok ? 'OK' : '**ÉCHEC**'} | ${f.rule} |`));
  }
  const full = createSampler(SkinComplexion.parse({ ...cx, pigmentation: { marks: cx.pigmentation!.marks, sunExposure: 0.5 }, vascular: { cheeks: 0.5, periorbital: 1, telangiectasia: 1, marbling: 1, oxygenation: 0.5 }, surface: { sebum: 1, wetness: 1, dryness: 1, scars: [{ theta: 0, v: 0.2 }], wrinkles: { depth: 0.5, pigment: 0.5 } }, states: { time: 600, events: ['effort', 'crying', 'dust', 'mud', 'bruise'].map((kind) => ({ kind: kind as 'effort', at: 0 })) } }), [lin(201), lin(154), lin(118)], { mmPerPx: 0.5 });
  lines.push('', '## Graphe de composition (ordre d’évaluation)', '', '| nœud | source | profondeur | nature |', '|---|---|---|---|', ...full.nodes.map((n) => `| ${n.id} | ${n.source} | ${n.depth} | ${n.nature} |`));
  writeFileSync(`${OUT}/verification.md`, lines.join('\n') + '\n');
  console.log(rows.filter((r) => r.changed === 0).map((r) => r.name), lines.filter((l) => l.includes('ÉCHEC')));
}
