import { add, clamp, cross, gauss, lerp, mix3, mul, norm, smooth, spline, sub, v, type V3 } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { Mandible } from '../pose/mandible';
import type { Mouth3D } from '../schema';
import type { Arch } from './arch';
import type { LipRig } from './lip-rig';

const NV = 34, NP = 44;

/**
 * Langue lofée le long de sa ligne centrale (racine → pointe), portée par la mandibule. `lift` monte la pointe vers le palais, `out` la fait passer PAR-DESSUS
 * les incisives inférieures puis la lèvre (chemin contraint : elle ne traverse rien), `curl` retrousse, `side` dévie, `groove` creuse le sillon médian.
 */
export function tongueMesh(q: Mouth3D, rig: LipRig, J: Mandible, arch: Arch): { mesh: Mesh; spine: V3[] } {
  const T = q.tongue, out = smooth(T.out), o1 = smooth(T.out * 3), c = rig.at(0);
  const m = (x: number, y: number, z: number, w = 0.9): V3 => J.move(v(x, y, z), w);
  // La langue est portée par l'os hyoïde et ses muscles : elle ne descend pas autant que l'arcade quand la mâchoire s'ouvre.
  const root = m(0, 17 - 5 * T.back, -52, 0.5), mid = m(T.side * 2, 6.5 - 9 * T.lift - 6.5 * T.back, -35 + 4 * T.advance + 6 * out - 5 * T.back, 0.74);
  const rest = m(T.side * 8, 5.8 - 11 * T.lift - 4 * T.curl - 7 * T.tip + 3 * T.back, -22.5 + 3 * T.advance - 3 * Math.abs(T.curl), 0.84);
  const teeth = m(T.side * 5, -2.6, -13.5, 1);
  const lip = v(T.side * 8, c.yL - 3.4, c.zL + 1.5);
  const end = v(T.side * 12, c.yL + 4 + 13 * out - 9 * T.curl * out, c.zL + 5 + 4 * out);
  const path = [root, mid, mix3(mix3(mid, rest, 0.55), teeth, o1), mix3(mix3(mid, rest, 0.8), lip, o1), mix3(rest, end, o1)];
  const spine = Array.from({ length: NV + 1 }, (_, i) => spline(path, i / NV));
  const lipW = rig.halfW * 0.72;
  const rows: Vert[][] = [];
  for (let i = 0; i <= NV; i++) {
    const t = i / NV, p = spine[i]!, tg = norm(sub(spine[Math.min(NV, i + 1)]!, spine[Math.max(0, i - 1)]!));
    const up0 = norm(cross(v(1, 0, 0), tg)), right0 = norm(cross(tg, up0));
    // Torsion progressive autour de l'axe de la langue (la racine reste à plat).
    const tw = 0.55 * T.twist * smooth(t * 1.3 - 0.15), ct = Math.cos(tw), st = Math.sin(tw);
    const up = add(mul(up0, ct), mul(right0, st)), right = add(mul(right0, ct), mul(up0, -st));
    const tip = Math.sqrt(Math.max(0, 1 - t ** (2.2 + 4 * (1 - T.point)))), back = 0.72 + 0.28 * smooth(t * 3);
    let W = (14.5 + 5.5 * T.width) * back * tip * (1 - 0.18 * T.back * gauss(t, 0.5, 0.25));
    // Contenue par l'arcade inférieure : demi-largeur disponible à cette profondeur (courbe de l'arcade moins l'épaisseur des dents).
    const room = arch.half(p.z - (J.move(v(0, 0, -15)).z + 15)) - 2.5;
    // Minimum ADOUCI : une coupure franche donnait des flancs droits (langue en trapèze).
    const soft = -Math.log(Math.exp(-W / 2.2) + Math.exp(-Math.max(3.5, room + 2.2) / 2.2)) * 2.2;
    W = lerp(Math.max(3, soft), W, o1);
    W = lerp(W, Math.min(W, lipW), o1 * smooth((t - 0.45) / 0.35));
    const H = (4.4 + 4.4 * T.thickness) * Math.sqrt(Math.max(0, 1 - t ** 3.2)) * (1 - 0.42 * o1 * smooth((t - 0.5) / 0.4));
    rows.push(Array.from({ length: NP }, (_, j) => {
      const a = (j / NP) * 2 * Math.PI, cs = Math.cos(a), sn = Math.sin(a), top = sn > 0;
      const ex = Math.sign(cs) * Math.abs(cs) ** 1.04;
      // Face dorsale bombée et fendue d'un sillon, face ventrale plus plate.
      // Relief du dos : bombé central (dorsum), deux bourrelets paramédians, sillon médian profond, bords roulés.
      const bulk = tip * clamp(t * 2.5, 0, 1) * (1 - 0.6 * o1), hump = 10.5 * T.dorsum * gauss(t, 0.5, 0.2) * (1 - o1) * (0.35 + 0.65 * smooth(q.jaw.open * 1.6)) * (1 - 0.8 * smooth((q.jaw.open - 0.5) / 0.45));   // grande ouverture : la langue se creuse (« ah »), le fond se découvre
      // Le sillon s'éteint avant la pointe : creusé jusqu'au bout, il dessinait un « M » de cœur vu de face.
      const along = smooth((t - 0.1) / 0.3) * (1 - smooth((t - 0.62) / 0.3));
      const dorsal = sn * H * 0.76 + hump * Math.max(0, sn) ** 1.6 + (0.9 * gauss(Math.abs(cs), 0.48, 0.24) - 2.6 * T.groove * along * gauss(cs, 0, 0.2) - 0.7 * gauss(Math.abs(cs), 0.86, 0.07)) * bulk * Math.max(0, sn) ** 0.4;
      const h = top ? dorsal : sn * H * (0.55 + 0.75 * (1 - o1) * Math.sin(Math.PI * clamp(t * 1.2, 0, 1)));
      const pos = add(add(p, mul(right, ex * W)), mul(up, h));
      return { p: pos, u: (ex + 1) / 2, v: t, occ: clamp((0.5 + 0.58 * smooth((t - 0.1) / 0.6)) * (top ? 1 - 0.34 * T.groove * gauss(cs, 0, 0.13) - 0.2 * smooth((Math.abs(cs) - 0.82) / 0.18) : 0.55), 0, 1) };
    }));
  }
  return { mesh: grid('tongue', MAT.tongue, rows, (i) => spine[i]!, { wrap: true }), spine };
}
