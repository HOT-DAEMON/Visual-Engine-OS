import type { Accessory } from '../ribbon';
import type { P2 } from '../puff/kit';
import { selfCrossings } from '../buns/verify';
import { LIGHT } from '../strand/geometry';
import type { Painted } from './cast';
import type { SkinCast } from './rough';

/**
 * OMBRE D'UNE MÈCHE SUR LA PEAU (passe 39). La passe 34 donnait l'ombre ENTRE mèches (`cast.ts`, découpée par la mèche de derrière) ; sur la peau, rien : « pas d'ombre portée de la mèche sur le visage / cou » (HAIR-PASS38-REMAINING §1).
 * OBSERVÉ sur 06 (passe 35, 20 colonnes sous le bord de frange) : luminance de la peau ×0,66 au bord, ×0,89 à 0,009 H, ×0,98 à 0,018 H. Deux couches reproduisent ce profil : décalage s2/2 d'opacité a1, décalage s2 d'opacité a2 (cumul au bord = 1 − (1 − a1)(1 − a2) ≈ 0,31 ; entre 0,009 et 0,018 H : a2 ≈ 0,11 ; au-delà : rien).
 * Chaque pièce est la silhouette de la mèche DÉCALÉE à l'opposé de la source (`LIGHT`), découpée par l'ouverture du visage (`clip`) : l'ombre ne recolore QUE de la peau visible (aucun pixel de plus sur les cheveux), et part dessous les pièces de la mèche (émise avant elles) : son contour reste net.
 * STATUT : profil de décroissance OBSERVÉ (06, rendu 3D, une image) ; gris DÉDUIT (la teinte vient de la palette de l'hôte).
 */
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
export function skinCastOnto(K: SkinCast, kind: string, own: Painted, opening: readonly P2[]): Accessory[] {
  const out: Accessory[] = [];
  for (const [shift, a] of [[K.s2, K.a2], [K.s2 / 2, K.a1]] as const) {
    const ring: P2[] = own.ring.map((p) => [r4(p[0] - LIGHT[0] * shift), r4(p[1] - LIGHT[1] * shift)] as P2);
    if (selfCrossings(ring) > 0) continue;
    out.push({ kind: `${kind}-skin-cast`, ring, clip: opening, gray: K.gray, opacity: a });
  }
  return out;
}
