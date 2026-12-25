import type { LightModel } from '../../relief/model';
import type { HeadTurnSpec, V3, View } from '../types';
import { noseVolume } from './mesh';
import { lightInHead } from './light';

/**
 * OMBRE DESSINÉE du nez (`docs/NOSE-CEL-SHADOW.md`), styles à aplats : sous le tiers moyen, le ton n'est plus calculé pixel par pixel (ombre propre,
 * cœur, rebond, plis : des petites taches qui salissent) mais posé comme le ferait un animateur : UNE forme nette, bornée par une courbe continue
 * sous la pointe et les ailes, un seul ton. La courbe est en 3D : elle suit les rotations ; elle s'incline selon le côté de la lumière.
 */
export interface NoseCel {
  /** Le point est-il dessiné par ce module ? Tout le bas du nez ; plus haut, le seul côté ÉCLAIRÉ (le côté à l'ombre garde l'aplat du flanc du dos). */ covers(p: V3): boolean;
  /** Part éclairée 0 … 1 (bord net, anticrénelé) du nez au point `p`. */ lit(p: V3): number;
  /** Ombre portée 0 … 1 du nez sur le visage : un croissant net sous la base, décalé à l'opposé de la lumière, profond selon `volume.shadow`. */ cast(p: V3): number;
}
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Demi-largeur (U) du bord : assez pour l'anticrénelage, pas un dégradé. */
const EDGE = 0.0009;
/** Part de la demi-hauteur d'aile dont la limite suit `alarRim`. */
const ARC_FOLLOW = 0.45;

export function noseCel(spec: HeadTurnSpec, view: View, L: LightModel): NoseCel | null {
  if (!spec.nose.regions?.volume || L.style === 'soft' || spec.nose.regions.volume.v.material.shading === 'computed') return null;
  const A = noseVolume(spec).field.anchors, T = A.tip, [a, b] = [A.wings[0]!, A.wings[1]!];
  const l = lightInHead(view, L.dir), side = l.x >= 0 ? 1 : -1;
  const arc = ARC_FOLLOW * spec.nose.regions.volume.v.alarRim;   // le rebord arqué (+) fait remonter la limite sous l'aile : l'aplat montre l'arc
  // points de passage de la limite, de gauche à droite : dehors des ailes (haut), creux de l'aile, raccord, SOUS la pointe (le plus bas), puis en miroir
  const pts: [number, number][] = [
    [a.c.x - a.ex, a.c.y + 0.15 * a.ey], [a.c.x, a.c.y + (0.5 - arc) * a.ey], [T.x - A.tipHalf, T.y + 0.42 * A.tipRy], [T.x, T.y + 0.66 * A.tipRy],
    [T.x + A.tipHalf, T.y + 0.42 * A.tipRy], [b.c.x, b.c.y + (0.5 - arc) * b.ey], [b.c.x + b.ex, b.c.y + 0.15 * b.ey],
  ];
  const edge = (x: number): number => {
    let i = 0; while (i < pts.length - 2 && x > pts[i + 1]![0]) i++;
    const [x0, y0] = pts[i]!, [x1, y1] = pts[i + 1]!, t = smooth(x0, x1, x);
    return y0 + (y1 - y0) * t + 0.16 * l.x * (x - T.x);   // inclinaison : l'ombre monte du côté opposé à la lumière
  };
  // croissant porté sur la lèvre : largeur des ailes, profondeur de `volume.shadow`, pointe de la courbe du côté opposé à la lumière
  const depth = 0.03 * spec.nose.regions.volume.v.shadow, baseY = spec.nose.baseY, half = 0.5 * (b.c.x + b.ex - (a.c.x - a.ex)) * 0.92, mid = T.x - side * 0.22 * half;
  return {
    cast: (p) => {
      const u = (p.x - mid) / half, v = p.y - baseY;
      if (depth <= 0 || Math.abs(u) >= 1 || v < -0.012 * (1 - u * u) || v > depth) return 0;   // pointes effilées aux deux bouts
      return 1 - smooth(-EDGE, EDGE, v - depth * (1 - u * u) * (1 - 0.3 * u * side));
    },
    covers: (p) => p.y >= Math.min(T.y - 0.9 * A.tipRy, (side > 0 ? a : b).c.y - 1.05 * (side > 0 ? a : b).ey) || (p.y >= T.y - 3.2 * A.tipRy && (p.x - T.x) * side > 0),
    lit: (p) => {
      const under = smooth(-EDGE, EDGE, p.y - edge(p.x));                                  // dessous du nez
      // flanc opposé à la lumière : l'aile passe dans l'ombre, bordée par la RONDEUR de la pointe (arc), jamais par une droite
      const q = Math.hypot((p.x - T.x) / (1.3 * A.tipHalf), (p.y - T.y) / (1.3 * A.tipRy)), w = side > 0 ? a : b;
      const away = -(p.x - T.x) * side > 0 ? smooth(-0.05, 0.05, q - 1) * smooth(-EDGE, EDGE, p.y - (w.c.y - 1.05 * w.ey + 0.7 * w.ey * ((p.x - w.c.x) / w.ex) ** 2)) : 0;
      return 1 - Math.max(under, away);
    },
  };
}
