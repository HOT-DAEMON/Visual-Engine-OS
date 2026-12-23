import { noseVolume } from '../../src/head-turntable/nose-volume/mesh';
import { headSpec, type Edit } from './probe';

/**
 * DÉPLACEMENT DE LA PEAU (mesure géométrique, spec §0.1) : hauteur de la surface vue de face sur une grille, bas contre haut d'un réglage.
 * Usage : `npx tsx scripts/nose-audit/relief-delta.ts param bas haut [famille]` → écart maximal (mU), surface changée (% de l'emprise), hauteur du maximum (0 = racine, 1 = base).
 */
export function skinMap(seed: number, family: string, edit: Edit): { z: Float32Array; root: number; base: number; ys: number[] } {
  const spec = headSpec(seed, true, edit, { noseFamily: family }), F = noseVolume(spec).field, step = 0.0025, b = F.box, z = [] as number[], ys: number[] = [];
  for (let y = spec.nose.rootY; y <= spec.nose.baseY; y += step) for (let x = -0.07; x <= 0.07; x += step) {
    let hit = NaN;
    for (let q = b.z1; q >= b.z0; q -= 0.0015) if (F.sdf(x, y, q) < 0) { let lo = q, hi = q + 0.0015; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (F.sdf(x, y, m) < 0) lo = m; else hi = m; } hit = lo; break; }
    z.push(hit); ys.push((y - spec.nose.rootY) / (spec.nose.baseY - spec.nose.rootY));
  }
  return { z: Float32Array.from(z), root: spec.nose.rootY, base: spec.nose.baseY, ys };
}

export function reliefDelta(a: ReturnType<typeof skinMap>, b: ReturnType<typeof skinMap>): { max: number; area: number; at: number } {
  let max = 0, n = 0, changed = 0, at = 0;
  for (let i = 0; i < Math.min(a.z.length, b.z.length); i++) {
    const d = Math.abs(a.z[i]! - b.z[i]!);
    if (!Number.isFinite(d)) continue;
    n++; if (d > 0.0005) changed++; if (d > max) { max = d; at = a.ys[i]!; }
  }
  return { max: max * 1000, area: (100 * changed) / Math.max(1, n), at };
}

if (process.argv[1]?.endsWith('relief-delta.ts')) {
  const [path, lo, hi, family = 'droit'] = process.argv.slice(2);
  const paths = path!.split(','), los = lo!.split(','), his = hi!.split(',');
  paths.forEach((p, i) => {
    const d = reliefDelta(skinMap(102, family, { [p]: Number(los[i]) }), skinMap(102, family, { [p]: Number(his[i]) }));
    console.log(p.padEnd(24), `max ${d.max.toFixed(2)} mU  surface ${d.area.toFixed(1)} %  à ${d.at.toFixed(2)}`);
  });
}
