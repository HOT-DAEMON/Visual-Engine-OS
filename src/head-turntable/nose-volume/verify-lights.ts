import type { HeadTurnSpec } from '../types';
import { check, type Check } from '../verify-types';
import { CREASE_HI } from './core';
import { CREASE_DEEP, creaseZones } from './creases';
import { noseVolume } from './mesh';
import { LIT_PATTERN } from './verify-lit';
import { litView } from './verify-views';

/**
 * COUCHE DE VÉRIFICATION DE L'ANATOMIE CONTRE LA LUMIÈRE (`docs/NOSE-VOLUME-LIGHTS.md`) : un pli (sillon alaire, raccord) est de l'anatomie, il se lit sous les deux éclairages ; l'ombre est de la lumière, elle bouge avec eux.
 * Les bornes sont des choix de style calibrés sur ce moteur (14 familles, graine 102, éclairages trois-quarts droite et gauche), pas des mesures sur des sujets réels.
 */

/** Les deux éclairages comparés : le motif par défaut (trois-quarts droite, haute) et son symétrique (trois-quarts gauche, haute). */
export const LIGHT_PAIR = [LIT_PATTERN, 'three-quarter-left'] as const;
const READ = 6;   // un pli se lit s'il est plus sombre de 6 niveaux que la peau voisine (même seuil que `vol.nose.creases-in-shadow`)

export interface LightFacts {
  /** Pixels de pli (occlusion ≥ `CREASE_HI`) de l'intérieur du nez, sous l'éclairage de droite. */ readonly creases: number;
  /** Part des plis lus (plus sombres de `READ` niveaux que la peau voisine hors pli, DANS LE MÊME rendu) sous l'éclairage de droite, puis de gauche. */ readonly readA: number; readonly readB: number;
  /** Même part, mais seulement sur les plis ÉCLAIRÉS (au-dessus du seuil peau / ombre) dans l'un des deux rendus : ce qu'un simple cœur d'ombre ne peut pas montrer. */ readonly readLit: number;
  /** Part des pixels du nez dont l'état ombre / lumière change d'un éclairage à l'autre : la lumière doit bouger, sinon l'ombre est de l'anatomie peinte. */ readonly moved: number;
}

const median = (v: number[]): number => (v.length ? v.sort((a, b) => a - b)[v.length >> 1]! : 0);

/** Vues comparées : de face et de profil, où le nez montre le plus de plis (les trois-quarts en ont trop peu pour être jugés). */
export const LIGHT_YAWS = [0, 90] as const;

/** Compare deux rendus éclairés du nez à chaque vue de `LIGHT_YAWS` (éclairages symétriques) et agrège les pixels : 2 rendus à 720 px par vue. */
export function lightFacts(s: HeadTurnSpec, yaws: readonly number[] = LIGHT_YAWS): LightFacts {
  let creases = 0, readA = 0, readB = 0, lit = 0, readLit = 0, moved = 0, n = 0;
  for (const yaw of yaws) {
    const A = litView(s, yaw, 0, LIGHT_PAIR[0]), B = litView(s, yaw, 0, LIGHT_PAIR[1]), skinA: number[] = [], skinB: number[] = [];
    for (let k = 0; k < A.N; k++) if (A.inner[k] && A.occ(k) < CREASE_HI) { skinA.push(A.Y(k)); skinB.push(B.Y(k)); }
    const mA = median(skinA), mB = median(skinB);
    for (let k = 0; k < A.N; k++) {
      if (!A.inner[k]) continue;
      n++; if ((A.Y(k) < A.cut) !== (B.Y(k) < B.cut)) moved++;
      if (A.occ(k) < CREASE_HI) continue;
      creases++; const a = A.Y(k) <= mA - READ, b = B.Y(k) <= mB - READ; if (a) readA++; if (b) readB++;
      const litA = A.Y(k) >= A.cut, litB = B.Y(k) >= B.cut;
      if (litA || litB) { lit++; if ((!litA || a) && (!litB || b)) readLit++; }
    }
  }
  return { creases, readA: creases ? readA / creases : 1, readB: creases ? readB / creases : 1, readLit: lit ? readLit / lit : 1, moved: n ? moved / n : 0 };
}

/** Plis trop rares pour être jugés (pixels de pli cumulés sur les vues de `LIGHT_YAWS`) : la règle ne porte pas sur eux. */
const MIN_CREASES = 40;

export function noseVolumeLights(s: HeadTurnSpec): Check[] {
  const f = lightFacts(s), judged = f.creases >= MIN_CREASES, { P, T, UV } = noseVolume(s).mesh, deep = creaseZones(P, T, UV!).filter((z) => z.peak >= CREASE_DEEP).length;
  return [
    check('geometry', 'vol.nose.sulci-deep', 'Le maillage garde ses sillons profonds (occlusion ≥ 0,6 : raccord de la columelle et deux sillons alaires) : zones de pli, après retrait des miettes', deep, 3, 8),
    check('anatomy', 'vol.nose.creases-lit', 'Un pli éclairé se lit encore : part des pixels de pli éclairés (dans l\'un des deux éclairages) plus sombres de 6 niveaux que la peau voisine', judged ? f.readLit : 1, 0.8, 1),
    check('anatomy', 'vol.nose.creases-any-light', 'Les plis se lisent sous les deux éclairages (trois-quarts droite et gauche) : part lue sous le pire des deux', judged ? Math.min(f.readA, f.readB) : 1, 0.9, 1),
    check('style', 'vol.nose.light-moves', 'La lumière reste de la lumière : part des pixels du nez dont l\'état ombre / lumière change d\'un éclairage à l\'autre (face et profil)', f.moved, 0.3, 0.95),
  ];
}
