import { Resvg } from '@resvg/resvg-js';
import { resolveAppearance } from '../../../appearance';
import { Appearance } from '../../../schema';
import type { P2 } from '../../puff/kit';
import { lacquerPalette } from '../../repr/palette-lacquer';
import { tintedPalette, type Tints } from '../../repr/palette-tint';
import { paletteOf } from '../../ribbon-scene';
import type { FinishInput } from '../finish';
import { sampleSweepHair } from '../spec';
import { sweepShape } from '../shape';
import { MANNEQUIN_LINE, mannequin } from './mannequin';
import { turnSweep, type Disp, type Paint } from './turn';
import type { HeadPose } from './space';

/** Scène SVG : envers de la chevelure, mannequin, chevelure. Toujours du dessin vectoriel 2D, avec la palette laquée du moteur. */
export interface TurnOpts { readonly size?: number; readonly color?: string; readonly span?: number; readonly centre?: number; readonly paper?: string; readonly lag?: HeadPose; readonly head?: boolean; readonly tints?: Tints; readonly finish?: FinishInput; /** écart dynamique (`runtime`) */ readonly disp?: Disp; /** déplacement de la tête à l'écran, H */ readonly shift?: readonly [number, number] }

const f = (v: number): string => (Math.round(v * 10) / 10).toString();

export function turnSvg(seed: number, pose: HeadPose = {}, o: TurnOpts = {}): string {
  const size = o.size ?? 600, span = o.span ?? 2.5, k = size / span, cy = o.centre ?? 0.8;
  const X = (s: number): number => size / 2 + s * k, Y = (t: number): number => size / 2 + (t - cy) * k;
  const d = (polys: readonly P2[][], open = false): string => polys.map((p) => (p.length ? `M${p.map(([s, t]) => `${f(X(s))} ${f(Y(t))}`).join('L')}${open ? '' : 'Z'}` : '')).join('');
  const pal = lacquerPalette(resolveAppearance(o.color ?? '#ee3b01', Appearance.parse({}), { model: 'hair' }));
  const tinted = o.tints ? tintedPalette(pal, o.tints) : pal;
  const S = sampleSweepHair(seed); const T = turnSweep(S, sweepShape(S, o.finish), pose, o.lag ?? pose, o.disp);
  const defs: string[] = []; let id = 0;
  const paint = (q: Paint): string => {
    const path = d(q.polys); if (!path) return '';
    const own = paletteOf(q, tinted);
    let fill: string;
    if (q.grad) {
      const g = `g${id++}`; const stops = q.grad.stops.map(([at, gray, a]) => `<stop offset="${f(at * 100)}%" stop-color="${own.gray(gray)}"${a !== undefined && a < 1 ? ` stop-opacity="${Math.round(a * 1000) / 1000}"` : ''}/>`).join('');
      defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${f(X(q.grad.a[0]))}" y1="${f(Y(q.grad.a[1]))}" x2="${f(X(q.grad.b[0]))}" y2="${f(Y(q.grad.b[1]))}">${stops}</linearGradient>`); fill = `url(#${g})`;
    } else fill = q.ink ? pal.ink : own.gray(q.gray ?? 128);
    let clip = '';
    if (q.clip) { const c = `c${id++}`; const cp = d(q.clip); if (!cp) return ''; defs.push(`<clipPath id="${c}"><path d="${cp}"/></clipPath>`); clip = ` clip-path="url(#${c})"`; }
    const stroke = q.stroke ? ` stroke="${pal.ink}" stroke-width="${f(2 * q.stroke * k)}" stroke-linejoin="round" paint-order="stroke"` : '';
    return `<path d="${path}" fill="${fill}"${q.opacity !== undefined && q.opacity < 1 ? ` fill-opacity="${Math.round(q.opacity * 1000) / 1000}"` : ''}${clip}${stroke}/>`;
  };
  const head = o.head === false ? '' : mannequin(pose).map((m) => `<path d="${d([m.ring], m.open)}" fill="${m.fill}"${m.line ? ` stroke="${MANNEQUIN_LINE}" stroke-width="${f(m.line * k)}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`).join('');
  const back = T.back.map(paint).join(''), front = T.front.map(paint).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs>${defs.join('')}</defs><rect width="100%" height="100%" fill="${o.paper ?? '#efece6'}"/><g transform="translate(${f((o.shift?.[0] ?? 0) * k)} ${f((o.shift?.[1] ?? 0) * k)})">${back}${head}${front}</g></svg>`;
}

export const turnPng = (seed: number, pose: HeadPose = {}, o: TurnOpts = {}): Uint8Array => new Resvg(turnSvg(seed, pose, o)).render().asPng();
export const turnPixels = (seed: number, pose: HeadPose = {}, o: TurnOpts = {}): { data: Uint8Array; width: number; height: number } => { const r = new Resvg(turnSvg(seed, pose, o)).render(); return { data: r.pixels as unknown as Uint8Array, width: r.width, height: r.height }; };
