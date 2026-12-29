import { FLOAT_LONG, NOSE_OCCLUDE, noseFloatY, occlusionInk } from '../paint';
import { buildParts } from '../parts';
import { rasterize, type GBuf } from '../raster';
import { defaultFrame } from '../render';
import { withRig } from '../roll';
import type { HeadTurnSpec, View } from '../types';
import { check, type Check } from '../verify-types';
import { noseCel } from './cel';
import { CREASE_BURIED, creaseRuns } from './crease-stroke';
import { maxTurnDeg, type Pt } from './curves';
import { lightOf, LIT_PATTERN } from './verify-lit';

/**
 * VÉRIFICATION DU DESSIN (`docs/NOSE-P2-RELATIONS.md`) : trois défauts vus à l'œil, devenus des mesures.
 *  · STYLE : le bord de l'ombre est une COURBE (pas une ligne brisée) ;
 *  · STYLE : aucun court trait d'encre ne flotte au-dessus de la pointe ;
 *  · ANATOMIE : le pli de l'aile se dessine d'une seule venue, assez long pour se lire, de trois-quarts comme presque de profil.
 * Les bornes sont des choix de dessin calibrés sur les familles du projet, pas des normes.
 */
const HEIGHT = 900, LINE_U = 0.022;
const frameOf = (s: HeadTurnSpec, v: View): { view: View; g: GBuf; ppu: number } => {
  const view = withRig(v, s), f = defaultFrame(HEIGHT);
  return { view, g: rasterize(buildParts(s), view, f), ppu: f.ppu };
};

/** Virage maximal toléré (degrés) entre deux cordes du bord d'ombre, hors des angles voulus. */
export const TURN_MAX = 25;
/** `raw` : mesure les points de passage reliés en ligne brisée (témoin négatif). */
export function celSmoothCheck(s: HeadTurnSpec, raw = false): Check {
  let value = 0;
  for (const yaw of [0, 35, -35]) {
    const o = noseCel(s, { yaw, pitch: 0, roll: 0 }, lightOf(LIT_PATTERN))?.outline;
    if (!o) continue;
    const corner = (p: Pt): boolean => o.corners.some((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) < 1e-9);
    value = Math.max(value, maxTurnDeg(raw ? o.control : o.curve, corner));
  }
  return check('style', 'vol.nose.cel-smooth', 'Ombre dessinée : le bord est une courbe (virage maximal entre deux cordes, degrés)', value, 0, TURN_MAX);
}

/** Vues où un arc flottant apparaissait : contre-plongée, trois-quarts. */
export const FLOAT_VIEWS = [[0, 30], [0, 35], [30, 0], [-30, 0]] as const;
/** Nombre de traits d'occultation courts ET entièrement au-dessus de la pointe. `filtered` faux = témoin négatif. */
export function floatingInk(s: HeadTurnSpec, filtered = true): number {
  const top = noseFloatY(s);
  let count = 0;
  for (const [yaw, pitch] of FLOAT_VIEWS) {
    const { g, ppu } = frameOf(s, { yaw, pitch, roll: 0 }), width = Math.max(1, Math.round((LINE_U * ppu) / 2));
    const ink = occlusionInk(g, NOSE_OCCLUDE, width, filtered ? top : Infinity), seen = new Uint8Array(ink.length), w = g.w;
    for (let start = 0; start < ink.length; start++) {
      if (!ink[start] || seen[start]) continue;
      const part = [start]; seen[start] = 1;
      for (let i = 0; i < part.length; i++) { const k = part[i]!; for (const j of [k - w - 1, k - w, k - w + 1, k - 1, k + 1, k + w - 1, k + w, k + w + 1]) if (ink[j] && !seen[j]) { seen[j] = 1; part.push(j); } }
      if (part.length < width * FLOAT_LONG && part.every((k) => g.P[3 * k + 1]! < top)) count++;
    }
  }
  return count;
}
export const inkFloatCheck = (s: HeadTurnSpec): Check => check('style', 'vol.nose.ink-float', 'Encre : aucun court trait ne flotte au-dessus de la pointe (nombre, quatre vues)', floatingInk(s), 0, 0);

/** Lacets où le pli de l'aile visible doit se lire. */
export const CREASE_YAWS = [35, -35, 65, -65] as const;
/** Part minimale de la courbe du pli tracée d'un seul tenant sur l'aile la mieux vue (pire des lacets). */
export const CREASE_MIN = 0.35;
export function creaseReadCheck(s: HeadTurnSpec, buried = CREASE_BURIED): Check {
  let value = 1;
  for (const yaw of CREASE_YAWS) {
    const { view, g, ppu } = frameOf(s, { yaw, pitch: 0, roll: 0 });
    value = Math.min(value, Math.max(0, ...creaseRuns(s, view, g, ppu, buried).map((r) => r.run.length / Math.max(1, r.total))));
  }
  return check('anatomy', 'vol.nose.crease-read', 'Pli de l’aile : part de la virgule tracée d’un seul tenant (pire des lacets ±35° et ±65°)', value, CREASE_MIN, 1);
}

export const noseDrawChecks = (s: HeadTurnSpec): Check[] => [celSmoothCheck(s), inkFloatCheck(s), creaseReadCheck(s)];
