import { v3 } from '../math';
import type { HeadTurnSpec } from '../types';
import { check, type Check } from '../verify-types';
import { noseCel } from './cel';
import type { NoseVolumeData } from './data';
import { DIP_MAX, DRAWN_FROM, dorsumRead, type DorsumRead } from './dorsum-read';
import { ridgeGlint } from './matter';
import { noseVolume } from './mesh';
import { lightOf, LIT_PATTERN } from './verify-lit';

/**
 * VÉRIFICATION DE LA RICHESSE MORPHOLOGIQUE (`docs/NOSE-P3-VERIFY.md`) : ce que les réglages de dos et de côtés doivent produire à l'image, en géométrie
 * (contour d'ombre sain), style (le relief du dos est dessiné, d'un seul reflet) et anatomie (asymétrie plausible). Seuils : choix de dessin.
 */
const cross = (a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Nombre de croisements francs entre arêtes non voisines d'un contour fermé : 0 = forme simple (un bord croisé laisse une mèche ou une miette détachée). */
export function selfCrossings(ring: readonly (readonly [number, number])[]): number {
  const n = ring.length;
  let count = 0;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = ring[i]!, b = ring[(i + 1) % n]!, c = ring[j]!, d = ring[(j + 1) % n]!;
    if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) count++;
  }
  return count;
}

/** Marge (U) de la naissance de l'ombre : au-dessus du sommet d'une BOSSE, au-dessous du fond d'un CREUX. Négative : le relief n'est pas dessiné. */
export const birthMargin = (top: number, read: Pick<DorsumRead, 'y' | 'height'>): number => (read.height > 0 ? read.y - top : top - read.y);
/** Nombre de taches (voisinage à 4) d'un masque : un reflet de crête est UNE forme. */
export function blobs(on: ArrayLike<number>, w: number): number {
  const seen = new Uint8Array(on.length);
  let count = 0;
  for (let k = 0; k < on.length; k++) {
    if (!on[k] || seen[k]) continue;
    count++;
    const stack = [k];
    seen[k] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      for (const j of [i - w, i + w, i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1]) if (j >= 0 && j < on.length && on[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
    }
  }
  return count;
}

/** Rapport du plus petit au plus grand des deux côtés (1 = égaux). */
export const sideRatio = (a: number, b: number): number => Math.min(a, b) / Math.max(1e-9, Math.max(a, b));
export const ALA_RATIO_MIN = 0.7, NOSTRIL_RATIO_MIN = 0.45;
export const sideChecks = (D: Pick<NoseVolumeData, 'alae' | 'nostrils'>): Check[] => [
  check('anatomy', 'vol.nose.sides-alae', 'Ailes des deux côtés : écartement du plus étroit rapporté au plus large', sideRatio(D.alae[0].crest, D.alae[1].crest), ALA_RATIO_MIN, 1),
  check('anatomy', 'vol.nose.sides-nostrils', 'Narines des deux côtés : longueur de la plus petite rapportée à la plus grande', sideRatio(D.nostrils[0].long, D.nostrils[1].long), NOSTRIL_RATIO_MIN, 1),
];

export function noseMorphGeometry(s: HeadTurnSpec): Check[] {
  if (s.nose.regions!.volume!.v.material.shading === 'computed') return [];
  const cel = noseCel(s, { yaw: 0, pitch: 0, roll: 0 }, lightOf(LIT_PATTERN));
  return cel ? [check('geometry', 'vol.nose.coin-simple', 'Ombre dessinée : croisements de son contour (nombre)', selfCrossings(cel.outline.control), 0, 0)] : [];
}

/** Grille de relevé du reflet : demi-largeur (U) autour de l'arête et pas. */
const SPAN = 0.03, STEP = 0.001;
export function noseMorphStyle(s: HeadTurnSpec): Check[] {
  const D = dorsumRead(s), A = noseVolume(s).field.anchors, out: Check[] = [];
  const cel = noseCel(s, { yaw: 0, pitch: 0, roll: 0 }, lightOf(LIT_PATTERN));
  // un creux plus bas que la naissance la plus basse permise n'est pas concerné
  const low = D.height < 0 && (D.y - s.nose.rootY) / (A.tip.y - s.nose.rootY) > DIP_MAX;
  if (cel && D.weight >= DRAWN_FROM && !low) out.push(check('style', 'vol.nose.dorsum-drawn', 'Relief du dos dessiné : marge de la naissance de l’ombre au-delà de son sommet (U)', birthMargin(cel.outline.control[0]![1], D), 0, 1));
  const y0 = s.nose.rootY, w = Math.round((2 * SPAN) / STEP) + 1, h = Math.round((A.tip.y - y0) / STEP) + 1, on = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const y = y0 + j * STEP, p = v3(A.ridgeX(y) - SPAN + i * STEP, y, A.ridgeZ(y));
    if (ridgeGlint(s, p, v3(0, 0, 1), 1, s.nose.regions!.volume!.v.gloss) > 0.2) on[j * w + i] = 1;
  }
  const count = blobs(on, w), bump = D.height > 0 ? D.weight : 0;
  // attendu : un seul reflet sur une bosse marquée ou une arête grecque nette, aucun sur une arête droite
  const wanted = bump >= DRAWN_FROM || (bump === 0 && D.straight >= DRAWN_FROM), none = bump === 0 && D.straight === 0;
  if (s.nose.regions!.volume!.v.gloss > 0 && (wanted || none)) out.push(check('style', 'vol.nose.glint-one', 'Reflet de crête : nombre de taches', count, wanted ? 1 : 0, wanted ? 1 : 0));
  return out;
}
