import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks, type FaceLandmarks } from '../../src/face';
import { posedFace } from '../../src/face/pose';
import { ALL_BUILTIN, BUILTIN } from '../../src/hair-grammar/repr/builtin';
import { BOARD } from '../../src/hair-grammar/repr/builtin-board';
import { featureBoxes, fitYaw, refMapFromFace, restituteScene, ribbonsToLocks, solidsToLocks, verifyRestitution } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { FaceParams } from '../../src/schema';

/** Preuves visuelles des passes 15 (cellules 05-12, vérification du rendu, hybride des masses) → artefacts/hair-board-rows/. `npx tsx scripts/hair-grammar/artefacts-pass15.ts` */
const OUT = 'artefacts/hair-board-rows'; mkdirSync(OUT, { recursive: true });
const png = (svg: string, w: number): Buffer => new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng();
const save = (n: string, svg: string, w: number): void => { writeFileSync(`${OUT}/${n}`, png(svg, w)); console.log(n); };
const sheet = readFileSync('artefacts/visual-inspiration-01.jpg').toString('base64');
const CELLS: Record<string, [number, number, number, number]> = { 'ref-05-messy_fringe': [0, 185, 152, 380], 'ref-06-wavy_swept': [150, 185, 292, 380], 'ref-07-undercut_pompadour': [276, 185, 420, 380], 'ref-08-curled_updo': [414, 185, 564, 380], 'ref-09-tousled_top_knot': [0, 385, 152, 564], 'ref-10-layered_dark_fringe': [150, 385, 292, 564], 'ref-12-cornrow_long_side': [414, 385, 564, 564] };
// 01 — référence | restitution de la couche fidèle (hors moteur : même scène que la planche), 2 planches
const PX = 3; const rows = (ids: string[]): string => ids.map((id, i) => {
  const c = CELLS[id] as [number, number, number, number]; const w = c[2] - c[0]; const h = c[3] - c[1]; const rep = BOARD.find((r) => r.id === id)!; const y = i * (h * PX + 24);
  const mine = png(restituteScene(rep, { w, h, px: PX }), w * PX).toString('base64');
  return `<text x="4" y="${y + 16}" font-family="sans-serif" font-size="14">${id} — référence (gauche) | restitution des rubans (droite)</text><svg x="0" y="${y + 22}" width="${w * PX}" height="${h * PX}" viewBox="${c[0]} ${c[1]} ${w} ${h}"><image href="data:image/jpeg;base64,${sheet}" width="564" height="564"/></svg><image href="data:image/png;base64,${mine}" x="${w * PX + 8}" y="${y + 22}" width="${w * PX}" height="${h * PX}"/>`;
}).join('');
const H = (ids: string[]): number => ids.reduce((s, id) => s + ((CELLS[id] as number[])[3] as number - (CELLS[id] as number[])[1]!) * PX + 24, 0);
const A = ['ref-05-messy_fringe', 'ref-06-wavy_swept', 'ref-07-undercut_pompadour', 'ref-08-curled_updo']; const B = ['ref-09-tousled_top_knot', 'ref-10-layered_dark_fringe', 'ref-12-cornrow_long_side'];
for (const [n, ids] of [['01a-reference-vs-restitution-05-08.png', A], ['01b-reference-vs-restitution-09-12.png', B]] as const) save(n, `<svg xmlns="http://www.w3.org/2000/svg" width="940" height="${H([...ids])}"><rect width="100%" height="100%" fill="#fff"/>${rows([...ids])}</svg>`, 940);
// 02 — moteur principal : tête COMPLÈTE (visage du moteur + cheveux restitués au lacet ajusté), 2 couleurs ; zones vérifiées en surimpression (vert = libre, rouge = recouverte)
const lmOf = (seed: number): { lm: FaceLandmarks; host: { face: Record<string, unknown>; width: number; height: number }; objs: SceneInput['objects'] } => { const f = generateRandomFace(seed, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number }; return { lm: faceLandmarks(FaceParams.parse(host.face), host.width, host.height), host, objs: f.objects }; };
const reps = ALL_BUILTIN.filter((r) => r.faithful); let overlay = ''; const objs: SceneInput['objects'] = []; const S = 0.62;
[['#2b1d14', 321], ['#d9a441', 7]].forEach(([col, seed], row) => reps.forEach((rep, i) => {
  const x = 150 + (i % 6) * 300; const y = 270 + (row * 2 + (i >= 6 ? 1 : 0)) * 410;
  const f = generateRandomFace(seed as number, { id: `h${row}${i}`, transform: { x, y, scale: S }, hair: { style: 'bald' as never, color: col as string, seed: 4 } });
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number }; const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(rep.faithful as RibbonProfile, rep.anchor, lm);
  host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id } } }; objs.push(...f.objects);
  const v = verifyRestitution(rep, lm, { yawDeg: fit.yawDeg }); const P = rep.faithful as RibbonProfile; const U = 2 * (lm.chinY - lm.eyeY);
  for (const z of featureBoxes(P, U, lm, posedFace(lm, fit.yawDeg), rep.anchor.eye)) { const bad = (v.measures[`encre_${z.name}`] ?? 0) > 0.05; overlay += `<rect x="${x + z.box[0] * S}" y="${y + z.box[1] * S}" width="${(z.box[2] - z.box[0]) * S}" height="${(z.box[3] - z.box[1]) * S}" fill="none" stroke="${bad ? '#d33' : '#2a2'}" stroke-width="1.2"/>`; }
  overlay += `<text x="${x - 130}" y="${y + 212}" font-size="12" font-family="sans-serif" fill="${v.ok ? '#171' : '#a22'}">${rep.id.slice(4)} ${fit.yawDeg}° ${v.ok ? 'rendu OK' : 'rendu : défauts mesurés'}</text>`;
}));
const sc = compileScene({ width: 1800, height: 1720, background: '#efece6', objects: objs } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
save('02-moteur-principal-11-refs-2-couleurs-zones.png', sc.svg.replace('</svg>', `${overlay}</svg>`), 1800);
// 03 — vérification du rendu : 11 références × 4 graines (+ JSON des mesures)
const SEEDS = [321, 7, 42, 1000]; const all: Record<string, unknown> = {}; let tab = ''; const cw = 240;
reps.forEach((rep, i) => SEEDS.forEach((seed, j) => {
  const { lm } = lmOf(seed); const v = verifyRestitution(rep, lm); const bad = [...v.geometry.checks, ...v.anatomy.checks, ...v.style.checks].filter((c) => !c.ok);
  all[`${rep.id}@${seed}`] = { yawDeg: v.yawDeg, ok: v.ok, restituted: v.restituted, failing: bad.map((c) => `${c.name}=${c.value.toFixed(3)}`), measures: v.measures };
  tab += `<rect x="${230 + j * cw}" y="${40 + i * 26}" width="${cw - 4}" height="22" fill="${v.ok ? '#cfe8cf' : '#f2cccc'}"/><text x="${234 + j * cw}" y="${56 + i * 26}" font-size="11" font-family="sans-serif">${v.ok ? 'OK' : bad.map((c) => c.name.replace(/ \(part\)| \/ H.*/, '').replace('cheveux sur ', 'sur ')).join(' + ')}</text>`;
  if (j === 0) tab += `<text x="6" y="${56 + i * 26}" font-size="12" font-family="sans-serif">${rep.id}</text>`;
}));
writeFileSync(`${OUT}/03-verification-rendu.json`, `${JSON.stringify(all, null, 1)}\n`);
save('03-verification-rendu-11x4.png', `<svg xmlns="http://www.w3.org/2000/svg" width="${230 + 4 * cw}" height="${60 + reps.length * 26}"><rect width="100%" height="100%" fill="#fff"/><text x="6" y="22" font-size="13" font-family="sans-serif" font-weight="bold">Vérification du rendu restitué (géométrie · anatomie · style) — colonnes : graines ${SEEDS.join(' · ')}</text>${tab}</svg>`, 1200);
// 04 — hybride : mèches des rubans seuls vs rubans + masses (réf. 04), couleur = rang
const rep4 = BUILTIN.find((r) => r.id === 'ref-04-undercut_bun')!; const P4 = rep4.faithful as RibbonProfile; const { lm } = lmOf(321); const map = refMapFromFace(P4, rep4.anchor, lm, posedFace(lm, fitYaw(P4, rep4.anchor, lm).yawDeg));
const rb = ribbonsToLocks(P4, map, lm.W); const sm = solidsToLocks(P4, map, lm.W, rb.locks.length); const COL: Record<string, string> = { mass: '#c0392b', main: '#e67e22', fine: '#2980b9', hairline: '#95a5a6' };
const draw = (locks: typeof rb.locks, ox: number): string => `<g transform="translate(${ox + 260} 330) scale(0.9)">${locks.map((k) => `<path d="M${k.poly.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z" fill="${COL[k.rank]}" fill-opacity="0.45" stroke="${COL[k.rank]}" stroke-width="0.6"/>`).join('')}</g>`;
const cnt = (ls: typeof rb.locks): string => (['mass', 'main', 'fine', 'hairline'] as const).map((r) => `${r} ${ls.filter((k) => k.rank === r).length}`).join(' · ');
save('04-hybride-rubans-vs-rubans-plus-masses-ref04.png', `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="640"><rect width="100%" height="100%" fill="#fff"/><text x="10" y="22" font-size="14" font-family="sans-serif">ref-04 — mèches des rubans seuls : ${cnt(rb.locks)}</text><text x="560" y="22" font-size="14" font-family="sans-serif">rubans + masses : ${cnt([...rb.locks, ...sm.locks])}</text>${draw(rb.locks, 0)}${draw([...rb.locks, ...sm.locks], 550)}</svg>`, 1100);
