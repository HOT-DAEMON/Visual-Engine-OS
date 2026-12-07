import { deduced, observed, unknown, type Prop } from '../structure/state';
import type { Anchor } from './frame';
import { area, CELL_AREA, components, GH, GRID, GW, sOf, tOf, type Mask } from './mask';

/**
 * MESURES DE MASSE ET DE DISPOSITION sur le masque d'encre (`mask.ts`). Même code pour une référence et pour une coiffure générée.
 * Certitude : un repère LU sur une grille (sommet, menton lus à ± 5 px ; axe déduit de la pose) rend les axes qui en dépendent `deduced` (hypothèses dites) ; un repère exact (tête du moteur) les rend `observed`.
 * Une image COUPÉE (haut ou bas hors cadre) ne dit rien de ce qui dépasse : `mass.above` / `mass.below` restent `unknown` avec la raison, jamais extrapolés en silence.
 */
export interface MassOpts { readonly exact: boolean; readonly cropTop?: boolean; readonly cropBottom?: boolean; readonly hasFace: boolean; /** lacet de la source (°) : au-delà de `YAW_MAX`, l'étendue LATÉRALE est raccourcie par la pose et n'est pas mesurable dans le repère de tête */ readonly yawDeg?: number }
/** Lacet au-delà duquel les axes latéraux ne sont plus lus : cos(10°) = 0,985, sous 2 % de raccourcissement (la tolérance la plus fine, 0,05 H, la dépasse). */
export const YAW_MAX = 10;

/** Fermeture 3×3 (dilatation puis érosion) : comble les interstices d'un dessin au trait (1 cellule = 0,02 H) sans fusionner des mèches distantes. */
export function closeMask(m: Mask): Uint8Array {
  const dil = new Uint8Array(GW * GH); const out = new Uint8Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let v = 0; for (let dj = -1; dj <= 1 && !v; dj++) for (let di = -1; di <= 1; di++) { const x = i + di; const y = j + dj; if (x >= 0 && y >= 0 && x < GW && y < GH && m.ink[y * GW + x]) { v = 1; break; } } dil[j * GW + i] = v; }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let v = 1; for (let dj = -1; dj <= 1 && v; dj++) for (let di = -1; di <= 1; di++) { const x = i + di; const y = j + dj; if (x < 0 || y < 0 || x >= GW || y >= GH || !dil[y * GW + x]) { v = 0; break; } } out[j * GW + i] = v; }
  return out;
}

const PEAK_PROM = 0.06; // H : un sommet doit dépasser le creux voisin d'au moins ce seuil (sinon : frisure du contour)
const MIN_LOBE = 0.015;   // H² : sous cette aire, une excroissance est une mèche volante, pas un chignon
const MIN_HOLE = 0.006;   // H² : sous cette aire, un trou est un interstice de trait
const CROWN_T = 0.02;     // H : au-dessus du sommet du crâne (t = 0)
const A_READ = ['sommet et menton lus sur grille (± 5 px), axe du visage déduit de la pose', 'tête verticale (roulis = 0)'];

export function massAxes(m: Mask, _a: Anchor, o: MassOpts): Record<string, Prop<number>> {
  const ink = closeMask(m); const at = (i: number, j: number): number => (i < 0 || j < 0 || i >= GW || j >= GH ? 0 : (ink[j * GW + i] as number));
  const pf = (v: number, _why: string, basis: string): Prop<number> => (o.exact ? observed(v, basis) : deduced(v, 0.85, basis, A_READ));
  const none = (why: string): Prop<number> => unknown(why);
  const need = (cond: boolean, why: string, mk: () => Prop<number>): Prop<number> => (cond ? mk() : none(why));
  const NO_FACE = 'aucun visage ancré (sommet / menton / axe inconnus) : le repère de tête manque';
  const turned = o.yawDeg !== undefined && Math.abs(o.yawDeg) >= YAW_MAX;
  const LAT = `tête tournée de ${Math.round(Math.abs(o.yawDeg ?? 0))}° : l'étendue latérale est raccourcie par la pose, non corrigée (le volume est inconnu)`;
  let n = 0; let i0 = GW; let i1 = -1; let j0 = GH; let j1 = -1; let right = 0; let left = 0;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (ink[j * GW + i]) { n++; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); if (i >= GW / 2) right++; else left++; }
  if (n === 0) { const e = unknown('masque vide : aucune encre de cheveux'); return Object.fromEntries(['mass.cover', 'mass.spanW', 'mass.above', 'mass.below', 'mass.balance', 'mass.symmetry', 'mass.peaks', 'mass.peakGap', 'mass.lobes', 'mass.lobeSize', 'mass.lobeT', 'mass.fringe', 'mass.holes', 'mass.outline', 'lay.hairline'].map((k) => [k, e])); }
  const A = n * CELL_AREA; void area;
  const tmin = tOf(j0) - GRID.cell / 2; const tmax = tOf(j1) + GRID.cell / 2;
  // symétrie : IoU(masque, miroir) — la grille est symétrique en s
  let inter = 0; let uni = 0; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = at(i, j); const y = at(GW - 1 - i, j); if (x && y) inter++; if (x || y) uni++; }
  // lobes = masses D'ENCRE AU-DESSUS DU SOMMET du crâne (t < CROWN_T) : chignons, touffes, banane, volume d'un afro. Le volume latéral (flancs, retombée) n'en fait pas partie : il touche l'ellipse du crâne
  // sur toute sa hauteur et noyait la mesure (twin buns : 1,02 H² contre 0,07 H² pour le double chignon du moteur, avec la définition « hors du crâne gonflé »).
  const lob = components((i, j) => at(i, j) === 1 && tOf(j) < CROWN_T);
  const big = lob.sizes.map((sz, id) => ({ id, a: sz * CELL_AREA })).filter((x) => x.id > 0 && x.a >= MIN_LOBE).sort((p, q) => q.a - p.a);
  // sommets du contour supérieur : t minimal d'encre par colonne, lissé sur 5 colonnes (les colonnes sans encre restent NaN)
  const top: number[] = new Array(GW).fill(NaN);
  for (let i = 0; i < GW; i++) for (let j = 0; j < GH; j++) if (at(i, j)) { top[i] = tOf(j); break; }
  const sm = top.map((_, i) => { let c = 0; let v = 0; for (let d = -2; d <= 2; d++) { const x = top[i + d]; if (x !== undefined && !Number.isNaN(x)) { c++; v += x; } } return c >= 3 ? v / c : NaN; });
  // t croît vers le bas : un sommet est un MINIMUM de t. Proéminence = creux le moins profond entre le sommet et le premier sommet plus haut (ou le bord) ; une colonne sans encre vaut le fond de grille.
  const peaks: number[] = []; const dep = (x: number): number => (Number.isNaN(x) ? GRID.t1 : x);
  for (let i = 2; i < GW - 2; i++) {
    const v = sm[i] as number; if (Number.isNaN(v)) continue;
    if (i > 0 && sm[i - 1] === v) continue; // plateau : un seul représentant (le plus à gauche)
    const valley = (dir: 1 | -1): number => { let deep = v; for (let k = i + dir; k >= 0 && k < GW; k += dir) { const x = dep(sm[k] as number); if (x < v - 1e-9) return deep; deep = Math.max(deep, x); } return deep; };
    if (Math.min(valley(1), valley(-1)) - v >= PEAK_PROM) peaks.push(i);
  }
  // frange : bande du front
  let fb = 0; let fi = 0; for (let j = 0; j < GH; j++) { const t = tOf(j); if (t < 0.12 || t > 0.42) continue; for (let i = 0; i < GW; i++) { if (Math.abs(sOf(i)) > 0.3) continue; fb++; fi += at(i, j); } }
  // trous : espace négatif enclos
  const bg = components((i, j) => at(i, j) === 0); const touches = new Set<number>();
  for (let i = 0; i < GW; i++) { touches.add(bg.labels[i] as number); touches.add(bg.labels[(GH - 1) * GW + i] as number); }
  for (let j = 0; j < GH; j++) { touches.add(bg.labels[j * GW] as number); touches.add(bg.labels[j * GW + GW - 1] as number); }
  let holes = 0; bg.sizes.forEach((sz, id) => { if (id > 0 && !touches.has(id) && sz * CELL_AREA >= MIN_HOLE) holes += sz * CELL_AREA; });
  // contour : arêtes entre encre et non-encre
  let per = 0; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (at(i, j)) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (!at(i + di, j + dj)) per += GRID.cell;
  // ligne de naissance : bas de la frange sur l'axe
  const band = (j: number): number => { let c = 0; let k = 0; for (let i = 0; i < GW; i++) if (Math.abs(sOf(i)) < 0.06) { k++; c += at(i, j); } return k ? c / k : 0; };
  const hairline = ((): Prop<number> => {
    if (!o.hasFace) return none(NO_FACE);
    let j = -1; for (let jj = 0; jj < GH; jj++) { const t = tOf(jj); if (t < 0) continue; if (t > 0.2) break; if (band(jj) >= 0.4) { j = jj; break; } }
    if (j < 0) return none('aucune encre sur l\'axe au sommet du crâne : la naissance des cheveux n\'est pas lisible');
    let gap = 0; let last = j; for (let jj = j; jj < GH; jj++) { if (band(jj) >= 0.4) { last = jj; gap = 0; } else if (++gap > 2) break; }
    return pf(tOf(last) + GRID.cell / 2, '', 'bas de la zone d\'encre continue sur l\'axe (|s| < 0,06 H), à partir du sommet');
  })();
  return {
    'mass.cover': observed(A, 'aire d\'encre (H²), masque fermé 3×3'),
    'mass.spanW': turned ? none(LAT) : observed((i1 - i0 + 1) * GRID.cell, 'étendue horizontale de l\'encre'),
    'mass.above': need(o.hasFace && !o.cropTop, o.cropTop ? 'l\'image coupe le haut de la chevelure : la hauteur réelle est inconnue' : NO_FACE, () => pf(Math.max(0, -tmin), '', 'hauteur de l\'encre au-dessus du sommet du crâne (t = 0)')),
    'mass.below': need(o.hasFace && !o.cropBottom, o.cropBottom ? 'l\'image coupe le bas de la chevelure : la retombée réelle est inconnue' : NO_FACE, () => pf(Math.max(0, tmax - 1), '', 'retombée de l\'encre sous le menton (t = 1)')),
    'mass.balance': need(o.hasFace && !turned, turned ? LAT : NO_FACE, () => pf((right - left) / (right + left), '', 'encre à droite − à gauche de l\'axe du visage')),
    'mass.symmetry': need(o.hasFace && !turned, turned ? LAT : NO_FACE, () => pf(uni ? inter / uni : 0, '', 'IoU du masque et de son miroir autour de l\'axe du visage')),
    'mass.lobes': need(o.hasFace, NO_FACE, () => pf(big.length, '', `composantes d'encre au-dessus du sommet du crâne (t < ${CROWN_T}), aire ≥ ${MIN_LOBE} H²`)),
    'mass.lobeSize': need(o.hasFace, NO_FACE, () => pf(big[0]?.a ?? 0, '', 'aire du plus gros lobe (0 s\'il n\'y en a aucun)')),
    'mass.lobeT': need(o.hasFace && big.length > 0, big.length ? NO_FACE : 'aucun lobe', () => pf((lob.sumT[(big[0] as { id: number }).id] as number) / (lob.sizes[(big[0] as { id: number }).id] as number), '', 'ordonnée t du centre du plus gros lobe')),
    'mass.peaks': need(o.hasFace && !o.cropTop, o.cropTop ? 'l\'image coupe le haut de la chevelure : des sommets peuvent manquer' : NO_FACE, () => pf(peaks.length, '', `maxima du contour supérieur (lissé 5 colonnes), proéminence ≥ ${PEAK_PROM} H`)),
    'mass.peakGap': need(o.hasFace && !o.cropTop && peaks.length >= 2 && !turned, turned ? LAT : o.cropTop ? 'haut coupé' : peaks.length < 2 ? 'moins de deux sommets : pas d\'écart' : NO_FACE, () => { const hi = [...peaks].sort((a, b) => (sm[a] as number) - (sm[b] as number)).slice(0, 2); return pf(Math.abs(sOf(hi[0] as number) - sOf(hi[1] as number)), '', 'écart horizontal entre les deux sommets les plus hauts'); }),
    'mass.fringe': need(o.hasFace, NO_FACE, () => pf(fb ? fi / fb : 0, '', 'part de la bande du front (|s| < 0,3 ; t de 0,12 à 0,42) couverte d\'encre')),
    'mass.holes': observed(A > 0 ? holes / A : 0, `espace négatif enclos (≥ ${MIN_HOLE} H²) / encre`),
    'mass.outline': observed(per / (2 * Math.sqrt(Math.PI * A)), 'périmètre (arêtes de cellules) / périmètre du disque de même aire'),
    'lay.hairline': hairline,
  };
}
