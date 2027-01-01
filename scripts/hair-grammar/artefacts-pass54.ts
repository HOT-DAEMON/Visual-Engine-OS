/**
 * PREUVES VISUELLES de la passe 54 : `npx tsx scripts/hair-grammar/artefacts-pass54.ts [dossier] [noms…]`.
 * Planches : vent, rafale, gravite, sources. Animations (`ffmpeg`) : rafale.gif, tete.gif.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { generateRandomFace } from '../../src';
import { faceLandmarks } from '../../src/face';
import { makeCollider } from '../../src/face/hair/sim/collider';
import { simulateChain } from '../../src/face/hair/sim/verlet';
import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';
import { getRepresentation, listRepresentations } from '../../src/hair-grammar/repr/registry';
import { chainsOf, initSim, projectChains, renderSweep, stepSim, sweepSource, verletSource, volumeSource, windFrom, windToward, type Camera, type FrameInput, type HairSource, type SimState, type WindSpec } from '../../src/hair-grammar/runtime';
import { structureOf } from '../../src/hair-grammar/structure/build';

const dir = process.argv[2] ?? 'artefacts/hair-pass54'; mkdirSync(dir, { recursive: true });
const wanted = process.argv.slice(3);
const skip = (name: string): boolean => wanted.length > 0 && !wanted.includes(name);
const TILE = 320, FPS = 24;
const FRAME = { size: TILE, span: 2.9, centre: 0.72 };
const src = sweepSource(2);

const png = (svg: string): Buffer => Buffer.from(new Resvg(svg).render().asPng());
const label = (x: number, y: number, text: string): string => `<text x="${x + 8}" y="${y + 18}" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#222">${text}</text>`;
function board(name: string, cols: number, cells: readonly { label: string; svg: string }[]): void {
  const body = cells.map((c, i) => { const x = (i % cols) * TILE, y = Math.floor(i / cols) * TILE; return `<image x="${x}" y="${y}" width="${TILE}" height="${TILE}" href="data:image/png;base64,${png(c.svg).toString('base64')}"/>${label(x, y, c.label)}`; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * TILE}" height="${Math.ceil(cells.length / cols) * TILE}"><rect width="100%" height="100%" fill="#efece6"/>${body}</svg>`;
  writeFileSync(`${dir}/planche-${name}.png`, new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
  console.log('planche', name);
}
type At = (t: number) => Omit<FrameInput, 'time'>;
function frames(s: HairSource, seconds: number, at: At): SimState[] {
  let st = initSim(s, { time: 0, ...at(0) }); const out = [st];
  for (let i = 1; i <= Math.round(seconds * FPS); i++) { st = stepSim(s, st, { time: i / FPS, ...at(i / FPS) }); out.push(st); }
  return out;
}
const settled = (at: At, seconds = 2.5): SimState => frames(src, seconds, at).at(-1)!;

if (!skip('vent')) {
  const winds: [string, WindSpec | undefined][] = [['sans vent', undefined], ['latéral gauche 8 m/s', { velocity: windFrom('left', 8) }], ['latéral droit 8 m/s', { velocity: windFrom('right', 8) }], ['frontal 9 m/s', { velocity: windFrom('front', 9) }], ['arrière 9 m/s', { velocity: windFrom('back', 9) }], ['ascendant 11 m/s', { velocity: windFrom('below', 11) }], ['oblique 9 m/s', { velocity: windToward(55, 30, 9) }]];
  const states = winds.map(([, wind]) => settled(() => ({ pose: {}, ...(wind ? { wind } : {}) })));
  const views: [string, Camera][] = [['face', {}], ['trois-quarts', { azimuth: 40 }], ['profil', { azimuth: 80 }]];
  board('vent', winds.length, views.flatMap(([view, camera]) => winds.map(([name], i) => ({ label: `${name}, ${view}`, svg: renderSweep(src, states[i]!, { ...FRAME, camera }) }))));
}

// RAFALE qui traverse de droite à gauche, sur une brise turbulente
const storm: At = () => ({ pose: {}, wind: { velocity: windFrom('left', 2), turbulence: { strength: 2.5, scale: 0.9, seed: 7 }, gusts: [{ center: [1.2, 0.9, 0], radius: 1.6, velocity: windFrom('right', 20), start: 0.4, duration: 1.9, travel: [-0.25, 0, 0] }] } });
// TÊTE : tourne vite à droite, puis à gauche, revient et s'arrête net — la chevelure suit avec retard
const ease = (k: number): number => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };
const nod: At = (t) => ({ pose: { yaw: 70 * ease((t - 0.2) / 0.5) - 140 * ease((t - 1.1) / 0.7) + 70 * ease((t - 2.2) / 0.5), roll: 18 * Math.sin(Math.PI * ease((t - 1.1) / 1.6)) } });

for (const [name, at, seconds] of [['rafale', storm, 3.5], ['tete', nod, 4]] as const) {
  if (skip(name)) continue;
  const run = frames(src, seconds, at);
  if (name === 'rafale') board(name, 6, run.filter((_, i) => i % 5 === 0 && i > 0).slice(0, 12).map((st) => ({ label: `${st.time.toFixed(2)} s`, svg: renderSweep(src, st, FRAME) })));
  const tmp = `${dir}/.images-${name}`; mkdirSync(tmp, { recursive: true });
  run.forEach((st, i) => writeFileSync(`${tmp}/${String(i).padStart(3, '0')}.png`, png(renderSweep(src, st, { ...FRAME, size: 400 }))));
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${tmp}/%03d.png`, '-vf', 'split[a][b];[a]palettegen[p];[b][p]paletteuse', `${dir}/${name}.gif`]); console.log('animation', name); } catch { console.warn('ffmpeg indisponible : pas d’animation'); }
  rmSync(tmp, { recursive: true, force: true });
}

if (!skip('gravite')) {
  const poses: [string, Record<string, number>][] = [['droite', {}], ['roulis 60°', { roll: 60 }], ['roulis 120°', { roll: 120 }], ['retournée 180°', { roll: 180 }], ['menton levé 80°', { pitch: 80 }], ['tête penchée −80°', { pitch: -80 }]];
  const turnTo = (pose: Record<string, number>, wind?: WindSpec): At => (t) => ({ pose: Object.fromEntries(Object.entries(pose).map(([k, v]) => [k, v * ease(t / 1.2)])), ...(wind ? { wind } : {}) });
  board('gravite', poses.length, [undefined, { velocity: windFrom('left', 7) }].flatMap((wind) => poses.map(([name, pose]) => ({ label: `${name}${wind ? ' + vent latéral' : ''}`, svg: renderSweep(src, settled(turnTo(pose, wind), 3.5), { ...FRAME, span: 3.9, centre: 0.62 }) }))));
}

if (!skip('sources')) {
  const f = generateRandomFace(3, { hairEngine: 'classic', hair: { style: 'short', color: '#23232b' } } as never);
  const lm = faceLandmarks(f.params, f.width, f.height); const body = makeCollider(lm, 0.02 * lm.W);
  const chains = Array.from({ length: 13 }, (_, i) => { const az = -2.6 + (5.2 * i) / 12; const root = body.surface(lm.hair.templeY - 0.12 * lm.H, az); return { mass: 'm', cls: 'side', pts: simulateChain({ root, dir: { x: Math.sin(az), y: 0.2, z: Math.cos(az) }, length: 0.75 * lm.H, points: 18, gravity: 1, float: 0, wind: 0, gustPhase: 0, stiffness: 0.25, cling: 0.15, az, curl: 0, wave: 0, reach: 0.3 * lm.W }, body) }; });
  ensureBuiltinRepresentations();
  const reps = listRepresentations().map((id) => getRepresentation(id)!).filter((r) => r.faithful);
  const volume = reps.map((r) => volumeSource(structureOf(r)!)).sort((a, b) => b.chains.length - a.chains.length)[0]!;
  const sources: [string, HairSource][] = [['chaînes Verlet 3D', verletSource(chains, lm.H)], ['volume reconstruit', volume], ['fils guides du dessin 2D', src]];
  const lines = (s: HairSource, st: SimState, camera: Camera): string => {
    const at = (p: { x: number; y: number }): string => `${(TILE / 2 + p.x * (TILE / 2.9)).toFixed(1)} ${(TILE / 2 + (p.y - 0.72) * (TILE / 2.9)).toFixed(1)}`;
    const paths = projectChains(s, st, camera).map((c) => `<path d="M${c.map(at).join('L')}" fill="none" stroke="#7a2410" stroke-width="1.4" opacity="0.8"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}"><rect width="100%" height="100%" fill="#efece6"/><ellipse cx="${TILE / 2}" cy="${TILE / 2 - 0.25 * (TILE / 2.9)}" rx="${0.34 * (TILE / 2.9)}" ry="${0.47 * (TILE / 2.9)}" fill="#dbb9a3"/>${paths}</svg>`;
  };
  board('sources', 4, sources.flatMap(([name, s]) => ([['repos', undefined, {}], ['vent latéral', windFrom('left', 9), {}], ['vent frontal, profil', windFrom('front', 9), { azimuth: 80 }], ['retournée 180°', undefined, {}]] as const).map(([what, v, camera]) => {
    const pose = what.startsWith('retournée') ? 180 : 0;
    const st = frames(s, 3, (t) => ({ pose: { roll: pose * ease(t) }, ...(v ? { wind: { velocity: v } } : {}) })).at(-1)!;
    return { label: `${name} — ${what} (${chainsOf(s, st).points.length} fils)`, svg: lines(s, st, camera) };
  })));
}
