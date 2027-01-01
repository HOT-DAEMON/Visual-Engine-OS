import { lerp, type P2 } from '../../puff/kit';
import { apply, applyT, cameraMatrix, smooth, headMatrix, screenOf, type HeadPose, type V3 } from './space';

/**
 * MANNEQUIN DE CONSTRUCTION (tête d'animateur : crâne, mâchoire, cou, épaules, ligne médiane, ligne des yeux, oreilles). Ce n'est PAS le visage du moteur : celui-ci ne sait tourner qu'en lacet (±75°).
 * Il sert à lire l'orientation de la tête sous la coiffure.
 */
export interface Flat { readonly ring: P2[]; readonly fill: string; readonly line?: number; readonly open?: boolean }
const SKIN = '#d9b7a1', SHADE = '#c39c86', CLOTH = '#565c72', LINE = '#6d4a3f';

function hull(pts: readonly P2[]): P2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly P2[]): P2[] => { const h: P2[] = []; for (const q of list) { while (h.length >= 2) { const a = h[h.length - 2]!, b = h[h.length - 1]!; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; h.pop(); } h.push(q); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}
const ring = (cy: number, cz: number, rx: number, rz: number, n = 24): V3[] => Array.from({ length: n }, (_, i): V3 => [rx * Math.cos((i / n) * 2 * Math.PI), cy, cz + rz * Math.sin((i / n) * 2 * Math.PI)]);

/**
 * Ce point (écran, profondeur) est-il caché par les épaules ? Il doit être DANS leur silhouette et plus loin qu'elles. Sert au cuir chevelu, peint devant le mannequin.
 */
export function hiddenByShoulders(pose: HeadPose): (p: { x: number; y: number; z: number }) => boolean {
  const cloth = mannequin(pose).find((m) => m.fill === CLOTH);
  if (!cloth) return () => false;
  const R = headMatrix(pose), o = pose.pivot ?? [0, 0.5, 0];
  const centre = apply(R, [-o[0], 1.45 - o[1], -0.03 - o[2]]); const z = screenOf(pose, [centre[0] + o[0], centre[1] + o[1], centre[2] + o[2]]).z - 0.05;
  return (p) => {
    if (p.z >= z) return false;
    let inside = false; const ring = cloth.ring;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i]!, b = ring[j]!; if (a[1] > p.y !== b[1] > p.y && p.x < a[0] + ((p.y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) inside = !inside; }
    return inside;
  };
}

/** Volumes pleins de la tête (crâne, mâchoire), en ellipsoïdes [centre, rayons] — ceux dont le mannequin dessine la silhouette. */
const HEAD_SOLIDS: readonly (readonly [V3, V3])[] = [[[0, 0.47, -0.02], [0.33, 0.47, 0.37]], [[0, 0.72, 0.08], [0.23, 0.27, 0.27]]];
/** Le VISAGE seul (front, yeux, nez, bouche, menton) : la zone que la moitié arrière ne doit jamais recouvrir. */
const FACE: readonly [V3, V3] = [[0, 0.72, 0.17], [0.24, 0.3, 0.2]];
/**
 * La tête passe-t-elle DEVANT ce point (repère du monde, tête déjà tournée) ? Négatif : oui ; positif : non. La valeur est la distance (en rayons) entre la tête et le rayon qui va du point à la caméra :
 * continue, donc la découpe suit exactement la silhouette, sans dents. Une moitié arrière jugée sur sa seule orientation posait sa nappe en travers du visage.
 */
export function headClearance(pose: HeadPose): (p: V3) => number {
  const R = headMatrix(pose), C = cameraMatrix(pose), o = pose.pivot ?? [0, 0.5, 0]; const D = pose.persp;
  // VISAGE VERS NOUS, la moitié arrière ne passe jamais dessus, quelle que soit sa profondeur calculée (retombée à travers la tête, repoussée devant : une plaque unie masquait le visage). Tête de FACE (même menton
  // levé) c'est toute la silhouette de la tête qui est protégée ; TOURNÉE de côté, le visage seul : sur le flanc du crâne la moitié arrière passe bien devant (sinon une fenêtre en amande s'ouvrait en trois-quarts).
  const toward = smooth(apply(C, apply(R, [0, 0, 1]))[2] / 0.3);
  const side = smooth((Math.abs(applyT(R, applyT(C, [0, 0, 1]))[0]) - 0.2) / 0.4);
  return (p) => {
    const local: V3 = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; const q = apply(C, local);
    const ray = applyT(R, applyT(C, D ? [-q[0], -q[1], D - q[2]] : [0, 0, 1])); const h = applyT(R, local);
    /** Distance (en rayons) entre un volume et le rayon qui va du point à la caméra (`line` : la droite entière, c.-à-d. sa silhouette). */
    const miss = ([c, r]: readonly [V3, V3], line: boolean): number => {
      const a = [0, 1, 2].map((i) => (h[i]! + o[i]! - c[i]!) / r[i]!); const d = [0, 1, 2].map((i) => ray[i]! / r[i]!); const m = Math.hypot(...d) || 1;
      const along = -(a[0]! * d[0]! + a[1]! * d[1]! + a[2]! * d[2]!) / m; const t = line ? along : Math.max(0, along);
      return Math.hypot(a[0]! + (t * d[0]!) / m, a[1]! + (t * d[1]!) / m, a[2]! + (t * d[2]!) / m) - 1;
    };
    const whole = toward * (1 - side);
    const skull = Math.min(...HEAD_SOLIDS.map((v) => lerp(miss(v, false), miss(v, true), whole)));
    return toward > 0 ? Math.min(skull, lerp(1, miss(FACE, true), toward)) : skull;
  };
}

const inside = ([x, y]: P2, ring: readonly P2[]): boolean => ring.reduce((odd, a, i) => { const b = ring[(i + 1) % ring.length]!; return a[1] <= y !== b[1] <= y && a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) > x ? !odd : odd; }, false);

export function mannequin(pose: HeadPose): Flat[] {
  const R = headMatrix(pose), o = pose.pivot ?? [0, 0.5, 0];
  const at = (p: V3): P2 => { const r = apply(R, [p[0] - o[0], p[1] - o[1], p[2] - o[2]]); const s = screenOf(pose, [r[0] + o[0], r[1] + o[1], r[2] + o[2]]); return [s.x, s.y]; };
  const M = cameraMatrix(pose); const depth = (p: V3): number => apply(M, apply(R, [p[0] - o[0], p[1] - o[1], p[2] - o[2]]))[2];
  const facing = (n: V3): number => apply(M, apply(R, n))[2];
  const skull: V3[] = [];
  for (let t = 0.02; t <= 0.72; t += 0.05) { const k = Math.sqrt(Math.max(0, 1 - ((t - 0.47) / 0.47) ** 2)); skull.push(...ring(t, -0.02, 0.33 * k, 0.37 * k)); }
  for (const s of [-1, 1]) skull.push([0.25 * s, 0.8, 0.05], [0.15 * s, 0.94, 0.2], [0.29 * s, 0.68, 0.02]);
  skull.push([0, 1.01, 0.29], [0, 0.95, 0.33], [0, 0.6, 0.38]);
  // VU DE DESSOUS (`below` > 0) : les épaules passent derrière la tête tant que le visage n'est pas franchement détourné. Triées sur leur seul centre, elles se peignaient par-dessus la bouche dès que le menton se levait ;
  // or une tête qui se renverse sur son cou passe DEVANT ses épaules.
  const below = facing([0, 1, 0]), ahead = facing([0, 0, 1]);
  const solids: { z: number; flat: Flat }[] = [
    { z: depth([0, 0.5, 0]), flat: { ring: hull(skull.map(at)), fill: SKIN, line: 0.008 } },
    // le NEZ, peint juste sous la tête : de face il disparaît dedans, de profil il dépasse — sans lui la silhouette de profil n'avait plus de visage
    { z: depth([0, 0.5, 0]) - 1e-4, flat: { ring: hull(([[0, 0.6, 0.34], [0, 0.745, 0.43], [0, 0.775, 0.432], [0.05, 0.795, 0.35], [-0.05, 0.795, 0.35], [0, 0.82, 0.36]] as V3[]).map(at)), fill: SKIN, line: 0.007 } },
    // le COU passe derrière le menton tant que le visage nous regarde (menton à peine levé, il se peignait par-dessus la bouche), devant quand on voit la nuque
    { z: depth([0, 0.5, 0]) + (ahead > 0 ? -1e-3 : 1e-3), flat: { ring: hull([...ring(0.72, -0.05, 0.15, 0.15), ...ring(1.25, -0.04, 0.165, 0.165)].map(at)), fill: SHADE, line: 0.008 } },
    { z: below > -0.05 && ahead > -0.5 ? depth([0, 0.5, 0]) - 2e-3 : depth([0, 1.45, -0.03]), flat: { ring: hull([...ring(1.2, -0.03, 0.2, 0.17), ...ring(1.34, -0.03, 0.55, 0.21), ...ring(1.7, -0.02, 0.62, 0.24)].map(at)), fill: CLOTH, line: 0.008 } },
  ];
  // caméra franchement en contre-plongée : le dessous des épaules cacherait toute la tête, le mannequin de construction s'arrête alors au cou
  const out = solids.filter((s) => s.flat.fill !== CLOTH || (pose.elevation ?? 0) > -45).sort((a, b) => a.z - b.z).map((s) => s.flat);
  // caméra sous la tête (le mannequin s'arrête au cou) : on voit la BASE du cou, devant la tête — sans elle la contre-plongée n'était qu'un disque vide
  const under = (pose.elevation ?? 0) <= -45 && ahead > -0.5 && below > 0.6;
  if (under) out.push({ ring: ring(1.25, -0.04, 0.165, 0.165).map(at), fill: SHADE, line: 0.008 });
  // détails : dessinés seulement quand leur face regarde la caméra
  const stroke = (pts: V3[], n: V3, w = 0.007): void => { if (facing(n) > 0.12) out.push({ ring: pts.map(at), fill: 'none', line: w, open: true }); };
  const skin = (t: number, x: number): V3 => [x, t, 0.37 * Math.sqrt(Math.max(0, 1 - (x / 0.33) ** 2 - ((t - 0.55) / 0.62) ** 2)) - 0.0];
  stroke(Array.from({ length: 20 }, (_, i) => skin(0.14 + i * 0.043, 0)), [0, 0, 1], 0.004);
  for (const s of [-1, 1]) {
    stroke([skin(0.58, 0.07 * s), skin(0.545, 0.13 * s), skin(0.57, 0.21 * s)], [0.3 * s, 0, 1], 0.012);
    stroke([skin(0.475, 0.06 * s), skin(0.455, 0.14 * s), skin(0.485, 0.22 * s)], [0.3 * s, 0, 1], 0.007);
    const ear = Array.from({ length: 16 }, (_, i): V3 => { const a = (i / 16) * 2 * Math.PI; return [0.34 * s, 0.63 + 0.12 * Math.sin(a), -0.04 + 0.065 * Math.cos(a)]; });
    if (facing([s, 0, 0]) > 0.05) out.push({ ring: ear.map(at), fill: SKIN, line: 0.007 });
  }
  // nez et bouche ont une face tournée vers le bas : ils restent lisibles par-dessous
  // le trait du nez seulement quand le bout reste DANS la tête : dès qu'il dépasse, la silhouette le dit déjà (sinon deux traits presque confondus)
  if (inside(at([0, 0.76, 0.43]), out.find((m) => m.fill === SKIN && m.ring.length > 8)!.ring)) stroke([skin(0.66, 0), [0, 0.76, 0.43], skin(0.79, 0.03)], [0, 0.35, 0.94], 0.008);
  stroke([skin(0.87, -0.08), skin(0.875, 0), skin(0.87, 0.08)], [0, 0.35, 0.94], 0.01);
  if (below > 0.45 && ahead > -0.5) {   // ANATOMIE VUE DE DESSOUS : bord de la mâchoire jusqu'au menton, puis (visage de face seulement : de profil, un gribouillis) dessous du nez et narines
    const jaw: V3[] = [[0.29, 0.68, 0.02], [0.25, 0.8, 0.05], [0.19, 0.89, 0.14], [0.11, 0.97, 0.25], [0, 1.0, 0.29]];
    stroke([...jaw, ...[...jaw].reverse().slice(1).map(([x, t, z]): V3 => [-x, t, z])], [0, 1, 0], 0.008);
    if (ahead > 0.2) stroke([[-0.055, 0.79, 0.36], [0, 0.765, 0.43], [0.055, 0.79, 0.36]], [0, 1, 0], 0.006);
    if (ahead > 0.2) for (const s of [-1, 1]) stroke([[0.012 * s, 0.785, 0.395], [0.036 * s, 0.792, 0.372]], [0, 1, 0], 0.014);
  }
  return out;
}
export const MANNEQUIN_LINE = LINE;
