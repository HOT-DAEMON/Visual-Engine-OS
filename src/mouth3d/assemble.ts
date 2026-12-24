import { apertureMesh } from './anatomy/aperture';
import { arch, type Arch } from './anatomy/arch';
import { cavityMesh, floorMesh, palateMeshes } from './anatomy/cavity';
import { gumMesh } from './anatomy/gums';
import { lipRig, type LipRig } from './anatomy/lip-rig';
import { lipMeshes, type LipMeshes } from './anatomy/lips';
import { salivaMeshes } from './anatomy/saliva';
import { defaultSurface, skinMesh, skirtMesh, type FaceSurface } from './anatomy/skin';
import { teethMeshes } from './anatomy/teeth';
import { tongueMesh } from './anatomy/tongue';
import { norm, sub, add, v, type V3 } from './math';
import type { Mesh } from './mesh';
import { resolveActions } from './pose/actions';
import { mandible, type Mandible } from './pose/mandible';
import { Mouth3D, type Mouth3DInput } from './schema';

export interface Assembly {
  readonly q: Mouth3D; readonly rig: LipRig; readonly jaw: Mandible; readonly lips: LipMeshes;
  readonly arches: { upper: Arch; lower: Arch };
  /** Surfaces opaques puis salive (translucide). */
  readonly meshes: Mesh[]; readonly wet: Mesh[]; readonly skinOuter: V3[]; /** Fenêtre buccale (jamais peinte). */ readonly aperture: Mesh;
}
export interface AssembleOptions { readonly surface?: FaceSurface; /** Direction de la gravité dans le repère bouche (défaut : vers le bas de la tête). */ readonly gravity?: V3 }

/** Applique un déplacement rigide à un maillage (sommets ET normales). */
function moved(m: Mesh, f: (p: V3) => V3): Mesh {
  const P = m.P.map(f), N = m.N.map((n, i) => norm(sub(f(add(m.P[i]!, n)), P[i]!)));
  return { ...m, P, N };
}

/** Construit la bouche complète d'une description : une seule géométrie, valable pour toutes les vues et toutes les matières. */
export function assemble(input: Mouth3DInput | Mouth3D, o: AssembleOptions = {}): Assembly {
  const q = Mouth3D.parse(input), A = resolveActions(q.muscles), J = mandible(q.jaw), g = norm(o.gravity ?? v(0, 1, 0));
  const rig = lipRig(q, A, J), lips = lipMeshes(rig), S = o.surface ?? defaultSurface();
  const closed: Mouth3D = { ...q, jaw: { open: 0, protrude: 0, lateral: 0, clench: 0 } };
  const rest = lipMeshes(lipRig(closed, A, mandible(closed.jaw)));
  const skin = skinMesh(q, A, rig, lips, rest, J, S);
  const upper = arch(q.teeth, true), lower = arch(q.teeth, false);
  const lowerMeshes = [...teethMeshes(lower), gumMesh(q.gums, lower)].map((m) => moved(m, (p) => J.move(p)));
  const upperMeshes = [...teethMeshes(upper), gumMesh(q.gums, upper)];
  const tongue = tongueMesh(q, rig, J);
  // Sans hôte, un socle ferme le volume ; avec un hôte (`surface`), c'est la tête de l'hôte qui l'assure.
  const meshes: Mesh[] = [skin.mesh, ...(o.surface ? [] : [skirtMesh(skin.outer)]), ...lips.meshes, cavityMesh(rig, lips, J), ...palateMeshes(upper), floorMesh(lower, J), ...upperMeshes, ...lowerMeshes, tongue.mesh];
  const edge = (a: Arch, jaw: boolean) => (x: number): V3 => {
    const t = a.teeth.filter((k) => !k.spec.missing).reduce((b, k) => (Math.abs(k.c.x - x) < Math.abs(b.c.x - x) ? k : b));
    const p = v(t.c.x + t.n.x, t.edgeY, t.c.z + t.n.z);
    return jaw ? J.move(p) : p;
  };
  const wet = salivaMeshes(q, { rig, surfaces: meshes, tongue: tongue.spine, upperEdge: edge(upper, false), lowerEdge: edge(lower, true), skinZ: S.z }, g);
  return { q, rig, jaw: J, lips, arches: { upper, lower }, meshes, wet, skinOuter: skin.outer, aperture: apertureMesh(lips.contact.upper, lips.contact.lower) };
}
