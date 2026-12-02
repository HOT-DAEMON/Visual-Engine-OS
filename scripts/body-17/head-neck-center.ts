/** Itération 17 : où est le centre du bloc de cou de la tête 3D par rapport à son pivot (z = 0) ? Usage : tsx head-neck-center.ts [graines=3,11,42]. Sortie : zc en U (repère tête) à 3 hauteurs, et en fraction de la hauteur de tête. */
import { variedHead } from '../../src/head-turntable/engines/from-face';
import { neckSection } from '../../src/head-turntable/engines/neck3d';
const seeds = (process.argv[2] ?? '3,11,42').split(',').map(Number);
for (const seed of seeds) {
  const v = variedHead(seed), spec = v.spec, e = spec.engine!, y1 = spec.neck.y1;
  const rows = [0, 0.5, 1].map((t) => { const y = y1 - t * 0.5; const s = neckSection(e, y, y1); return { y: +y.toFixed(3), zc: +s.zc.toFixed(3), a: +s.a.toFixed(3), b: +s.b.toFixed(3) }; });
  console.log(JSON.stringify({ seed, y1: +y1.toFixed(3), rows }));
}
