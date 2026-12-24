import { add, clamp, cross, gauss, lerp, mix3, mul, norm, smooth, spline, sub, v, type V3 } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { Mandible } from '../pose/mandible';
import type { Mouth3D } from '../schema';
import type { LipRig } from './lip-rig';

const NV = 30, NP = 30;

/**
 * Langue lofée le long de sa ligne centrale (racine → pointe), portée par la mandibule. `lift` monte la pointe vers le palais, `out` la fait passer PAR-DESSUS
 * les incisives inférieures puis la lèvre (chemin contraint : elle ne traverse rien), `curl` retrousse, `side` dévie, `groove` creuse le sillon médian.
 */
export function tongueMesh(q: Mouth3D, rig: LipRig, J: Mandible): { mesh: Mesh; spine: V3[] } {
  const T = q.tongue, out = smooth(T.out), o1 = smooth(T.out * 3), c = rig.at(0);
  const m = (x: number, y: number, z: number, w = 0.9): V3 => J.move(v(x, y, z), w);
  const root = m(0, 17, -52, 0.6), mid = m(T.side * 2, 6.5 - 9 * T.lift, -35 + 4 * T.advance + 6 * out);
  const rest = m(T.side * 8, 5.8 - 11 * T.lift - 4 * T.curl, -22.5 + 3 * T.advance - 3 * Math.abs(T.curl));
  const teeth = m(T.side * 5, -2.6, -13.5, 1);
  const lip = v(T.side * 8, c.yL - 3.4, c.zL + 1.5);
  const end = v(T.side * 12, c.yL + 4 + 13 * out - 9 * T.curl * out, c.zL + 5 + 4 * out);
  const path = [root, mid, mix3(mix3(mid, rest, 0.55), teeth, o1), mix3(mix3(mid, rest, 0.8), lip, o1), mix3(rest, end, o1)];
  const spine = Array.from({ length: NV + 1 }, (_, i) => spline(path, i / NV));
  const lipW = rig.halfW * 0.72;
  const rows: Vert[][] = [];
  for (let i = 0; i <= NV; i++) {
    const t = i / NV, p = spine[i]!, tg = norm(sub(spine[Math.min(NV, i + 1)]!, spine[Math.max(0, i - 1)]!));
    const up = norm(cross(v(1, 0, 0), tg)), right = norm(cross(tg, up));
    const tip = Math.sqrt(Math.max(0, 1 - t ** (2.2 + 4 * (1 - T.point)))), back = 0.72 + 0.28 * smooth(t * 3);
    let W = (13 + 5 * T.width) * back * tip;
    // Contenue par l'arcade inférieure : demi-largeur disponible à cette profondeur (parabole de l'arcade moins l'épaisseur des dents).
    const room = Math.sqrt(Math.max(0, (-15.4 + J.move(v(0, 0, -15)).z + 15 - p.z) * 18)) - 2.5;
    W = lerp(Math.min(W, Math.max(3.5, room)), W, o1);
    W = lerp(W, Math.min(W, lipW), o1 * smooth((t - 0.45) / 0.35));
    const H = (4.4 + 4.4 * T.thickness) * Math.sqrt(Math.max(0, 1 - t ** 3.2)) * (1 - 0.42 * o1 * smooth((t - 0.5) / 0.4));
    rows.push(Array.from({ length: NP }, (_, j) => {
      const a = (j / NP) * 2 * Math.PI, cs = Math.cos(a), sn = Math.sin(a), top = sn > 0;
      const ex = Math.sign(cs) * Math.abs(cs) ** 0.82;
      // Face dorsale bombée et fendue d'un sillon, face ventrale plus plate.
      const h = top ? sn * H * 0.72 - 1.9 * T.groove * gauss(cs, 0, 0.2) * tip * clamp(t * 2.5, 0, 1) : sn * H * (0.55 + 0.75 * (1 - o1) * Math.sin(Math.PI * clamp(t * 1.2, 0, 1)));
      const pos = add(add(p, mul(right, ex * W)), mul(up, h));
      return { p: pos, u: (ex + 1) / 2, v: t, occ: clamp((0.45 + 0.6 * smooth((t - 0.1) / 0.55)) * (top ? 1 - 0.2 * T.groove * gauss(cs, 0, 0.16) : 0.6), 0, 1) };
    }));
  }
  return { mesh: grid('tongue', MAT.tongue, rows, (i) => spine[i]!, { wrap: true }), spine };
}
