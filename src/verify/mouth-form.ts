import type { Vec } from '../geometry/eye/primitives';
import { faceLandmarks, type FaceLandmarks } from '../face/landmarks';
import { mouthGeometry, type MouthGeo } from '../face/mouth';
import { cheekGeo } from '../face/mouth/cheek';
import { lipMesh, lipPivot, rotate } from '../face/mouth/volume/lip-mesh';
import { halfWidthAt } from '../face/outline';
import type { FaceParams } from '../schema';
import { check, report, type Check, type Report } from './types';

/**
 * Vérification du rendu (5e passe), trois couches :
 *  géométrie : contours finis, bords qui ne se croisent pas, lèvre externe sans marche (« colonne ») ;
 *  anatomie  : bouche dans le visage, part de la lèvre supérieure plausible, projection 3D cohérente ;
 *  style     : lèvre inférieure sans pointe médiane (« V »), pommettes hors des lèvres et dans le visage.
 */
export interface FormMetrics { readonly upperShare: number; readonly lowerKink: number; readonly step: number }

const split = (m: MouthGeo): { ut: Vec[]; ub: Vec[]; lt: Vec[]; lb: Vec[] } => {
  const n = m.closure.length;
  return { ut: m.upperLip.slice(0, n), ub: m.upperLip.slice(n).reverse(), lt: m.lowerLip.slice(0, n), lb: m.lowerLip.slice(n).reverse() };
};
const y = (a: readonly Vec[], i: number): number => (a[i] as Vec).y;

export function formMetrics(m: MouthGeo): FormMetrics {
  const { ut, ub, lt, lb } = split(m), n = m.closure.length, c = (n - 1) / 2;
  const up = y(ub, c) - y(ut, c), lo = y(lb, c) - y(lt, c);
  // Pointe en « V » : angle entre les deux segments de part et d'autre du centre du bord bas (6 échantillons), en degrés.
  const a = lb[c - 6] as Vec, b = lb[c] as Vec, d = lb[c + 6] as Vec;
  const turn = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(d.y - b.y, d.x - b.x);
  // Marche : plus grande variation de pente entre échantillons voisins du bord bas (hors commissures), rapportée à la demi-largeur.
  let step = 0;
  for (let i = 4; i < n - 4; i++) step = Math.max(step, Math.abs(y(lb, i + 1) - 2 * y(lb, i) + y(lb, i - 1)) / Math.max(1, m.halfWidth));
  return { upperShare: up / Math.max(1e-6, up + lo), lowerKink: Math.max(0, (turn * 180) / Math.PI), step };
}

export function verifyMouthForm(p: FaceParams, hostW: number, hostH: number): Report {
  const lm: FaceLandmarks = faceLandmarks(p, hostW, hostH), m = mouthGeometry(p, lm), out: Check[] = [];
  const { ut, ub, lt, lb } = split(m), n = m.closure.length, f = formMetrics(m), u = lm.W / 300;
  const all = [...m.upperLip, ...m.lowerLip];
  out.push(check('geometry', 'form-finite', '>=', all.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y)) ? 1 : 0, 1, 'contour non fini'));
  const cross = Math.max(0, ...Array.from({ length: n }, (_, i) => Math.max(y(ut, i) - y(ub, i), y(lt, i) - y(lb, i))));
  out.push(check('geometry', 'form-no-self-cross', '<=', cross, 0.6 * u, 'un bord de lèvre passe à travers l’autre'));
  out.push(check('geometry', 'form-lower-no-step', '<=', f.step, 0.06, 'marche sur le bord externe de la lèvre inférieure'));
  // Moue : l'orbiculaire ferme les commissures ; aucune paroi verticale aux coins de l'orifice.
  if (p.mouth.shape.pucker >= 0.4) out.push(check('anatomy', 'form-pucker-corners-closed', '<=', Math.max(y(lt, 0) - y(ub, 0), y(lt, n - 1) - y(ub, n - 1)), 1.5 * u, 'la moue laisse les commissures béantes'));
  const outside = Math.max(0, ...all.map((q) => Math.abs(q.x) - halfWidthAt(lm.outline, Math.min(lm.chinY - 1e-3, q.y))));
  out.push(check('anatomy', 'form-inside-face', '<=', outside, 0, 'les lèvres débordent du contour du visage'));
  out.push(check('anatomy', 'form-upper-share-min', '>=', f.upperShare, 0.15, 'lèvre supérieure quasi absente', 'warn'));
  out.push(check('anatomy', 'form-upper-share-max', '<=', f.upperShare, 0.65, 'lèvre supérieure démesurée', 'warn'));
  out.push(check('style', 'form-lower-no-v', '<=', f.lowerKink, 35, 'bord bas de la lèvre inférieure pointu au centre', 'warn'));
  // Volume : à pose nulle la projection doit redonner les contours 2D ; de profil la largeur vient de la profondeur seule.
  const quads = lipMesh(m), pivot = lipPivot(m);
  const drift = Math.max(0, ...quads.flatMap((q) => q.pts.map((v) => { const r = rotate(v, { yaw: 0, pitch: 0, roll: 0 }, pivot); return Math.hypot(r.x - v.x, r.y - v.y); })));
  out.push(check('geometry', 'volume-front-identity', '<=', drift, 1e-6, 'à pose nulle le maillage s’écarte des contours 2D'));
  const z = quads.flatMap((q) => q.pts.map((v) => v.z));
  out.push(check('anatomy', 'volume-depth-range', '<=', Math.max(...z) - Math.min(...z), 1.3 * m.halfWidth, 'lèvres plus profondes que larges'));
  const cheek = cheekGeo(p, lm, m);
  if (cheek) {
    const low = Math.max(0, ...cheek.apples.map((a) => a.c.y + a.ry - Math.min(m.corners.left.y, m.corners.right.y)));
    out.push(check('style', 'cheek-apple-above-mouth', '<=', low, 0, 'la pommette descend jusqu’à la bouche'));
    const spill = Math.max(0, ...cheek.apples.map((a) => Math.abs(a.c.x) + a.rx - halfWidthAt(lm.outline, a.c.y)));
    out.push(check('anatomy', 'cheek-inside-face', '<=', spill, 0.5 * u, 'la pommette sort du visage'));
  }
  return report(out);
}
