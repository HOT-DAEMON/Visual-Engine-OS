import type { Accessory } from '../ribbon';
import { inside, type P2 } from '../puff/kit';
import { at, slice } from '../hime/clump';
import { selfCrossings } from '../buns/verify';
import { LIGHT } from '../strand/geometry';
import { toUV, type Lock } from './outline';

/**
 * OMBRE PORTÉE ENTRE MÈCHES (passe 34). Manque cité depuis la passe 30 (« on a l'impression de ne voir que des lignes ») : chaque mèche était peinte seule, sans que celle de devant n'assombrisse celle de derrière. Seul l'ancien chemin
 * `LockSpec` (`occlusion-paint.ts`) avait une ombre de contact ; la couche de pièces (`Accessory`) de `sleek` / `wavy` n'en avait aucune. Ici : la mèche de devant F jette sur la mèche de derrière B sa propre silhouette, DÉCALÉE à l'opposé de la source
 * (`LIGHT` : haut-gauche, donc ombre vers le bas-droite, comme le modelé en travers de `strand/cel.ts`), peinte semi-transparente et DÉCOUPÉE par le contour de B (`Accessory.clip`).
 * Conséquences voulues, vérifiées au rendu (tests/hair-cast.test.ts) : l'ombre ne recolore QUE de la matière déjà peinte (aucun pixel de plus dans la silhouette : le défaut de la passe 31, une bande hors contour qui épaississait la masse, est impossible) ;
 * rien n'est dessiné entre deux mèches qui ne se recouvrent pas ; l'ombre est dessous F (émise AVANT les pièces de F), donc F garde son contour net.
 * STATUT : opacité `a`, gris `gray` DÉDUITS (contraste NON comparé au rendu). Le décalage `d` (0,020-0,036 H) est COMPATIBLE avec l'OBSERVÉ de la passe 35 : sur la 06, la zone sombre qui suit un bord de masse se résorbe en 0,031 H (7 305 contours, `scripts/hair-grammar/measure-depth-06.py`, docs/HAIR-PASS35-STRAYS.md) ; marche de luminance mesurée ×0,57-0,77 (L*). Plages larges, étiquetées.
 */
export interface CastSpec {
  readonly d: number;      // décalage de l'ombre (H) le long de −LIGHT
  readonly a: number;      // opacité de l'ombre (0-1)
  readonly gray: number;   // gris palette de l'ombre (sombre : 20-40)
  readonly max: number;    // au plus ce nombre de mèches de derrière reçoivent l'ombre d'UNE mèche (les plus recouvertes)
}
/** Mèche déjà peinte, dans le repère (u, v) du profil : de quoi tester un recouvrement et découper. */
export interface Painted { readonly ring: readonly P2[]; readonly probe: readonly P2[] }
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
const PROBES = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92];
const uvRing = (r: readonly P2[]): P2[] => r.map((p) => toUV(p[0], p[1])).map(([u, v]) => [r4(u), r4(v)] as P2);
/** Contour plein (u, v) d'une mèche et points de sonde le long de son axe. Vide si la mèche est trop fine pour avoir un contour. */
export function paintedOf(L: Lock): Painted | null {
  const ring = slice(L.clump, 0, 1, 1, 0, 0); if (ring.length < 3) return null;
  return { ring: uvRing(ring), probe: PROBES.map((u) => at(L.clump, u)).map((p) => toUV(p[0], p[1]) as P2) };
}
/** Ombres de F (déjà peinte dans `own`) sur les mèches de derrière `behind` (ordre de peinture : de l'arrière vers l'avant). Tableau vide si F n'en recouvre aucune. */
export function castOnto(C: CastSpec, kind: string, own: Painted, behind: readonly Painted[]): Accessory[] {
  const dx = -LIGHT[0] * C.d; const dy = -LIGHT[1] * C.d;   // ombre à l'opposé de la source
  const shifted: P2[] = own.ring.map((p) => [r4(p[0] + dx), r4(p[1] + dy)] as P2); const probe: P2[] = own.probe.map((p) => [p[0] + dx, p[1] + dy] as P2);
  if (selfCrossings(shifted) > 0) return [];
  const hits = behind.map((B, i) => ({ B, i, n: probe.filter((p) => inside(B.ring as P2[], p)).length })).filter((h) => h.n >= 2).sort((x, y) => y.n - x.n || y.i - x.i).slice(0, C.max);
  return hits.sort((x, y) => x.i - y.i).map((h) => ({ kind: `${kind}-cast`, ring: shifted, clip: h.B.ring, gray: C.gray, opacity: C.a }));
}
