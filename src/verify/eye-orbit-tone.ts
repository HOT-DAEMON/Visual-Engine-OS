import { caruncleOf, caruncleRadiusX, pointInPolygon, type OpeningGeometry, type Vec } from '../geometry/eye';
import { lightenKeepHue } from '../core/color';
import { SKIN_LIGHT_CHROMA_CAP, softEdgeStepRatio, softFalloff } from '../render/eye/soft-falloff';
import type { EyeSpec } from '../schema';
import { CARUNCLE_MAX } from '../schema/eye-canthi-fold';
import { check, type Check } from './types';

/**
 * COUCHE « TON ET BORD DES ZONES CLAIRES DE LA PEAU » + CARONCULE (passe 33). Mêmes fonctions que le rendu (`soft-falloff.ts`, `lightenKeepHue`, `caruncleOf`).
 *   geometry : le dégradé des zones claires se ferme (opacité maximale au centre, nulle au bord) ; la caroncule a son centre DANS l'ouverture ;
 *   anatomy  : la caroncule reste humaine (largeur ≤ `CARUNCLE_WIDTH_MAX_W` × la largeur de l'ouverture ; mesure 10b : 0,095 w) ; l'éclat de peau garde la teinte (chroma entre `HUE_KEEP_MIN` et le plafond) ;
 *   style    : pas de palier au bord (`orbit-edge-soft`) : la « tache claire à bords nets » des passes 29–32.
 * Le ton dépend de la couleur de peau, que la vérification d'un œil ne connaît pas : il est vérifié sur un PANNEAU de trois peaux (claire, mate, foncée) avec la fonction même du rendu.
 */
export const CARUNCLE_WIDTH_MAX_W = 0.12;
export const EDGE_STEP_MAX = 0.3;
export const HUE_KEEP_MIN = 0.4;
export const SKIN_PANEL = ['#eec9ad', '#b07a52', '#6e4429'] as const;
const chroma = (hex: string): number => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };

export function checkOrbitTone(eye: EyeSpec, g: OpeningGeometry, poly: readonly Vec[]): Check[] {
  const out: Check[] = []; const p = eye.periocular;
  const light = !!p && ((p.cheekJoin?.lift ?? 0) > 0.004 || (p.orbit?.malar ?? 0) > 0.004 || (p.orbit?.brow ?? 0) > 0.004);
  if (light) {
    out.push(check('geometry', 'orbit-falloff-closed', '==', softFalloff(0) - softFalloff(1), 1, 'le dégradé des zones claires ne se ferme pas (opacité non nulle au bord)'));
    out.push(check('style', 'orbit-edge-soft', '<=', softEdgeStepRatio(), EDGE_STEP_MAX, 'palier au bord du dégradé : la zone claire se lit comme une tache à bords nets'));
    const ratios = SKIN_PANEL.map((s) => chroma(lightenKeepHue(s, 0.85, SKIN_LIGHT_CHROMA_CAP)) / chroma(s));
    out.push(check('anatomy', 'orbit-light-keeps-hue', '>=', Math.min(...ratios), HUE_KEEP_MIN, 'l’éclat de peau se désature (mélange vers le blanc) : tache blanchâtre'));
    out.push(check('anatomy', 'orbit-light-not-enriched', '<=', Math.max(...ratios), SKIN_LIGHT_CHROMA_CAP, 'l’éclat de peau est plus saturé que la peau (tache dorée)'));
  }
  const car = caruncleOf(g, eye.canthi.inner.caruncle);
  if (car) {
    out.push(check('geometry', 'caruncle-inside-opening', '==', Number(pointInPolygon({ x: car.cx, y: car.cy }, poly)), 1, 'le centre de la caroncule est hors de l’ouverture'));
    out.push(check('anatomy', 'caruncle-width-human', '<=', (2 * caruncleRadiusX(g.w, eye.canthi.inner.caruncle)) / Math.max(g.w, 1), CARUNCLE_WIDTH_MAX_W, 'caroncule plus large que la plage humaine (mesure : 0,095 de la largeur de l’ouverture)'));
    out.push(check('geometry', 'caruncle-within-schema', '<=', eye.canthi.inner.caruncle, CARUNCLE_MAX, 'taille de caroncule au-delà du maximum du schéma'));
  }
  return out;
}
