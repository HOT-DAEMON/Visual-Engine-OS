import { mix } from '../../../core/color';
import { el } from '../../../core/svg';
import { lipPivot, rotate, type LipQuad, type Pose, type Vec3 } from '../../../face/mouth/volume/lip-mesh';
import type { MouthGeo } from '../../../face/mouth/types';

const norm = (v: Vec3): Vec3 => { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; };
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

/** Rendu ombré du maillage (Lambert + reflet de Blinn, algorithme du peintre). Lumière fixe en repère caméra : haut, côté gauche, devant. */
export function renderLipVolume(m: MouthGeo, quads: readonly LipQuad[], pose: Pose, color: string): string {
  const pivot = lipPivot(m), light = norm({ x: -0.35, y: -0.6, z: 0.72 }), half = norm({ x: light.x, y: light.y, z: light.z + 1 });
  const faces = quads.map((q) => {
    const p = q.pts.map((v) => rotate(v, pose, pivot));
    const a = sub(p[2] as Vec3, p[0] as Vec3), b = sub(p[3] as Vec3, p[1] as Vec3);
    let nr = norm({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
    if (nr.z < 0) nr = { x: -nr.x, y: -nr.y, z: -nr.z };
    const diff = Math.max(0, nr.x * light.x + nr.y * light.y + nr.z * light.z);
    const spec = Math.max(0, nr.x * half.x + nr.y * half.y + nr.z * half.z) ** 28;
    const base = q.lip === 'upper' ? mix(color, '#3a0f18', 0.18) : color;
    const shaded = diff < 0.6 ? mix(mix(base, '#2a0a12', 0.6), base, diff / 0.6) : mix(base, '#ffd9d4', (diff - 0.6) * 0.8);
    return { z: p.reduce((s, v) => s + v.z, 0) / 4, d: `M${p.map((v) => `${v.x.toFixed(2)} ${v.y.toFixed(2)}`).join('L')}Z`, fill: mix(shaded, '#ffffff', 0.55 * spec) };
  }).sort((x, y) => x.z - y.z);
  // Trait de même couleur : comble les coutures d'anticrénelage entre quadrilatères voisins.
  return el('g', { 'stroke-width': 0.6, 'stroke-linejoin': 'round' }, faces.map((f) => el('path', { d: f.d, fill: f.fill, stroke: f.fill })));
}
