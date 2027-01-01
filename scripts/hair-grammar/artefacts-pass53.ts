/**
 * Planches de la passe 53 (têtes ENTIÈRES) : les trois axes sur 360° au pas de 10°, combinaisons, plongée / contre-plongée, coup de roulis horaire avec inertie (image et animation), teintes et reflets réglables.
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass53.ts [dossier] [planche…]   (planches : lacet tangage roulis combinaisons camera horloge teintes)
 * L'animation `horloge.gif` demande `ffmpeg` (sans lui, seule la planche est écrite).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { swing } from '../../src/hair-grammar/sweep/turn/motion';
import { turnPng, type TurnOpts } from '../../src/hair-grammar/sweep/turn/scene';
import type { HeadPose } from '../../src/hair-grammar/sweep/turn/space';

const dir = process.argv[2] ?? 'artefacts/hair-pass53'; mkdirSync(dir, { recursive: true });
const wanted = process.argv.slice(3);
const TILE = 320;
/** Cadre commun : la tête entière et la chevelure qui pend, quelle que soit la pose. */
const FRAME: TurnOpts = { size: TILE, span: 3.9, centre: 0.62 };
/** Sous roulis, la retombée descend plus bas : cadre agrandi vers le bas pour ne rien couper. */
const ROLLED: TurnOpts = { span: 4.5, centre: 0.9 };
interface Shot { readonly label: string; readonly pose: HeadPose; readonly opts?: TurnOpts }

function board(name: string, cols: number, shots: readonly Shot[]): void {
  if (wanted.length && !wanted.includes(name)) return;
  const rows = Math.ceil(shots.length / cols);
  const cells = shots.map((s, i) => {
    const x = (i % cols) * TILE, y = Math.floor(i / cols) * TILE;
    const png = Buffer.from(turnPng(2, s.pose, { ...FRAME, ...s.opts })).toString('base64');
    return `<image x="${x}" y="${y}" width="${TILE}" height="${TILE}" href="data:image/png;base64,${png}"/><text x="${x + 8}" y="${y + 18}" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#222">${s.label}</text>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * TILE}" height="${rows * TILE}"><rect width="100%" height="100%" fill="#efece6"/>${cells}</svg>`;
  writeFileSync(`${dir}/planche-${name}.png`, new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
  console.log('planche', name);
}

const turn = Array.from({ length: 36 }, (_, i) => -180 + 10 * i);
board('lacet', 6, turn.map((a) => ({ label: `lacet ${a}°`, pose: { yaw: a } })));
board('tangage', 6, turn.map((a) => ({ label: `tangage ${a}°`, pose: { pitch: a } })));
board('roulis', 6, turn.map((a) => ({ label: `roulis ${a}°`, pose: { roll: a }, opts: ROLLED })));

const yaws = [-135, -90, -45, 0, 45, 90, 135, 180];
board('combinaisons', 8, [
  ...[-60, -30, 30, 60].flatMap((pitch) => yaws.map((yaw) => ({ label: `lacet ${yaw}° tangage ${pitch}°`, pose: { yaw, pitch } }))),
  ...[-90, -45, 45, 90].flatMap((roll) => yaws.map((yaw) => ({ label: `lacet ${yaw}° roulis ${roll}°`, pose: { yaw, roll }, opts: ROLLED }))),
  // huit pas consécutifs de 10° sur les trois axes à la fois : la continuité se lit à l'œil
  ...Array.from({ length: 8 }, (_, i) => ({ label: `3 axes ${10 * (i + 1)}°`, pose: { yaw: 10 * (i + 1), pitch: 10 * (i + 1), roll: 10 * (i + 1) } })),
]);

board('camera', 6, [-80, -55, -30, 30, 55, 80].flatMap((elevation) => [0, 45, 90, 135, 180, 270].map((azimuth) => ({ label: `${elevation > 0 ? 'plongée' : 'contre-plongée'} ${Math.abs(elevation)}°, orbite ${azimuth}°`, pose: { elevation, azimuth, persp: 5 } }))));

// HORLOGE : la tête bascule de 120° dans le sens des aiguilles d'une montre puis s'arrête net ; la chevelure suit avec retard, dépasse, revient
const path = (t: number): HeadPose => { const k = Math.min(1, t / 0.6); return { roll: 120 * k * k * (3 - 2 * k) }; };
const frames = swing(path, 36, 24);
board('horloge', 6, frames.filter((_, i) => i % 2 === 0).map((f, i) => ({ label: `${((i * 2) / 24).toFixed(2)} s, tête ${Math.round(f.pose.roll ?? 0)}°, cheveux ${Math.round(f.lag.roll ?? 0)}°`, pose: f.pose, opts: { ...ROLLED, lag: f.lag } })));
if (!wanted.length || wanted.includes('horloge')) {
  const tmp = `${dir}/.images`; mkdirSync(tmp, { recursive: true });
  frames.forEach((f, i) => writeFileSync(`${tmp}/${String(i).padStart(3, '0')}.png`, turnPng(2, f.pose, { ...FRAME, ...ROLLED, size: 400, lag: f.lag })));
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '24', '-i', `${tmp}/%03d.png`, '-vf', 'split[a][b];[a]palettegen[p];[b][p]paletteuse', `${dir}/horloge.gif`]); } catch { console.warn('ffmpeg indisponible : pas d’animation'); }
  rmSync(tmp, { recursive: true, force: true });
}

const DYE = { far: { hue: 22, light: 0.05 }, near: { hue: -28, chroma: 0.85, light: -0.04 } };
const looks: [string, TurnOpts][] = [
  ['sans teinte', {}], ['deux nappes', { tints: DYE }], ['reflets seuls bleutés', { tints: { '*/sheen': { hue: -160 } } }], ['ombres et dos violets', { tints: { '*/shade': { hue: -70 }, back: { hue: -55 } } }],
  ['reflet étroit et dur', { finish: { sheet: { width: 0.6, hardness: 1, spread: 0 } } }], ['reflet large et doux', { finish: { sheet: { width: 1.9, hardness: 0.1, spread: 1 }, lock: { intensity: 1.4 } } }],
];
board('teintes', 6, [0, 90, 180].flatMap((yaw) => looks.map(([label, opts]) => ({ label: `${label}, lacet ${yaw}°`, pose: { yaw }, opts: { ...opts, span: 2.6, centre: 0.85 } }))));
