import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { landmarks, sectionAt } from '../../src/hair-grammar/head';
import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';
import { getRepresentation, listRepresentations } from '../../src/hair-grammar/repr/registry';
import { ribbonOutline, type Ribbon } from '../../src/hair-grammar/ribbon';
import { poseOf, qRotate } from '../../src/hair-grammar/structure/quat';
import { buildStructure } from '../../src/hair-grammar/structure/build';
import { silhouetteAt, H0, projectVolume } from '../../src/hair-grammar/structure/volume';
import { skullEdges, geometryOf } from '../../src/hair-grammar/structure/regions';
import { verifyStructure } from '../../src/hair-grammar/structure/verify';
import { deduceRefPose } from '../../src/hair-grammar/structure/volume';
import { FACE01 } from '../../src/hair-grammar/ribbon-verify';
import type { HairStructure, Strand } from '../../src/hair-grammar/structure/types';
import { v3 } from '../../src/hair-grammar/vec';

/**
 * ARTEFACTS passe 19 — la structure extraite des références (docs/HAIR-EXTRACTION-METHOD.md), en images : (1) régions et silhouette du crâne déduite, (2) états de certitude (sens racine → pointe, profondeur),
 * (3) graphe de relations typées, (4) rotation de la TÊTE ENTIÈRE avec les mèches dont la profondeur est déduite (angles demandés −360° … +720°). Usage : `npx tsx scripts/hair-grammar/artefacts-pass19.ts [dossier]`.
 */
const OUT = process.argv[2] ?? 'artefacts/hair-engine-pass19/structure';
mkdirSync(OUT, { recursive: true });
if (!ensureBuiltinRepresentations().complete) throw new Error('registre incomplet');
const COLOR: Record<string, string> = { crown: '#c0392b', fringe: '#e67e22', temple: '#1f78b4', 'ear-nape': '#2e9d5b', halo: '#8e44ad', fall: '#6b7a86' };
const png = (svg: string, w: number): Buffer => Buffer.from(new Resvg(svg, { font: { loadSystemFonts: true, defaultFontFamily: 'DejaVu Sans' }, fitTo: { mode: 'width', value: w } }).render().asPng());
const esc = (t: string): string => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const f2 = (n: number): string => (Math.round(n * 100) / 100).toString();
const poly = (pts: readonly (readonly [number, number])[]): string => pts.map((p) => `${f2(p[0])},${f2(p[1])}`).join(' ');

interface Panel { readonly w: number; readonly h: number; readonly body: string; readonly title: string; readonly sub: string }
const PW = 440; const PH = 560; const HEAD = 46;
const wrap = (t: string, n = 66): string[] => { const out: string[] = []; let cur = ''; for (const w of t.split(' ')) { if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } if (cur) out.push(cur); return out; };
const frame = (panels: readonly Panel[], title: string): string => {
  const W = PW * panels.length; const parts = panels.map((p, i) => `<g transform="translate(${i * PW},${HEAD})"><rect width="${PW}" height="${PH}" fill="#fbfaf7" stroke="#d8d4cb"/>${p.body}<text x="10" y="20" font-size="15" font-weight="700" fill="#222">${esc(p.title)}</text>${wrap(p.sub).map((l, k, a) => `<text x="10" y="${PH - 8 - (a.length - 1 - k) * 14}" font-size="11" fill="#555">${esc(l)}</text>`).join('')}</g>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${PH + HEAD}"><rect width="100%" height="100%" fill="#fff"/><text x="10" y="30" font-size="18" font-weight="700" fill="#111">${esc(title)}</text>${parts.join('')}</svg>`;
};

/** Repère de tête de la référence (u, v en H) → panneau : échelle fixe, origine = œil proche placé à 62 % de la largeur, 54 % de la hauteur. */
const S2 = 235; const X0 = PW * 0.6; const Y0 = PH * 0.56;
const px = (u: number, v: number): [number, number] => [X0 + u * S2, Y0 + v * S2];
const P2 = (pts: readonly (readonly [number, number])[]): string => poly(pts.map((p) => px(p[0], p[1])));

function skullPath(S: HairStructure, hs: number, eyeShift: number, yaw: number): string {
  const g = geometryOf(undefined, -1, yaw, 0, eyeShift, hs); const L: [number, number][] = []; const R: [number, number][] = [];
  for (let v = -0.5; v <= 0.54; v += 0.02) { const e = skullEdges(g, v); if (e) { L.push(px(e.l, v)); R.push(px(e.r, v)); } }
  void S; return `<polyline points="${poly([...L, ...R.reverse()])}" fill="none" stroke="#7a7466" stroke-width="1.5" stroke-dasharray="5 3"/>`;
}
const ribbonsBg = (P: HairStructure | null, rep: NonNullable<ReturnType<typeof getRepresentation>>): string => {
  void P; const f = rep.faithful!.frame; const to = (x: number, y: number): [number, number] => px((x - f.ox) / f.unit, (y - f.oy) / f.unit);
  return rep.faithful!.ribbons.filter((r) => r.role === 'hair').map((r: Ribbon) => `<polygon points="${poly(ribbonOutline(r, f, 1, 0.5).map((q) => to(q.x, q.y)))}" fill="#e4e0d6"/>`).join('');
};

function structurePanels(id: string): { svg: string; S: HairStructure } {
  const rep = getRepresentation(id)!; const P = rep.faithful!; const S = buildStructure(id, P, rep.anchor); const lm = P.landmarks ?? FACE01;
  const { view, hScale } = deduceRefPose(rep.anchor, lm.faceContourU); const yaw = (S.style.pose.yawDeg as { value: number }).value;
  const bg = ribbonsBg(S, rep); const sk = skullPath(S, hScale, -view.tx, yaw);
  const eye = `<circle cx="${px(0, 0)[0]}" cy="${px(0, 0)[1]}" r="4" fill="none" stroke="#111"/>`; const axis = (S.style.pose.axisU as { value: number }).value; const ax = `<line x1="${px(axis, -0.7)[0]}" y1="${px(axis, -0.7)[1]}" x2="${px(axis, 0.6)[0]}" y2="${px(axis, 0.6)[1]}" stroke="#9a9a9a" stroke-dasharray="2 3"/>`;
  const line = (s: Strand, col: string, w: number, dash = ''): string => `<polyline points="${P2((s.centre as { value: readonly (readonly [number, number])[] }).value)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  // (1) régions
  const regions = S.strands.map((s) => line(s, COLOR[S.regions.find((r) => r.id === s.region)!.kind] as string, 2)).join('');
  const rk = [...new Set(S.regions.map((r) => r.kind))].map((k, i) => `<rect x="10" y="${34 + i * 15}" width="10" height="10" fill="${COLOR[k]}"/><text x="25" y="${43 + i * 15}" font-size="11" fill="#333">${k} (${S.regions.filter((r) => r.kind === k).reduce((a, r) => a + r.strands.length, 0)})</text>`).join('');
  // (2) certitude : vert = sens racine → pointe déduit (flèche vers la pointe), gris = sens inconnu ; trait plein bleu = profondeur déduite, pointillé = inconnue
  const arrows: string[] = [];
  const cert = S.strands.map((s) => { const known = s.rootEnd.state === 'deduced'; const vol = s.volume.state === 'deduced'; const col = known ? '#1b9e5a' : '#9a9a9a';
    if (known && s.tip.state === 'deduced') { const c = (s.centre as { value: readonly (readonly [number, number])[] }).value; const t = s.tip.value; const j = t === c[0] ? 0 : c.length - 1; const q = c[j === 0 ? 2 : c.length - 3] as readonly [number, number]; const [x1, y1] = px(t[0], t[1]); const [x0, y0] = px(q[0], q[1]); const a = Math.atan2(y1 - y0, x1 - x0); arrows.push(`<polygon points="${f2(x1)},${f2(y1)} ${f2(x1 - 6 * Math.cos(a - 0.45))},${f2(y1 - 6 * Math.sin(a - 0.45))} ${f2(x1 - 6 * Math.cos(a + 0.45))},${f2(y1 - 6 * Math.sin(a + 0.45))}" fill="${col}"/>`); }
    return line(s, vol ? '#1f5fbf' : col, vol ? 2.4 : 1.4, vol ? '' : '3 3'); }).join('');
  const nRoot = S.strands.filter((s) => s.rootEnd.state === 'deduced').length; const nVol = S.strands.filter((s) => s.volume.state === 'deduced').length;
  // (3) relations
  const cen = new Map(S.strands.map((s) => [s.id, (() => { const c = (s.centre as { value: readonly (readonly [number, number])[] }).value; const m = c[c.length >> 1] as readonly [number, number]; return px(m[0], m[1]); })()]));
  const edgeCol: Record<string, [string, number]> = { neighbor: ['#b8b2a2', 0.8], continuity: ['#e67e22', 2], overlap: ['#d62728', 1.6], 'occlusion-order': ['#d62728', 0], 'parent-direct': ['#1f78b4', 2.2] };
  const rel = S.edges.filter((e) => edgeCol[e.kind] && edgeCol[e.kind]![1] > 0 && cen.has(e.a) && cen.has(e.b)).sort((a, b) => (a.kind === 'neighbor' ? -1 : 0) - (b.kind === 'neighbor' ? -1 : 0)).map((e) => { const a = cen.get(e.a)!; const b = cen.get(e.b)!; return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${edgeCol[e.kind]![0]}" stroke-width="${edgeCol[e.kind]![1]}"${e.kind === 'continuity' ? '' : ''}/>`; }).join('');
  const count = (k: string): number => S.edges.filter((e) => e.kind === k).length;
  const panels: Panel[] = [
    { w: PW, h: PH, title: `1 · régions + crâne déduit`, sub: `${S.strands.length} mèches, ${S.regions.length} régions, ${S.groups.length} groupes ; lacet déduit ${f2(yaw)}°`, body: `${bg}${sk}${ax}${eye}${regions}${rk}` },
    { w: PW, h: PH, title: `2 · certitude`, sub: `vert + flèche = sens racine→pointe déduit (${nRoot}/${S.strands.length}) ; bleu = profondeur déduite (${nVol}) ; gris pointillé = inconnu`, body: `${bg}${sk}${eye}${cert}${arrows.join('')}` },
    { w: PW, h: PH, title: `3 · relations typées`, sub: `voisines ${count('neighbor')} · continuité ${count('continuity')} (orange) · croisements ${count('overlap')} (rouge, ordre INCONNU) · parent ${count('parent-direct')} (bleu)`, body: `${bg}${sk}${eye}${rel}` },
  ];
  return { svg: frame(panels, `${id} — structure extraite (méthode TODO-HAIR-REFERENCE-EXTRACTION, 5 niveaux)`), S };
}

/** Tête entière en rotation : anneaux de la tête par défaut + repères du visage + mèches à profondeur déduite (pleines = côté caméra, pâles = derrière la tête). */
/** Vue légèrement DU DESSUS (tangage −18°) : sans elle les anneaux de la tête sont vus par la tranche, donc des droites. */
const VIEW_PITCH = -18;
function headSheet(id: string, angles: readonly number[]): string {
  const rep = getRepresentation(id)!; const S = buildStructure(id, rep.faithful!, rep.anchor); const lmk = landmarks(H0); const SC = 230; const cx = PW / 2; const cy = PH * 0.52;
  const refYaw = (S.style.pose.yawDeg as { value: number }).value; const view = { s: SC, tx: cx, ty: cy };
  const panels: Panel[] = angles.map((a) => {
    const pose = poseOf(refYaw + a, VIEW_PITCH); const vis = (p: { x: number; y: number; z: number }): boolean => qRotate(pose.q, v3(p.x / (H0.rx * H0.rx), p.y / (H0.ry * H0.ry), (p.z - H0.cz) / (H0.rz * H0.rz))).z > 0;
    const pr = (p: { x: number; y: number; z: number }): [number, number] => { const r = qRotate(pose.q, p); return [view.tx + SC * r.x, view.ty + SC * r.y]; };
    let rings = ''; for (let y = -0.44; y <= 0.52; y += 0.08) { const s = sectionAt(H0, y); const pts: [number, number][] = []; for (let t = 0; t <= 64; t++) { const th = (t / 64) * Math.PI * 2; pts.push(pr({ x: s.a * Math.cos(th), y, z: s.zc + s.b * Math.sin(th) })); } rings += `<polyline points="${poly(pts)}" fill="none" stroke="#cfc9bb" stroke-width="1"/>`; }
    const lms = [['eyeR', lmk.eyeR], ['eyeL', lmk.eyeL], ['noseTip', lmk.noseTip], ['mouth', lmk.mouth], ['chin', lmk.chin], ['earR', lmk.earR], ['earL', lmk.earL]] as const;
    const marks = lms.map(([n, p]) => { const q = pr(p); const v = vis(p); return `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${n === 'noseTip' ? 5 : 3.5}" fill="${v ? '#222' : 'none'}" stroke="#222" stroke-opacity="${v ? 1 : 0.25}" opacity="${v ? 1 : 0.5}"/>`; }).join('');
    let n3 = 0; let strands = '';
    for (const s of S.strands) {
      if (s.volume.state !== 'deduced') continue; n3++; const pj = projectVolume(s.volume.value, pose, view); const col = COLOR[S.regions.find((r) => r.id === s.region)!.kind] as string;
      for (let i = 1; i < pj.pts.length; i++) { const A = pj.pts[i - 1]; const B = pj.pts[i]; if (!A || !B) continue; const on = A.visible && B.visible; strands += `<line x1="${f2(A.x)}" y1="${f2(A.y)}" x2="${f2(B.x)}" y2="${f2(B.y)}" stroke="${col}" stroke-width="${on ? 1.9 : 1}" stroke-opacity="${on ? 0.95 : 0.18}" stroke-linecap="round"/>`; }
    }
    const lab = a === 0 ? 'réf.' : `réf. ${a > 0 ? '+' : ''}${a}°`;
    return { w: PW, h: PH, title: `${lab} (lacet absolu ${f2(refYaw + a)}°)`, sub: `réduit ${f2(pose.yaw.wrapped)}° · tours ${pose.yaw.turns} · ${n3}/${S.strands.length} mèches avec profondeur déduite (les autres ne sont PAS placées)`, body: `${rings}${strands}${marks}` };
  });
  return frame(panels, `${id} — tête entière en rotation (quaternions) : mèches à profondeur déduite (hypothèse : posées sur la coque, décollement 0,01–0,12 H)`);
}

const ids = listRepresentations().filter((i) => getRepresentation(i)!.faithful); const inventory: Record<string, unknown> = {};
for (const id of ids) {
  const { svg, S } = structurePanels(id); writeFileSync(`${OUT}/${id}-structure.png`, png(svg, PW * 3));
  const R = verifyStructure(S, getRepresentation(id)!.faithful!); const kinds: Record<string, number> = {}; S.edges.forEach((e) => (kinds[e.kind] = (kinds[e.kind] ?? 0) + 1));
  inventory[id] = { strands: S.strands.length, dropped: S.dropped.length, regions: S.regions.length, groups: S.groups.length, edges: kinds, states: R.states.total, issues: R.issues.length, layers: R.layers.map((l) => `${l.layer}:${l.ok}`), yawDeg: (S.style.pose.yawDeg as { value: number }).value };
}
for (const id of ['ref-01-tousled', 'ref-h14-curly_afro_crown', 'ref-09-tousled_top_knot']) writeFileSync(`${OUT}/${id}-tete-rotation-360.png`, png(headSheet(id, [0, 45, 90, 135, 180]), PW * 5));
for (const id of ['ref-01-tousled']) { writeFileSync(`${OUT}/${id}-tete-rotation-multi-tours.png`, png(headSheet(id, [-360, -180, 360, 540, 720]), PW * 5)); }
writeFileSync(`${OUT}/inventaire.json`, JSON.stringify(inventory, null, 1));
void silhouetteAt;
console.log(`artefacts : ${ids.length} structures, 4 feuilles de rotation → ${OUT}`);
