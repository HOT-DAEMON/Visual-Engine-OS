import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import * as G from '../../src/hair-grammar/index';
import { fitYaw } from '../../src/hair-grammar/repr';
import { faithfulRepresentation } from '../../src/hair-grammar/repr/build';
import { FRONTAL } from '../../src/hair-grammar/repr/builtin-refs-front';
import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';
import { getRepresentation, listRepresentations, registerRepresentation } from '../../src/hair-grammar/repr/registry';
import { structureOf } from '../../src/hair-grammar/structure/build';
import { AXES, AXIS_IDS, checkInFamily, describeLocks, describeProfile, distanceToFamily, makeFamily, type Member } from '../../src/hair-grammar/descriptors/index';
import { maskOfProfile } from '../../src/hair-grammar/descriptors/ink-of';
import { GH, GW, area } from '../../src/hair-grammar/descriptors/mask';
import { AXIS_U, jawBackingOf, puffProfile, sampleSpec } from '../../src/hair-grammar/puff/puff';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../../src/hair-grammar/ribbon-verify';
import { encodeRgbaPng } from './png-rgba';

/**
 * Artefacts de la passe 23 (docs/HAIR-DESCRIPTORS.md, docs/HAIR-FAMILY-GAPS.md) → artefacts/hair-descriptors-pass23/.
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass23.ts [dossier-scratchpad-contenant-curly1.png]
 */
const OUT = 'artefacts/hair-descriptors-pass23'; mkdirSync(`${OUT}/data`, { recursive: true });
ensureBuiltinRepresentations();
type Img = { w: number; h: number; px: Uint8Array };
const sheet = (imgs: Img[], cols: number, bg = 255): Img => {
  const w = Math.max(...imgs.map((i) => i.w)); const h = Math.max(...imgs.map((i) => i.h)); const rows = Math.ceil(imgs.length / cols); const px = new Uint8Array(w * cols * h * rows * 4).fill(bg);
  imgs.forEach((im, k) => { const x0 = (k % cols) * w; const y0 = Math.floor(k / cols) * h; for (let y = 0; y < im.h; y++) px.set(im.px.subarray(y * im.w * 4, (y + 1) * im.w * 4), ((y0 + y) * w * cols + x0) * 4); });
  return { w: w * cols, h: h * rows, px };
};
const save = (name: string, im: Img): void => writeFileSync(`${OUT}/${name}`, encodeRgbaPng(im.px, im.w, im.h));

// 1 — tête COMPLÈTE : six variations de la famille « couronne bouclée » (graines et couleurs différentes), chaîne identique aux références extraites
function head(seed: number, col: string, width = 560): Img {
  const spec = sampleSpec(seed); const P = puffProfile(spec); const id = `gen-puff-${seed}`;
  const rep = { ...faithfulRepresentation(id, P, { kind: 'derived', source: 'puff/puff.ts' }, FRONTAL), jawBacking: jawBackingOf(spec) }; registerRepresentation(rep);
  const f = generateRandomFace(321, { id: 'h', transform: { x: 430, y: 520, scale: 0.9 }, hair: { style: 'bald', color: col, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P as RibbonProfile, rep.anchor, lm);
  host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id, layers: 'ribbons' } } };
  const sc = compileScene({ width: 860, height: 1000, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  const r = new Resvg(sc.svg, { fitTo: { mode: 'width', value: width } }).render(); return { w: r.width, h: r.height, px: new Uint8Array(r.pixels) };
}
const variants: [number, string][] = [[1, '#17120f'], [4, '#4a2c1c'], [7, '#14141c'], [13, '#7a3f22'], [14, '#b8923c'], [15, '#352650']];
save('01-couronne-bouclee-tete-entiere.png', sheet(variants.map(([s, c]) => head(s, c)), 3, 239));

// 2 — masques d'encre dans le repère de tête : références (h14, h08, h16 = famille ; h43, h04, h09 = hors famille) puis trois graines. Rouge : sommet (t=0), menton (t=1), axe du visage.
const S2 = 2;
const drawMask = (ink: Uint8Array): Img => { const w = GW * S2; const h = GH * S2; const px = new Uint8Array(w * h * 4).fill(255);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const v = ink[j * GW + i] ? 30 : 235; for (let dy = 0; dy < S2; dy++) for (let dx = 0; dx < S2; dx++) { const p = ((j * S2 + dy) * w + i * S2 + dx) * 4; px[p] = px[p + 1] = px[p + 2] = v; } }
  const red = (x: number, y: number): void => { const p = (y * w + x) * 4; px[p] = 255; px[p + 1] = 0; px[p + 2] = 0; };
  for (const tt of [0, 1]) { const j = Math.round((tt + 0.9) / 0.02) * S2; for (let x = 0; x < w; x++) red(x, j); } for (let y = 0; y < h; y++) red((GW / 2) * S2, y);
  return { w, h, px }; };
const refIds = ['ref-h14-curly_afro_crown', 'ref-h08-curly_high_puff', 'ref-h16-blond_curl_crown', 'ref-h43-curly_twin_puffs', 'ref-h04-hime_twin_buns', 'ref-h09-braided_updo'];
const tiles: Img[] = []; const areas: Record<string, number> = {};
for (const id of refIds) { const rep = getRepresentation(id); if (!rep) { console.warn('absent', id); continue; } const ax = structureOf(rep)!.style.pose.axisU; const { mask } = maskOfProfile(rep.faithful!, ax.state === 'unknown' ? null : (ax.value as number)); tiles.push(drawMask(mask.ink)); areas[id] = +area(mask).toFixed(3); }
for (const s of [1, 2, 3]) { const { mask } = maskOfProfile(puffProfile(sampleSpec(s)), AXIS_U); tiles.push(drawMask(mask.ink)); areas['gen-puff-' + s] = +area(mask).toFixed(3); }
save('02-masques-references-vs-generes.png', sheet(tiles, 3));

// 3 — descripteurs (table brute observé / déduit / inconnu) + validations (famille, négatifs, couche G/A/S)
const ref = (id: string) => { const r = getRepresentation(id)!; return describeProfile(id, r.faithful!, structureOf(r)!); };
const gen = (s: number) => { const P = puffProfile(sampleSpec(s)); return { P, d: describeProfile('gen-puff-' + s, P, structureOf(faithfulRepresentation('g' + s, P, { kind: 'derived', source: 'puff' }, FRONTAL))!, {}, 'gen-stroke') }; };
const famRefs = refIds.slice(0, 3);
writeFileSync(`${OUT}/data/descriptors.json`, JSON.stringify(Object.fromEntries([...famRefs.map((id) => [id, ref(id).axes]), ...[1, 2, 3].map((s) => ['gen-puff-' + s, gen(s).d.axes])]), null, 1));
const members: Member[] = [...famRefs.map((id) => ({ id, kind: 'stroke' as const, origin: 'reference' as const, d: ref(id) })), ...Array.from({ length: 40 }, (_, i) => ({ id: 's' + (i + 1), kind: 'gen-stroke' as const, origin: 'seed' as const, d: gen(i + 1).d }))];
const F = makeFamily('curly-crown', members); const L: string[] = ['# Validation dans l\'espace des descripteurs (famille « couronne bouclée »)', '', `Membres : ${famRefs.length} références (stroke) + 40 graines (gen-stroke).`, ''];
let ok = 0; let gaf = 0; for (let s = 101; s <= 140; s++) { const { P, d } = gen(s); if (checkInFamily(F, d).pass) ok++; if ([verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)].every((r) => r.checks.every((c) => c.ok))) gaf++; }
L.push(`Graines de réserve 101-140 dans la famille : ${ok}/40 ; couche géométrie+anatomie+style entièrement verte : ${gaf}/40.`, '', '| candidat | verdict | axes connus | hors plage |', '|---|---|---|---|');
const cands: [string, ReturnType<typeof ref>][] = [...['ref-h43-curly_twin_puffs', 'ref-h04-hime_twin_buns', 'ref-h09-braided_updo', 'ref-12-cornrow_long_side', 'ref-02-side_sweep', 'ref-03-swept_back'].map((id) => [id, ref(id)] as [string, ReturnType<typeof ref>]), ['BOB (lames)', describeLocks('BOB', G.generate(G.BOB, 5))], ['PIXIE (lames)', describeLocks('PIXIE', G.generate(G.PIXIE, 5))]];
for (const [k, d] of cands) { const c = checkInFamily(F, d); L.push(`| ${k} | ${c.inconclusive ? 'non concluant' : c.pass ? 'dans la famille' : 'REFUSÉ'} | ${(c.knownShare * 100).toFixed(0)} % | ${c.out.map((o) => `${o.axis} (+${o.excess.toFixed(1)} tol)`).join(', ') || '—'} |`); }
L.push('', 'Aires d\'encre (H²) :', '```', JSON.stringify(areas), '```'); writeFileSync(`${OUT}/data/validation.md`, L.join('\n') + '\n');

// 4 — analyse des trous : pour chaque référence, famille de lames la plus proche (axes de masse et de mise en page seulement)
const gens: Record<string, never> = { BOB: G.BOB, SHAG: G.SHAG, HIME: G.HIME, PIXIE: G.PIXIE, LOB: G.LOB_WISPY, DOUBLE_BUNS: G.DOUBLE_BUNS, TOP_BUN: G.TOP_BUN, PONYTAIL: G.PONYTAIL, TWIN_BRAIDS: G.TWIN_BRAIDS, TOUSLED: G.TOUSLED } as never;
const fam = Object.entries(gens).map(([k, P]) => [k, makeFamily(k, Array.from({ length: 12 }, (_, i) => ({ id: k + i, kind: 'lock' as const, origin: 'seed' as const, d: describeLocks(k + i, G.generate(P as never, i + 1)) })))] as const);
const axes = AXES.filter((a) => a.group === 'mass' || a.group === 'layout').map((a) => a.id);
const G2: string[] = ['# Analyse des trous : référence → famille de lames la plus proche', '', 'Distance = dépassement moyen en unités de tol sur les axes de masse/mise en page connus ; > 3 = aucune famille du moteur ne la couvre.', '', '| référence | plus proche | distance | 2e | axe le plus loin |', '|---|---|---|---|---|'];
for (const id of listRepresentations()) { const r = getRepresentation(id)!; if (!r.faithful || id.startsWith('gen-')) continue; const d = describeProfile(id, r.faithful, structureOf(r)!);
  const ds = fam.map(([k, f]) => [k, distanceToFamily(f, d, axes)] as const).sort((a, b) => a[1].dist - b[1].dist); const a = ds[0]!; const b = ds[1]!;
  G2.push(`| ${id.slice(4)} | ${a[0]} | ${Number.isFinite(a[1].dist) ? a[1].dist.toFixed(1) : '∞'} | ${b[0]} ${Number.isFinite(b[1].dist) ? b[1].dist.toFixed(1) : '∞'} | ${a[1].worst ? `${a[1].worst.axis} (+${a[1].worst.excess.toFixed(1)})` : '—'} |`); }
writeFileSync(`${OUT}/data/gap-analysis.md`, G2.join('\n') + '\n');
console.log('axes', AXIS_IDS.length);

// 5 — preuve de la tentative abandonnée (profil de lames « CURLY_PUFF »), si l'image du bac à sable est fournie
const dir = process.argv[2]; if (dir && existsSync(`${dir}/curly1.png`)) copyFileSync(`${dir}/curly1.png`, `${OUT}/03-tentative-lames-abandonnee.png`);
console.log('ok');
