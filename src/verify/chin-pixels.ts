import { compileSceneCached } from '../compile';
import { axisAt, halfWidthAt } from '../face/outline';
import type { RandomFace } from '../generation/random-face';
import { deepMerge } from '../generation/random-face-anatomy';
import { toLab, hexOf } from '../relief/oklab';
import { chinContext } from './chin';
import { check, type Check } from './types';

/**
 * VÉRIFICATION AU PIXEL DU MENTON : mesurée sur l'IMAGE réellement produite. Le moteur ne dépend d'aucun rastériseur : l'appelant fournit `raster`
 * (les tests et les artefacts passent resvg).
 *  - `chinVolumeChecks` : le menton se LIT comme un volume (houppe plus claire que son dessous et que son sillon) ;
 *  - `chinVisibility`   : chaque réglage, poussé d'un extrême à l'autre, CHANGE l'image d'une part mesurable de la zone du menton.
 */
export type Raster = (svg: string) => { readonly pixels: Uint8Array; readonly width: number; readonly height: number };

/** Écarts de clarté OKLab exigés sur l'image, et part minimale de la zone du menton qu'un réglage doit modifier. */
export const CHIN_PIXEL_LIMITS = { padOverUnder: 0.02, padOverSulcus: 0.02, visible: 0.006 } as const;

interface HostObject { readonly face: Record<string, unknown> }

/** Cadre de mesure : tête droite, centrée, à l'échelle 1 (un visage généré est posé en (0, 0), à charge de l'appelant de le cadrer). */
const canvas = (face: RandomFace): { width: number; height: number; x: number; y: number } => ({ width: Math.ceil(face.width * 1.3), height: Math.ceil(face.height * 1.4), x: Math.ceil(face.width * 0.65), y: Math.ceil(face.height * 0.62) });

function render(face: RandomFace, patch: Record<string, unknown>, raster: Raster): { img: ReturnType<Raster>; params: RandomFace['params'] } {
  const host = face.objects[0] as unknown as HostObject;
  const merged = deepMerge(host.face, patch) as RandomFace['params'];
  const c = canvas(face);
  const objects = [{ ...host, face: merged, transform: { x: c.x, y: c.y, scale: 1, rotationDeg: 0 } }, ...face.objects.slice(1)] as unknown as RandomFace['objects'];
  const r = compileSceneCached({ width: c.width, height: c.height, objects });
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return { img: raster(r.svg), params: merged };
}

const toPx = (face: RandomFace, x: number, y: number): [number, number] => {
  const c = canvas(face);
  return [c.x + x, c.y + y];
};

/** Clarté OKLab moyenne d'un carré de côté 2r + 1 centré sur un point de l'hôte. */
function patchL(face: RandomFace, img: ReturnType<Raster>, x: number, y: number, r = 2): number {
  const [cx, cy] = toPx(face, x, y).map(Math.round) as [number, number];
  const sum = [0, 0, 0];
  let n = 0;
  for (let j = cy - r; j <= cy + r; j++) {
    for (let i = cx - r; i <= cx + r; i++) {
      if (i < 0 || j < 0 || i >= img.width || j >= img.height) continue;
      const k = (j * img.width + i) * 4;
      for (let c = 0; c < 3; c++) sum[c] = (sum[c] as number) + (img.pixels[k + c] as number);
      n++;
    }
  }
  return toLab(hexOf(sum.map((v) => v / Math.max(1, n)))).L;
}

/** Le menton sculpté se lit comme un volume : dessus éclairé, sillon et dessous plus sombres. Liste vide en `veil`. */
export function chinVolumeChecks(face: RandomFace, raster: Raster): Check[] {
  if (face.params.chin.finish !== 'sculpted') return [];
  const { forms: f, lm } = chinContext(face);
  const { img } = render(face, { facialHair: { mustache: 'none', beard: 'none', sideburns: 'none' } }, raster);
  const y = f.padC.y - f.padRy * 0.2;
  // Deux échantillons de part et d'autre de l'axe : une fente, un sillon vertical ou une fossette ne faussent pas la mesure de la houppe.
  const pad = (patchL(face, img, f.padC.x - f.padRx * 0.4, y) + patchL(face, img, f.padC.x + f.padRx * 0.4, y)) / 2;
  const dx = f.padRx * 0.4;
  // Dessous : juste AU-DESSUS du contour réel à ±dx (un menton pointu remonte vite), hors du liseré de lumière du bord.
  let edge = lm.outline.bottomY;
  while (edge > f.padC.y && halfWidthAt(lm.outline, edge) < dx) edge -= 1;
  const ye = edge - 0.16 * f.h;
  const under = (patchL(face, img, axisAt(lm.outline, ye) - dx, ye, 1) + patchL(face, img, axisAt(lm.outline, ye) + dx, ye, 1)) / 2;
  const s = f.sulcus[Math.floor(f.sulcus.length / 2)] as { x: number; y: number };
  const sulcus = patchL(face, img, s.x + dx * 0.5, s.y + 0.02 * f.h, 1);
  return [
    check('style', 'chin-reads-over-underside', '>=', pad - under, CHIN_PIXEL_LIMITS.padOverUnder, 'le dessous du menton ne tourne pas : menton plat', 'warn'),
    check('style', 'chin-reads-over-sulcus', '>=', pad - sulcus, CHIN_PIXEL_LIMITS.padOverSulcus, 'le sillon mentolabial ne se détache pas de la houppe', 'warn'),
  ];
}

/** Les réglages du menton et leurs deux extrêmes. */
export const CHIN_AXES: readonly { readonly id: string; readonly lo: Record<string, unknown>; readonly hi: Record<string, unknown> }[] = [
  { id: 'chinWidth', lo: { chinWidth: 0.22 }, hi: { chinWidth: 0.5 } },
  { id: 'height', lo: { chin: { height: 0.08 } }, hi: { chin: { height: 0.22 } } },
  { id: 'projection', lo: { chin: { projection: 0 } }, hi: { chin: { projection: 1 } } },
  { id: 'form', lo: { chin: { form: -1 } }, hi: { chin: { form: 1 } } },
  { id: 'symphysisWidth', lo: { chin: { form: 0.4, symphysisWidth: 0 } }, hi: { chin: { form: 0.4, symphysisWidth: 1 } } },
  { id: 'symphysisDepth', lo: { chin: { symphysisDepth: 0 } }, hi: { chin: { symphysisDepth: 1 } } },
  { id: 'cleft', lo: { chin: { symphysis: 'round' } }, hi: { chin: { symphysis: 'cleft', cleft: 1 } } },
  { id: 'mentolabial', lo: { chin: { mentolabial: 0 } }, hi: { chin: { mentolabial: 1 } } },
  { id: 'pad', lo: { chin: { pad: 0 } }, hi: { chin: { pad: 1 } } },
  { id: 'dimple', lo: { chin: { dimple: 0 } }, hi: { chin: { dimple: 1 } } },
  { id: 'groove', lo: { chin: { groove: 0 } }, hi: { chin: { groove: 1 } } },
  { id: 'upperBlend', lo: { chin: { upperBlend: 0 } }, hi: { chin: { upperBlend: 1 } } },
  { id: 'lateralBlend', lo: { chin: { lateralBlend: 0 } }, hi: { chin: { lateralBlend: 1 } } },
  { id: 'lowerBlend', lo: { chin: { lowerBlend: 0 } }, hi: { chin: { lowerBlend: 1 } } },
  { id: 'submental', lo: { jaw: { submental: 0 } }, hi: { jaw: { submental: 1 } } },
  { id: 'chinShift', lo: { asymmetry: { chinShift: -0.04 } }, hi: { asymmetry: { chinShift: 0.04 } } },
  { id: 'mentalis', lo: { deform: { expression: { disdain: 0 } } }, hi: { deform: { expression: { disdain: 1 } } } },
];

/** Part (0–1) des pixels de la zone du menton qui changent (écart de canal > 6/255) entre les deux extrêmes d'un réglage. */
export function chinVisibility(face: RandomFace, axis: (typeof CHIN_AXES)[number], raster: Raster, finish: 'veil' | 'sculpted' = 'sculpted'): number {
  // Menton nu : un bouc ou une barbe couvrent légitimement les formes que l'on mesure. `finish: 'veil'` donne la mesure « avant » des artefacts.
  const sculpted = { chin: { finish }, facialHair: { mustache: 'none', beard: 'none', sideburns: 'none' } };
  const a = render(face, deepMerge(sculpted, axis.lo) as Record<string, unknown>, raster).img;
  const b = render(face, deepMerge(sculpted, axis.hi) as Record<string, unknown>, raster).img;
  const { lm } = chinContext(face);
  // Zone du menton : de la lèvre inférieure au haut du cou, un peu plus large que la mâchoire basse.
  const half = Math.max(lm.lips.half * 1.5, lm.outline.chinHalf * 2);
  const [x0, y0] = toPx(face, -half, lm.lips.bottomY);
  const [x1, y1] = toPx(face, half, lm.chinY + 0.1 * lm.H);
  let changed = 0;
  let total = 0;
  for (let j = Math.max(0, Math.round(y0)); j < Math.min(a.height, Math.round(y1)); j++) {
    for (let i = Math.max(0, Math.round(x0)); i < Math.min(a.width, Math.round(x1)); i++) {
      const k = (j * a.width + i) * 4;
      total++;
      if ([0, 1, 2].some((c) => Math.abs((a.pixels[k + c] as number) - (b.pixels[k + c] as number)) > 6)) changed++;
    }
  }
  return changed / Math.max(1, total);
}

export function chinVisibilityChecks(face: RandomFace, raster: Raster): Check[] {
  return CHIN_AXES.map((axis) => check('style', `chin-visible.${axis.id}`, '>=', chinVisibility(face, axis, raster), CHIN_PIXEL_LIMITS.visible, `le réglage « ${axis.id} » ne change pas l’image de façon perceptible`));
}
