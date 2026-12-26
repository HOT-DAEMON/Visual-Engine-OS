import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../src';
import { openingGeometry } from '../src/geometry/eye';
import { EyeSpec } from '../src/schema';
import { BASE, candidates, CONTEXTS, EXEMPT, merge, schemaLeaves, type Leaf } from './lib/eye-param-audit';

/**
 * COUVERTURE JUSQU'AU PIXEL (docs/EYES-UNIVERSAL-COVERAGE-SPEC.md, §9 et §11) : chaque feuille du schéma → valeur d'essai → compilation → rastérisation à deux
 * résolutions (œil ≈ 240 px et ≈ 64 px) → pixels modifiés DANS la région de l'œil et AU-DEHORS. Complète `eye-param-audit` (qui s'arrête au SVG).
 * Usage : `tsx scripts/eye-coverage.ts [début] [fin]` → references/eyes/coverage.json (fusionné d'une tranche à l'autre).
 */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const W = 400, H = 400, CX = 200, CY = 250;
/** L'œil est CENTRÉ sur le canevas : la pose de la spec s'AJOUTE au centrage (une spec parsée porte `transform {x:0,y:0}`, qui écrasait le centrage : l'œil était mesuré aux trois quarts hors champ). */
const placed = (spec: Obj): Obj => ({ ...spec, transform: { ...spec.transform, x: CX + Number(spec.transform?.x ?? 0), y: CY + Number(spec.transform?.y ?? 0) } });
const svgOf = (spec: Obj): string | null => { try { const r = compileScene({ width: W, height: H, background: '#ffffff', objects: [placed(spec)] } as never) as { ok: boolean; svg: string }; return r.ok ? r.svg : null; } catch { return null; } };
const raster = (svg: string, width: number): { px: Buffer; w: number } => { const i = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render(); return { px: i.pixels, w: i.width }; };
function diff(a: string, b: string, width: number, box: readonly number[]): { inside: number; outside: number } {
  const x = raster(a, width), y = raster(b, width); const k = width / W; let inside = 0, outside = 0;
  for (let i = 0; i < x.px.length; i += 4) {
    if (Math.abs(x.px[i]! - y.px[i]!) + Math.abs(x.px[i + 1]! - y.px[i + 1]!) + Math.abs(x.px[i + 2]! - y.px[i + 2]!) <= 6) continue;
    const px = (i / 4) % x.w / k, py = Math.floor(i / 4 / x.w) / k;
    if (px >= box[0]! && px <= box[2]! && py >= box[1]! && py <= box[3]!) inside++; else outside++;
  }
  return { inside, outside };
}
const at = (o: Obj, p: readonly string[]): unknown => p.reduce<unknown>((a, k) => (a == null ? undefined : (a as Obj)[k]), o);
const put = (o: Obj, p: readonly string[], v: unknown): boolean => { let a: any = o; for (let i = 0; i < p.length - 1; i++) { if (a[p[i]!] == null || typeof a[p[i]!] !== 'object') return false; a = a[p[i]!]; } a[p[p.length - 1]!] = v; return true; }; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Valeurs d'essai : celles de l'audit, sauf pour la pose (une position à 10⁴ sort du canevas et fait paniquer le rasteriseur). */
const tries = (path: string, lf: Leaf, cur: unknown): unknown[] => (/^(transform\.(x|y)|place\.)/.test(path) ? [Number(cur ?? 0) + 25, Number(cur ?? 0) - 25] : path === 'transform.scale' ? [0.5, 1.3] : candidates(lf, cur));

export interface Cover { status: 'visible' | 'faint' | 'svg-only' | 'no-svg-change' | 'exempt'; context?: number; big?: number; small?: number; outside?: number }
function cover(lf: Leaf, ctxs: { raw: Obj; full: Obj; svg: string; box: number[] }[]): Cover {
  const path = lf.path.join('.'); if (EXEMPT[path]) return { status: 'exempt' };
  let best: Cover = { status: 'no-svg-change' };
  // Contextes les plus pertinents d'abord : ceux qui déclarent le bloc parent le plus profond de la feuille ; au plus 4 essais par feuille (coût borné).
  const depth = (raw: Obj): number => { let n = 0; let a: unknown = raw; for (const k of lf.path.slice(0, -1)) { a = a == null ? undefined : (a as Obj)[k]; if (a === undefined) break; n++; } return n; };
  const order = [...ctxs.entries()].sort((a, b) => depth(b[1].raw) - depth(a[1].raw)).slice(0, 4);
  for (const [n, c] of order) {
    for (const v of tries(path, lf, at(c.full, lf.path))) {
      const full = JSON.parse(JSON.stringify(c.full)) as Obj; if (!put(full, lf.path, v)) break;
      const svg = svgOf(full); if (!svg || svg === c.svg) continue;
      const big = diff(c.svg, svg, W, c.box); const total = big.inside + big.outside;
      if (total <= (best.big ?? -1)) continue;
      const small = diff(c.svg, svg, Math.round((W * 64) / 240), c.box);
      best = { status: total >= 20 ? 'visible' : total > 0 ? 'faint' : 'svg-only', context: n, big: total, small: small.inside + small.outside, outside: big.outside };
      if (best.status === 'visible') return best;
    }
  }
  return best;
}

/** Contextes propres à la mesure au pixel. Ils restent hors de `CONTEXTS` : l'audit SVG doit, lui, PROUVER les dépendances en allumant les interrupteurs un à un. */
const PIXEL_CONTEXTS: Obj[] = [
  // Blocs opt-in qu'aucun contexte n'allumait (faux « sans effet » de la couverture) : facettes, bulles, arc-en-ciel, accent, liner, flick des cils.
  merge(BASE, { iris: { detail: { facets: { cut: 0.8, depth: 0.5 }, bubbles: { crisp: 0.8 }, rainbow: {}, accent: { color: '#ffaa22' } } }, lids: { liner: {} }, lashes: { upper: { flick: { count: 3 } } } }) as Obj,
  merge(BASE, { seed: 2, microdetail: { imperfections: 0 } }) as Obj,   // effet à graine : la graine 1 ne pose aucune marque visible
  // Les effets (grain, glow, bloom, émission, réfraction) sont neutralisés par le fini `cel` : ils ont leur contexte en ombrage lisse.
  merge(BASE, { appearance: { texture: { kind: 'grain' }, emission: { color: '#ff8844', intensity: 0.5 }, refraction: { strength: 0.6 }, glow: { intensity: 0.6 }, bloom: { intensity: 0.6 } } }) as Obj,
];

const leaves = schemaLeaves(); const [from = 0, to = leaves.length] = process.argv.slice(2).map(Number);
const ctxs = [...CONTEXTS, ...PIXEL_CONTEXTS].flatMap((raw) => {
  const p = EyeSpec.safeParse(raw); if (!p.success) return [];
  const full = JSON.parse(JSON.stringify(p.data)) as Obj; const svg = svgOf(full); if (!svg) return [];
  const g = openingGeometry(p.data.shape, p.data.canthi); const mx = g.bbox.w * 0.45, my = g.bbox.h * 1.3;
  return [{ raw, full, svg, box: [CX + g.bbox.x - mx, CY + g.bbox.y - my, CX + g.bbox.x + g.bbox.w + mx, CY + g.bbox.y + g.bbox.h + my] }];
});
const file = 'references/eyes/coverage.json';
let report: Record<string, Cover> = {};
if (from > 0) report = (JSON.parse((await import('node:fs')).readFileSync(file, 'utf8')) as { leaves: Record<string, Cover> }).leaves;
const count = (s: Cover['status']): number => Object.values(report).filter((c) => c.status === s).length;
const save = (): void => writeFileSync(file, JSON.stringify({ total: leaves.length, visible: count('visible'), faint: count('faint'), svgOnly: count('svg-only'), noChange: count('no-svg-change'), exempt: count('exempt'), leaves: report }));
/** `SUSPECTS=1` : ne remesure que les feuilles non `visible` / `exempt` du relevé existant (reprise après correction). */
const suspects = process.env.SUSPECTS === '1';
if (suspects) report = (JSON.parse((await import('node:fs')).readFileSync(file, 'utf8')) as { leaves: Record<string, Cover> }).leaves;
const t0 = Date.now(); let done = from;
for (; done < Math.min(to, leaves.length) && Date.now() - t0 < 230_000; done++) {
  const known = report[leaves[done]!.path.join('.')]?.status;
  if (suspects && (known === 'visible' || known === 'exempt')) continue;
  if (process.env.TRACE) process.stderr.write(`${done} ${leaves[done]!.path.join('.')}
`);
  report[leaves[done]!.path.join('.')] = cover(leaves[done]!, ctxs);
  save();   // chaque feuille : une tranche interrompue garde son travail
}
console.log(`traité ${done}/${leaves.length} : visibles ${count('visible')}, faibles ${count('faint')}, SVG seul ${count('svg-only')}, sans effet ${count('no-svg-change')}, exemptés ${count('exempt')}`);
