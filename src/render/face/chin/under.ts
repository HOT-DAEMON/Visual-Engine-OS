import { clamp } from '../../../core/math';
import { mix } from '../../../core/color';
import { el, urlRef } from '../../../core/svg';
import type { ResolvedAppearance } from '../../../appearance';
import type { FaceLandmarks } from '../../../face';
import { faceIsCel } from '../../../face/head-style';
import type { ChinForms } from '../../../face/jaw/chin-forms';
import { gradientStop as stop } from '../../../materials';
import type { FaceParams } from '../../../schema';
import { closedD, ribbonD } from '../nose/sculpt/kit';
import { softKit } from '../soft';
import { chinSigma, chinTones } from './tones';

/**
 * CE QUI SE PASSE SOUS LE MENTON, peint après le cou et AVANT la tête (la tête recouvre tout ce qui est au-dessus de son contour) :
 * l'ombre portée du menton sur le cou (plus longue et plus dense quand il avance) puis, au-delà du seuil de tissu sous-mentonnier, le pli de
 * chair du double menton avec son sillon sous le menton, son propre bord et l'ombre qu'il porte à son tour.
 * L'ombre est découpée à la largeur du cou : elle ne tache jamais le fond.
 */
export function renderUnderChin(id: string, p: FaceParams, lm: FaceLandmarks, f: ChinForms, skin: string, ra: ResolvedAppearance): { defs: string[]; markup: string[] } {
  const u = lm.W / 300;
  const cel = faceIsCel(p);
  const soft = (p.renderMode === 'anime' ? 0.15 : 1) * (1 - 0.7 * p.stylization.simplify);
  const t = chinTones(skin, ra);
  const kit = softKit(`${id}-underchin`, lm.W, lm.H);
  const defs: string[] = [];
  const k = p.chin;
  const ink = p.renderMode === 'ink';
  const paint = (d: string, color: string, opacity: number, sigma: number): string => {
    if (ink) return '';
    const o = Math.round(clamp(opacity, 0, 1) * 1000) / 1000;
    if (o < 0.015 || d === '') return '';
    return cel ? el('path', { d, fill: color, 'fill-opacity': Math.round(o * 800) / 1000 }) : kit.fill(d, color, o, chinSigma(Math.max(0.3, sigma * u * soft), u));
  };

  const castOut = paint(closedD(f.cast), t.deep, (0.16 + 0.62 * k.projection) * (1 - 0.3 * k.lowerBlend) * (cel ? 0.65 : 1), 0.6 + 6 * k.lowerBlend);
  const markup: string[] = [];
  if (castOut !== '') {
    const clip = `${id}-underchin-neck`;
    const nh = lm.neck.half * 0.99;
    defs.push(el('clipPath', { id: clip }, [el('rect', { x: -nh, y: lm.chinY - 0.3 * lm.H, width: 2 * nh, height: 0.6 * lm.H })]));
    markup.push(el('g', { 'clip-path': urlRef(clip) }, [castOut]));
  }

  if (f.fold) {
    const { shape, edge, depth } = f.fold;
    const top = lm.chinY - 0.2 * f.h;
    const low = lm.chinY + depth;
    const d = closedD(shape);
    // En encre : la chair reste blanche (teinte de peau), seul son bord est tracé.
    const body: string[] = [el('path', { d, fill: ink ? skin : mix(skin, t.shade, 0.35) })];
    // Modelé du repli : sillon sombre collé au menton, bombé qui reprend la lumière, bord qui replonge.
    if (ink) {
      body.push(el('path', { d: ribbonD(edge, 2.6 * u), fill: t.ink }));
    } else if (!cel) {
      const gid = `${id}-underchin-fold`;
      const at = clamp((lm.chinY - top) / Math.max(1e-6, low - top), 0.1, 0.8);
      defs.push(el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: 0, y1: top, x2: 0, y2: low }, [stop(0, t.deep, 0.85), stop(at, t.deep, 0.72), stop(at + (1 - at) * 0.5, t.light, 0.35), stop(1, t.shade, 0.55)]));
      body.push(el('path', { d, fill: urlRef(gid) }));
    } else {
      body.push(paint(ribbonD(edge.map((q) => ({ x: q.x, y: q.y - depth * 0.7 })), depth * 0.9), t.deep, 0.8, 0));
    }
    // Ombre que le repli porte sur le cou, puis son contour (plein au centre, délié aux extrémités).
    markup.push(el('g', {}, [
      paint(ribbonD(edge.map((q) => ({ x: q.x, y: q.y + depth * 0.28 })), depth * 0.75), t.deep, 0.62, 2.4),
      ...body,
      paint(ribbonD(edge, (2.2 + 1.6 * p.jaw.submental) * u), t.ink, 0.45 + 0.4 * (1 - k.lowerBlend), 0.4),
    ].filter((s) => s !== '')));
  }
  if (markup.length === 0) return { defs: [], markup: [] };
  return { defs: [...kit.defs, ...defs], markup };
}
