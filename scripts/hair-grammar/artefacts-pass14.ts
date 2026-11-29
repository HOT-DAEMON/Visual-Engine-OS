/**
 * Artefacts de la passe 14 (docs/HAIR-REPR.md) : preuves visuelles + rapport chiffré dans artefacts/hair-repr/.
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass14.ts   (déterministe : mêmes graines, aucun hasard)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { posedFace } from '../../src/face/pose';
import { BUILTIN } from '../../src/hair-grammar/repr/builtin';
import { registerRepresentation } from '../../src/hair-grammar/repr/registry';
import { fitYaw, refMapFromFace, restituteScene, ribbonsToLocks, verifyRepresentation } from '../../src/hair-grammar/repr';
import { ribbonScene } from '../../src/hair-grammar/ribbon-scene';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { FaceParams } from '../../src/schema';

const OUT = 'artefacts/hair-repr'; mkdirSync(OUT, { recursive: true });
const png = (svg: string, w: number): Buffer => new Resvg(svg, { fitTo: { mode: 'width', value: w }, background: '#ffffff' }).render().asPng() as Buffer;
const b64 = (b: Buffer, mime = 'image/png'): string => `data:${mime};base64,${b.toString('base64')}`;
const sheet = readFileSync('artefacts/visual-inspiration-01.jpg');
const CELLS: Record<string, { crop: [number, number, number, number]; roi: [number, number, number, number] }> = {
  'ref-01-tousled': { crop: [0, 0, 150, 170], roi: [0, 0, 150, 170] }, 'ref-02-side_sweep': { crop: [150, 0, 292, 170], roi: [150, 0, 292, 170] },
  'ref-03-swept_back': { crop: [276, 0, 420, 170], roi: [287, 0, 416, 152] }, 'ref-04-undercut_bun': { crop: [414, 0, 564, 170], roi: [418, 0, 563, 152] },
};
const text = (x: number, y: number, t: string, s = 15, c = '#222'): string => `<text x="${x}" y="${y}" font-family="Inter, sans-serif" font-size="${s}" fill="${c}">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
const save = (name: string, svg: string, w: number): void => { writeFileSync(`${OUT}/${name}`, png(svg, w)); console.log('écrit', name); };
const face = (seed: number, id: string, x: number, y: number, s: number, color: string, style = 'bald') => {
  const f = generateRandomFace(seed, { id, transform: { x, y, scale: s }, hair: { style: style as never, color, seed: 4 } });
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  return { f, host, lm: faceLandmarks(FaceParams.parse(host.face), host.width, host.height) };
};
const scene = (w: number, h: number, objects: SceneInput['objects'], bg = '#e9e6e1'): string => { const r = compileScene({ width: w, height: h, background: bg, objects } as SceneInput); if (!r.ok) throw new Error(r.issues.join('\n')); return r.svg; };

// 01 — restitution fidèle : référence | restitution par le chemin du moteur principal (même grammaire de chemins), 4 cellules
{
  const PX = 4; let body = ''; const W = 150 * PX;
  BUILTIN.forEach((rep, i) => {
    const view = { w: 150, h: 170, px: PX }; const c = CELLS[rep.id]!;
    const ref = `<svg x="${i * (W + 10)}" y="30" width="${W}" height="${170 * PX}" viewBox="${c.crop[0]} ${c.crop[1]} 150 170" preserveAspectRatio="xMinYMin slice"><image href="${b64(sheet, 'image/jpeg')}" x="0" y="0" width="564" height="564" image-rendering="optimizeQuality"/></svg>`;
    body += ref + `<image href="${b64(png(restituteScene(rep, view), W), 'image/png')}" x="${i * (W + 10)}" y="${30 + 170 * PX + 10}" width="${W}" height="${170 * PX}"/>` + text(i * (W + 10) + 4, 20, `${rep.id} — référence (haut) / restitution (bas)`);
  });
  save('01-restitution-4-refs.png', `<svg xmlns="http://www.w3.org/2000/svg" width="${4 * (W + 10)}" height="${30 + 2 * 170 * PX + 20}"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`, 1800);
}
// 02 — têtes entières dans le moteur principal, chaque référence à SON lacet mesuré, deux couleurs de cheveux
const verdicts: Record<string, unknown> = {};
{
  const objs: SceneInput['objects'] = []; let cap = '';
  [['#2b1d14', 321], ['#d9a441', 7]].forEach(([col, seed], row) => BUILTIN.forEach((rep, i) => {
    const x = 250 + i * 500; const y = 330 + row * 620; const { f, host, lm } = face(seed as number, `h${row}${i}`, x, y, 0.85, col as string);
    const fit = fitYaw(rep.faithful as RibbonProfile, rep.anchor, lm); host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id } } }; objs.push(...f.objects);
    cap += text(x - 200, y + 290, `${rep.id} · lacet ${fit.yawDeg}° · écart ${fit.gap.toFixed(3)} H`, 14);
  }));
  const s = scene(2000, 1240, objs); save('02-moteur-principal-4-refs-2-couleurs.png', s.replace('</svg>', `${cap}</svg>`), 2000);
}
// 03 — œil lointain de la cellule 04 : avant (masse pleine qui l'avale) / après (solid_exclude_boxes)
{
  const rep = BUILTIN[3]!; const P = rep.faithful as RibbonProfile; const PX = 8; const x0 = 425, y0 = 70, w = 45, h = 45;
  const after = ribbonScene(P, { w: 150, h: 170, px: PX }, undefined, new Set(['hair']), 'ribbons');
  // « avant » : même cellule, extraction SANS solid_exclude_boxes (config copiée dans un dossier temporaire, rien n'est écrit dans le dépôt)
  const tmp = mkdtempSync(join(tmpdir(), 'cell04-')); const cfg = JSON.parse(readFileSync('scripts/hair-grammar/cells/04-undercut_bun.json', 'utf8')) as Record<string, unknown>; delete cfg['solid_exclude_boxes'];
  writeFileSync(join(tmp, 'cfg.json'), JSON.stringify({ ...cfg, image: join(process.cwd(), String(cfg['image'])) })); mkdirSync(join(tmp, 'chk'));
  execFileSync('python3', ['scripts/hair-grammar/analyze-cell.py', join(tmp, 'cfg.json'), join(tmp, 'before.json'), join(tmp, 'chk')], { stdio: 'ignore' });
  const beforeSvg = ribbonScene(JSON.parse(readFileSync(join(tmp, 'before.json'), 'utf8')) as RibbonProfile, { w: 150, h: 170, px: PX }, undefined, new Set(['hair']), 'ribbons');
  const cell = (svg: string, i: number, t: string): string => `<svg x="${i * (w * PX + 10)}" y="30" width="${w * PX}" height="${h * PX}" viewBox="0 0 ${w * PX} ${h * PX}"><rect width="100%" height="100%" fill="#fff"/><g transform="translate(${-(x0 - 414) * PX} ${-y0 * PX})"><image href="${b64(png(svg, 150 * PX))}" width="${150 * PX}" height="${170 * PX}"/></g></svg>${text(i * (w * PX + 10) + 4, 20, t)}`;
  const refc = `<svg x="0" y="30" width="${w * PX}" height="${h * PX}" viewBox="${x0} ${y0} ${w} ${h}"><image href="${b64(sheet, 'image/jpeg')}" width="564" height="564"/></svg>${text(4, 20, 'référence')}`;
  save('03-oeil-lointain-cellule04.png', `<svg xmlns="http://www.w3.org/2000/svg" width="${3 * (w * PX + 10)}" height="${h * PX + 40}"><rect width="100%" height="100%" fill="#fff"/>${refc}${cell(beforeSvg, 1, 'avant : masse pleine « cheveux »')}${cell(after, 2, 'après : solid_exclude_boxes')}</svg>`, 1100);
}
// 04 — masque des bandes de ton sur le visage : avant (sans masque) / après (réf. 03 au lacet mesuré)
{
  const rep = BUILTIN[2]!; const P = rep.faithful as RibbonProfile; const objs: SceneInput['objects'] = []; let cap = '';
  registerRepresentation({ ...rep, id: 'ref-03-sans-masque', faithful: { ...P, solids: P.solids.filter((q) => q.role === 'hair'), protect: [] } });
  ['ref-03-sans-masque', rep.id].forEach((id, i) => {
    const { f, host, lm } = face(321, `m${i}`, 250 + i * 500, 330, 0.85, '#2b1d14'); const yaw = fitYaw(P, rep.anchor, lm).yawDeg;
    host.face = { ...host.face, headPose: { yawDeg: yaw }, hair: { ...(host.face.hair as object), reference: { id, layers: 'ribbons' } } }; objs.push(...f.objects);
    cap += text(60 + i * 500, 600, ['avant : bandes de ton sur le visage', 'après : masque face + zones protégées'][i]!, 14);
  });
  save('04-masque-visage-avant-apres.png', scene(1000, 620, objs).replace('</svg>', `${cap}</svg>`), 1000);
}
// 05 — hybride : mèches 2D dérivées des rubans (contours par rang), au lacet mesuré, sur la tête du moteur principal
{
  const rep = BUILTIN[3]!; const P = rep.faithful as RibbonProfile; const { f, host, lm } = face(321, 'hy', 420, 340, 1, '#2b1d14');
  const yaw = fitYaw(P, rep.anchor, lm).yawDeg; host.face = { ...host.face, headPose: { yawDeg: yaw } };
  const head = png(scene(800, 660, f.objects, '#ffffff'), 800); const r = ribbonsToLocks(P, refMapFromFace(P, rep.anchor, lm, posedFace(lm, yaw)), lm.W);
  const col: Record<string, string> = { mass: '#c0392b', main: '#e67e22', fine: '#2980b9', hairline: '#7f8c8d' };
  const polys = r.locks.map((k) => `<polygon points="${k.poly.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="${col[k.rank]}" fill-opacity="0.22" stroke="${col[k.rank]}" stroke-width="0.7"/>`).join('');
  const rk = ['mass', 'main', 'fine', 'hairline'].map((q) => `${q} ${r.locks.filter((k) => k.rank === q).length}`).join(' · ');
  save('05-hybride-meches.png', `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="720"><rect width="100%" height="100%" fill="#fff"/><image href="${b64(head)}" width="800" height="660"/><g transform="translate(420 340)">${polys}</g>${text(8, 686, `${r.locks.length} mèches ← ${r.links.length} liens (rootKnown=false, depthKnown=false)`, 14)}${text(8, 708, rk, 14)}</svg>`, 1000);
}
// 06 — repli hors lacet : lacet mesuré (restitution) / +15° et face (rendu procédural historique, inchangé)
{
  const rep = BUILTIN[2]!; const objs: SceneInput['objects'] = []; let cap = '';
  [0, 1, 2].forEach((i) => {
    const { f, host, lm } = face(321, `g${i}`, 250 + i * 500, 330, 0.85, '#2b1d14', 'short'); const fit = fitYaw(rep.faithful as RibbonProfile, rep.anchor, lm).yawDeg; const yaw = [fit, fit + 15, 0][i]!;
    host.face = { ...host.face, headPose: { yawDeg: yaw }, hair: { ...(host.face.hair as object), reference: { id: rep.id } } }; objs.push(...f.objects);
    cap += text(60 + i * 500, 600, ['lacet mesuré : référence restituée', '+15° : repli procédural (short)', 'de face : repli procédural (short)'][i]!, 14);
  });
  save('06-repli-hors-lacet.png', scene(1500, 620, objs).replace('</svg>', `${cap}</svg>`), 1500);
}
// 07 — rapport chiffré
const rows = BUILTIN.map((rep) => { const v = verifyRepresentation(rep); return { id: rep.id, ok: v.ok, geometry: v.geometry.ok, anatomy: v.anatomy.ok, style: v.style.ok, fidelity: v.fidelity.ok, measures: v.measures, failing: [v.geometry, v.anatomy, v.style, v.fidelity].flatMap((l) => l.checks.filter((c) => !c.ok).map((c) => c.name)) }; });
verdicts['representations'] = rows; writeFileSync(`${OUT}/07-verification.json`, JSON.stringify(verdicts, null, 2)); console.log(rows.map((r) => `${r.id}: ${r.ok ? 'OK' : 'ÉCHEC ' + r.failing.join(' | ')} iou=${(r.measures['silhouette_iou'] as number).toFixed(4)}`).join('\n'));
