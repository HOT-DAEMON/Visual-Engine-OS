import { apertureMesh } from './anatomy/aperture';
import { arch, type Arch } from './anatomy/arch';
import { cavityMesh, floorMesh, palateMeshes } from './anatomy/cavity';
import { gumMesh } from './anatomy/gums';
import { lipRig, type LipRig } from './anatomy/lip-rig';
import { lipMeshes, type LipMeshes } from './anatomy/lips';
import { pharynxMeshes } from './anatomy/pharynx';
import { salivaMeshes, type SalivaContext } from './anatomy/saliva';
import type { SalivaState } from './anatomy/saliva-motion';
import { vis } from './vis';
import { defaultSurface, perioral, skinMesh, type FaceSurface } from './anatomy/skin';
import { noseMesh, shellMesh, type NoseSpec } from './anatomy/nose';
import { teethMeshes } from './anatomy/teeth';
import { tongueMesh } from './anatomy/tongue';
import { norm, sub, add, v, type V3 } from './math';
import { MAT, type Mesh } from './mesh';
import { resolveActions } from './pose/actions';
import { mandible, type Mandible } from './pose/mandible';
import { Mouth3D, type Mouth3DInput } from './schema';

export interface Assembly {
  readonly q: Mouth3D; readonly anchors: SalivaContext; readonly nose: NoseSpec | null; readonly rig: LipRig; readonly jaw: Mandible; readonly lips: LipMeshes;
  readonly arches: { upper: Arch; lower: Arch };
  /** Surfaces opaques puis salive (translucide). */
  readonly meshes: Mesh[]; readonly wet: Mesh[]; readonly skinOuter: V3[]; /** Fenêtre buccale (jamais peinte). */ readonly aperture: Mesh;
}
export interface AssembleOptions { readonly surface?: FaceSurface; /** Direction de la gravité dans le repère bouche (défaut : vers le bas de la tête). */ readonly gravity?: V3; /** Salive simulée (voir `animateSaliva`) ; absente : pose statique. */ readonly saliva?: SalivaState }

/** Applique un déplacement rigide à un maillage (sommets ET normales). */
function moved(m: Mesh, f: (p: V3) => V3): Mesh {
  const P = m.P.map(f), N = m.N.map((n, i) => norm(sub(f(add(m.P[i]!, n)), P[i]!)));
  return { ...m, P, N };
}

/** Construit la bouche complète d'une description : une seule géométrie, valable pour toutes les vues et toutes les matières. */
export function assemble(input: Mouth3DInput | Mouth3D, o: AssembleOptions = {}): Assembly {
  const q = Mouth3D.parse(input), A = resolveActions(q.muscles, q.cheeks.chin), J = mandible(q.jaw), g = norm(o.gravity ?? v(0, 1, 0));
  const rig = lipRig(q, A, J), lips = lipMeshes(rig), S = o.surface ?? defaultSurface();
  const closed: Mouth3D = { ...q, jaw: { open: 0, protrude: 0, lateral: 0, clench: 0 } };
  const restRig = lipRig(closed, A, mandible(closed.jaw)), rest = lipMeshes(restRig);
  const skin = skinMesh(q, A, rig, lips, rest, J, S);
  // Sans hôte : nez et calotte arrière ferment le volume ; avec un hôte (`surface`), c'est sa tête qui les porte.
  let nose: NoseSpec | null = null;
  const bust: Mesh[] = [];
  if (!o.surface) {
    bust.push(shellMesh(skin.outer));
    if (q.nose.show) {
      const relief = perioral(q, A, rig, { top: rest.border.upper[rest.border.upper.length >> 1]!.y, bottom: rest.border.lower[rest.border.lower.length >> 1]!.y });
      const n = noseMesh(q, A, (x, y) => S.z(x, y) + relief(x, y).dz * S.relief);
      bust.push(n.mesh); nose = n.spec;
    }
  }
  const upper = arch(q.teeth, true), lower = arch(q.teeth, false);
  const lowerMeshes = [...teethMeshes(lower), gumMesh(q.gums, lower)].map((m) => moved(m, (p) => J.move(p)));
  const upperMeshes = [...teethMeshes(upper), gumMesh(q.gums, upper)];
  const tongue = tongueMesh(q, rig, J, lower);
  const show = (m: Mesh): boolean => (m.mat === MAT.enamel ? vis(q, 'teeth').geo > 0 : m.mat === MAT.gum ? vis(q, 'gums').geo > 0 : m.mat === MAT.tongue ? vis(q, 'tongue').geo > 0 : true);
  const all: Mesh[] = [skin.mesh, ...bust, ...lips.meshes, cavityMesh(rig, lips, J), ...palateMeshes(upper), ...pharynxMeshes(q.palate), floorMesh(lower, J), ...upperMeshes, ...lowerMeshes, tongue.mesh], meshes = all.filter(show);
  const edge = (a: Arch, jaw: boolean) => (x: number): V3 => {
    const t = a.teeth.filter((k) => !k.spec.missing).reduce((b, k) => (Math.abs(k.c.x - x) < Math.abs(b.c.x - x) ? k : b));
    const p = v(t.c.x + t.n.x, t.edgeY, t.c.z + t.n.z);
    return jaw ? J.move(p) : p;
  };
  // Peau POSÉE : cote du sommet le plus proche (menton mobile et reliefs compris).
  const chin = skin.mesh.P.filter((p) => p.y > 0 && Math.abs(p.x) < 34);
  const posed = (x: number, y: number): number => chin.reduce((b, p) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(b.x - x, b.y - y) ? p : b), chin[0] ?? v(x, y, S.z(x, y))).z;
  const anchors: SalivaContext = { rig, surfaces: meshes, tongue: tongue.spine, upperEdge: edge(upper, false), lowerEdge: edge(lower, true), skinZ: posed };
  const wet = vis(q, 'saliva').geo > 0 ? salivaMeshes(q, anchors, g, o.saliva) : [];
  return { q, anchors, rig, jaw: J, lips, nose, arches: { upper, lower }, meshes, wet, skinOuter: skin.outer, aperture: apertureMesh(lips.contact.upper, lips.contact.lower) };
}
