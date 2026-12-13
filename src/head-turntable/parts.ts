import { bumpMesh, ellipsoid, headMesh, neckMeshes, PART, type Mesh } from './mesh';
import { rad, v3 } from './math';
import { sectionAt, surfaceZ } from './sections';
import { ALA_CONTOUR_BOUNDS, ALA_Z_LIFT, alaOverflow, type AlaEllipsoid } from './nose-contour';
import type { BumpKnots, HeadTurnSpec } from './types';
import { earMesh, earRig } from './engines/ear3d';
import { engineHead } from './engines/face-model';
import { noseLandmarks } from './engines/nose-mouth';
import { hairShellMesh } from './hair-shell';
import { hairPartMeshes } from './hair-parts';
import { dorsalBump, lobuleMeshes, skirtBump } from './nose-mesh3d';
import { noseVolume } from './nose-volume/mesh';

/** Largeur d'ailes (U) et décalage hauteur ↔ base du nez de la planche : les ailes des autres têtes sont posées et dimensionnées par rapport à ces valeurs. */
const REF_ALA = ((): number => noseLandmarks(engineHead()).crestX)();
/** Demi-axe horizontal de l'aile (U, à l'échelle de la planche). */
export const ALA_EX = 0.026;
/**
 * Ancrage du BORD EXTERNE de l'aile sur la crête alaire `alaX` (1 = bord externe = crête, 0 = ancien comportement : centre sur la crête).
 * Mesuré contre la planche de rotation (docs/NOSE-WIDTH-3D.md) : largeur du nez de face 0,093–0,113 U, silhouette 2D 0,103 U, ancien 3D 0,155 U (1,51 ×).
 */
export const ALA_OUTER_ANCHOR = 1;
const ALA_ABOVE_BASE = 0.0147;   // les ailes sont centrées 0,0147 U au-dessus de la base du nez (planche : base 0,7897 → y = 0,775, comme avant)

/** Interpolation linéaire d'une colonne (1 = z, 2 = demi-largeur) des nœuds d'une bosse à la hauteur y. */
function knotAt(k: BumpKnots, y: number, col: 1 | 2): number {
  if (y <= k[0]![0]) return k[0]![col];
  for (let i = 0; i + 1 < k.length; i++) { const a = k[i]!, b = k[i + 1]!; if (y <= b[0]) return a[col] + (b[col] - a[col]) * ((y - a[0]) / (b[0] - a[0] || 1)); }
  return k[k.length - 1]![col];
}

/** Bosse construite sur un profil de face : hauteur = z du profil − face avant de la table de sections (jamais négative). */
function bumpOf(spec: HeadTurnSpec, k: BumpKnots): Mesh {
  const y0 = k[0]![0], y1 = k[k.length - 1]![0];
  return bumpMesh(spec, y0, y1, (y) => knotAt(k, y, 1) - sectionAt(spec, y).zf, (y) => knotAt(k, y, 2));
}

/**
 * Dimensions d'une aile, côté `sg` : abscisse de la crête et facteurs d'échelle (x, y, z) de l'ellipsoïde calibré de la planche. Historique (fini `veil`) : un seul facteur `alaX / REF_ALA`
 * sur les trois axes, les deux côtés égaux ; nez par régions (fini `sculpted`, `nose-regions3d.ts`) : crête, hauteur et épaisseur de l'aile 2D DE CE CÔTÉ (asymétrie conservée).
 */
export function alaDims(spec: HeadTurnSpec, sg: 1 | -1): { alaX: number; kx: number; ky: number; kz: number } {
  const r = spec.nose.regions;
  if (r) return sg === 1 ? r.alae.right : r.alae.left;
  const ka = spec.engine ? spec.nose.alaX / REF_ALA : 1;
  return { alaX: spec.nose.alaX, kx: ka, ky: ka, kz: ka };
}

/**
 * Aile posée sur la joue : centre décalé de `pull` (U) vers l'axe et enfoncé de `embed` (fraction de `ALA_Z_LIFT`, 0 = posée, 1 = centre sur la surface) ; centre et demi-axes. z = surface de la joue À L'ABSCISSE de l'aile (comme la bosse centrale, `bumpMesh`),
 * pas l'avant de l'axe `zf` : la joue recule vers les côtés, une aile large posée sur `zf` flottait devant elle. L'enfoncement ne change pas x : la silhouette de face est celle de `pull` seul.
 */
export function alaSeated(spec: HeadTurnSpec, sg: 1 | -1, pull: number, embed = 0): AlaEllipsoid {
  const d = alaDims(spec, sg), ey = 0.024 * d.ky, ex = ALA_EX * d.kx;
  // Nez par régions : le bas de l'aile ne descend pas plus bas que celui de l'aile de la planche (base + 0,0093 U) ; une aile plus haute grandit vers le HAUT (sinon une excroissance sous la base en profil, mesurée : 0,5 % du cadre à 90°).
  const ys = spec.nose.regions ? Math.min(spec.nose.baseY - ALA_ABOVE_BASE, spec.nose.baseY + (0.024 - ALA_ABOVE_BASE) - ey) : spec.nose.baseY - ALA_ABOVE_BASE;
  const sa = sectionAt(spec, ys), x = sg * (d.alaX - ex * ALA_OUTER_ANCHOR - pull);
  return { c: v3(x, ys, surfaceZ(sa, x, true) + ALA_Z_LIFT * d.kz * (1 - embed)), ex, ey, ez: 0.026 * d.kz };
}

/**
 * Contrainte « l'aile reste dans le contour de la joue » (`ALA_CONTOUR_BOUNDS` : 30°, 45°, 60°, 70°, docs/NOSE-ALAR-SEAT.md, NOSE-YAW45.md, NOSE-YAW-BOUNDS.md), à la manière de `face/nose/constraints.ts` : valeurs ramenées aux plus proches admissibles, jamais de réglage global.
 * Retourne `{ pull, embed }` : rappel vers l'axe (U) et enfoncement (fraction de `ALA_Z_LIFT`). (0, 0) pour tout nez qui ne déborde pas (nez de la planche et nez libres étroits : inchangés).
 * Pour chaque borne en excès : ENFONCER d'abord (abaisser z de Δ lève x' de Δ·sin(lacet), sans toucher la silhouette de face), puis RAPPELER pour le reste (excès / cos du lacet), chacun plafonné à SA limite par borne ; on retient pour chaque levier le plus grand demandé, jamais moins que l'acquis.
 * Point fixe en 8 itérations : rapprocher ou enfoncer l'aile relève la surface de la joue sous elle, donc le recalcul.
 * `sg` : côté résolu (défaut −1, historique : les deux ailes sont égales). Une aile du côté +1 est résolue sur son MIROIR (x < 0) : `alaOverflow` ne regarde que le côté lointain.
 */
export function alaSeat(spec: HeadTurnSpec, sg: 1 | -1 = -1): { pull: number; embed: number } {
  const d = alaDims(spec, sg), alaX = d.alaX, lift = ALA_Z_LIFT * d.kz;
  let pull = 0, embed = 0;
  for (let it = 0; it < 8; it++) {
    const a0 = alaSeated(spec, sg, pull, embed), a = sg === 1 ? { ...a0, c: v3(-a0.c.x, a0.c.y, a0.c.z) } : a0;
    let np = pull, ne = embed;
    for (const b of ALA_CONTOUR_BOUNDS) {
      const ex = alaOverflow(spec, a, b.yaw) - b.tol;
      if (ex <= 1e-5) continue;
      const th = rad(b.yaw), e2 = Math.min(b.maxEmbed, embed + ex / (Math.sin(th) * lift) + 1e-3), left = ex - (e2 - embed) * lift * Math.sin(th);
      ne = Math.max(ne, e2);
      if (left > 1e-5) np = Math.max(np, Math.min(b.maxPull * alaX, pull + left / Math.cos(th) + 1e-4));
    }
    if (np - pull <= 1e-9 && ne - embed <= 1e-9) break;
    pull = np; embed = ne;
  }
  return { pull, embed };
}
/** Rappel latéral seul (U) de `alaSeat` : conservé pour les mesures et règles qui le lisent. */
export function alaPull(spec: HeadTurnSpec): number { return alaSeat(spec).pull; }
/** Enfoncement seul de `alaSeat` (fraction de `ALA_Z_LIFT`). */
export function alaEmbed(spec: HeadTurnSpec): number { return alaSeat(spec).embed; }

/** Aile du nez (ellipsoïde posé sur la face, côté `sg`) : centre et demi-axes. Source UNIQUE : le maillage (`buildParts`) et l'adoucissement des normales à l'éclairage (`nose-light.ts`) la lisent. */
export function alaOf(spec: HeadTurnSpec, sg: 1 | -1): AlaEllipsoid { const { pull, embed } = alaSeat(spec, spec.nose.regions ? sg : -1); return alaSeated(spec, sg, pull, embed); }

/** Toutes les pièces du modèle, dans le repère de la tête. Les oreilles viennent du moteur d'oreille (`src/face/ear`) : modèle, relief, placement. */
/**
 * Maillages d'une tête, mémoïsés par spécification : ils ne dépendent d'AUCUNE vue (principe 1 de tests/nose-principles.test.ts) mais étaient reconstruits (crâne avec relief, cou, nez, oreilles, coque de cheveux) à CHAQUE rendu —
 * ≈ 15 rendus par vérification de tête. Clé : identité de l'objet `spec` + signature JSON de son contenu (une spec modifiée EN PLACE invalide l'entrée : jamais de maillage périmé). Le tableau rendu est partagé : les appelants ne le modifient pas
 * (`rasterize` et `cullFarEar` ne le font pas : test « le maillage n'est pas modifié »).
 */
const PARTS_MEMO = new WeakMap<object, { sig: string; parts: Mesh[] }>();
export function buildParts(spec: HeadTurnSpec): Mesh[] {
  const sig = JSON.stringify(spec), hit = PARTS_MEMO.get(spec);
  if (hit && hit.sig === sig) return hit.parts;
  const parts = buildPartsRaw(spec); PARTS_MEMO.set(spec, { sig, parts });
  return parts;
}
function buildPartsRaw(spec: HeadTurnSpec): Mesh[] {
  const r = spec.nose.regions;   // fini `sculpted` : nez par régions (bosse dorsale + lobule) ; sinon bosse historique sur la silhouette 2D entière
  const meshes: Mesh[] = [headMesh(spec), ...neckMeshes(spec), ...(r?.volume ? [noseVolume(spec).mesh] : r ? [skirtBump(spec, r), dorsalBump(spec, r), ...lobuleMeshes(r)] : [bumpOf(spec, spec.nose.knots)]), bumpOf(spec, spec.mouth.knots)];
  const ax = v3(1, 0, 0), ay = v3(0, 1, 0), az = v3(0, 0, 1);
  for (const sg of [1, -1] as const) {
    if (!r?.volume) { const a = alaOf(spec, sg); meshes.push(ellipsoid(PART.bump, a.c, ax, ay, az, a.ex, a.ey, a.ez, 10, 16)); }   // nez volumétrique : les ailes font partie de sa surface
    meshes.push(...earMesh(earRig(spec, sg)));
  }
  if (spec.hairVolume) meshes.push(hairShellMesh(spec, spec.hairVolume), ...hairPartMeshes(spec, spec.hairVolume));
  return meshes;
}
