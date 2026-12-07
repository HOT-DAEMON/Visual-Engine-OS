import { DEFAULT_HEAD, sectionAt, type HeadSpec, type View } from '../head';
import type { LockSpec } from '../lock';
import { paintLock } from '../paint';
import type { RibbonProfile } from '../ribbon';
import { sideCurves } from '../structure/measure';
import { anchorOfHead, anchorOfProfile, ringToST, type Anchor } from './frame';
import { addRings, GH, GW, newMask, sOf, tOf, type Mask, type ST } from './mask';

/** Vue de face, échelle 1 : les unités de la lame sont celles du moteur (hauteur de tête). */
export const FRONT_VIEW: View = { yaw: 0, pitch: 0, s: 1, tx: 0, ty: 0 };

/**
 * Masque d'encre d'une RÉFÉRENCE extraite : union (1) des bandes de ton de plus grande étendue (niveau 1 : « plus sombre que le papier »), (2) des masses pleines de cheveux, (3) des rubans de cheveux.
 * Les rubans seuls laissent des interstices (traits d'une illustration au crayon) : le niveau de ton 1 est la masse que l'œil lit comme « la chevelure ». Visage, œil : exclus (rôle ≠ hair).
 * `solid` = masque des seules masses pleines (noir franc) : sert à la séparation contour / remplissage.
 */
export function maskOfProfile(P: RibbonProfile, axisU: number | null): { mask: Mask; solid: Mask; anchor: Anchor } {
  const a = anchorOfProfile(P, axisU); const m = newMask(); const sol = newMask();
  for (const t of P.tones.filter((x) => x.level === 1)) addRings(m, t.rings.map((r) => ringToST(a, r)));
  for (const s of P.solids) if (s.role === 'hair') { addRings(m, [ringToST(a, s.ring)]); addRings(sol, [ringToST(a, s.ring)]); }
  for (const r of P.ribbons) {
    if (r.role !== 'hair' || r.p.length < 2) continue;
    const sc = sideCurves(r); addRings(m, [[...sc.left, ...[...sc.right].reverse()].map((p) => [a.s(p[0]), a.t(p[1])] as const)]);
  }
  return { mask: m, solid: sol, anchor: a };
}

/**
 * Masque d'encre VISIBLE d'une coiffure GÉNÉRÉE, vue de face : mèches des couches `front` / `over` en entier, mèches `back` privées de ce que la tête cache (la silhouette du crâne et de la mâchoire, `sectionAt`).
 * C'est la même règle que la référence : l'encre qu'on voit, pas celle qui est derrière le visage. Sans cette soustraction, un carré aurait l'air d'un bloc plein (aire × 1,5) et aucune comparaison n'aurait de sens.
 */
export function maskOfLocks(specs: readonly LockSpec[], head: HeadSpec = DEFAULT_HEAD): { mask: Mask; anchor: Anchor } {
  const a = anchorOfHead(head.ry, head.chinY); const front = newMask(); const back = newMask();
  for (const L of specs) {
    const p = paintLock(head, L, FRONT_VIEW); const b = p.blade;
    const poly: ST[] = [...b.left, ...[...b.right].reverse()].map((q) => [a.s(q.x), a.t(q.y)] as const);
    addRings(p.layer === 'back' ? back : front, [poly]);
  }
  const m = newMask(); const unit = a.unit;
  for (let j = 0; j < GH; j++) { const y = tOf(j) * unit - head.ry; const inHeadRow = y >= -head.ry && y <= head.chinY; const half = inHeadRow ? sectionAt(head, y).a : -1;
    for (let i = 0; i < GW; i++) { const p = j * GW + i; if (front.ink[p]) { m.ink[p] = 1; continue; } if (back.ink[p] && !(inHeadRow && Math.abs(sOf(i) * unit) <= half)) m.ink[p] = 1; } }
  return { mask: m, anchor: a };
}
