import { microLod, openingSpanAt, scleraTexture, type OpeningGeometry, type Vec } from '../geometry/eye';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/** Passe 42 — vérification de la texture de la sclère (EYE-07I) : géométrie, anatomie, style. Mêmes fonctions que le rendu (geometry/eye/sclera-texture.ts). */
export const SCLERA_MAX_TONAL_SHIFT = 0.06;   // assombrissement moyen maximal de la sclère visible (part de blanc) : elle reste le tissu le plus clair de l'œil

export function checkScleraTexture(eye: EyeSpec, g: OpeningGeometry, c: Vec, irisRx: number, irisRy: number): Check[] {
  const p = eye.microdetail?.scleraTexture; if (!p) return [];
  const t = scleraTexture(g, c, irisRx, irisRy, p, eye.seed, microLod(eye.microdetail?.lod.eyePixels ?? null));
  const pts = [...t.grain.map((q) => ({ x: q.x, y: q.y })), ...t.mottle.map((q) => ({ x: q.x, y: q.y }))];
  const out: Check[] = [];
  out.push(check('geometry', 'sclera-texture-finite', '==', Number([...t.grain.flatMap((q) => [q.x, q.y, q.r, q.alpha]), ...t.mottle.flatMap((q) => [q.x, q.y, q.rx, q.ry, q.alpha])].every(Number.isFinite)), 1, 'une valeur de la texture de la sclère n’est pas finie'));
  out.push(check('geometry', 'sclera-texture-outside-iris', '==', pts.filter((q) => Math.hypot((q.x - c.x) / irisRx, (q.y - c.y) / irisRy) < 1).length, 0, 'des grains ou des marbrures tombent dans l’iris'));
  out.push(check('geometry', 'sclera-texture-inside-opening', '==', pts.filter((q) => { const s = openingSpanAt(g, q.x); return !s || q.y < s.top || q.y > s.bottom; }).length, 0, 'des grains ou des marbrures tombent hors de l’ouverture des paupières'));
  // Anatomie : la sclère reste blanche — assombrissement moyen (grains) rapporté à l'aire de la boîte occupée par les marques.
  const covered = t.grain.reduce((s, q) => s + Math.PI * q.r * q.r * q.alpha, 0);
  const area = Math.max(1e-6, g.bbox.w * g.bbox.h * 0.12);
  out.push(check('anatomy', 'sclera-stays-white', '<=', covered / area, SCLERA_MAX_TONAL_SHIFT, 'le grain assombrit trop la sclère (elle doit rester le tissu le plus clair de l’œil)', 'warn'));
  if (p.grain > 0.005) out.push(check('style', 'sclera-grain-visible', '>=', t.grain.length, 1, 'le grain de la sclère ne produit aucun point à cette taille (LOD ou sclère trop étroite : paramètre orphelin)', 'warn'));
  if (p.mottling > 0.005) out.push(check('style', 'sclera-mottling-visible', '>=', t.mottle.length, 1, 'les marbrures de la sclère ne produisent aucune tache (paramètre orphelin)', 'warn'));
  return out;
}
