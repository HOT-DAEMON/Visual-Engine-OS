import type { NeckAnchor } from '../types';
import { vol } from './mk';
import type { Trunk } from './trunk';
import type { Volume } from './types';
import { add3, cross3, dot3, mul3, norm3, p3, sub3, type P3 } from './vec3';

/** COU 3D : ellipse par hauteur, portée par la colonne cervicale (lordose). Le cou s'évase vers le tronc ; les muscles du cou lisent `point` comme ceux du tronc lisent `trunk.point`. */
export interface Neck { readonly point: (y: number, psi: number, lift?: number) => { p: P3; n: P3 }; readonly envelope: Volume; readonly top: number }
export function makeNeck(tr: Trunk, a: NeckAnchor, male: number, lean = 0, forward = 0, topFlat = 0): Neck {
  const bh = a.baseHalf, top = a.chinY - 0.12 * a.h, span = a.baseY - top;
  const sm = (u: number): number => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
  const X = (y: number): number => bh * (0.8 + 0.2 * sm((y - top) / span));
  const zc0 = (y: number): number => tr.spine.z(y) + 0.28 * bh;
  // Itération 16, `torso.neckLean` (0 = inchangé) : l'axe du cou, au plus haut, est ramené sous le pivot de la tête 3D (z = 0 : le bloc de cou de la tête est centré sur son pivot). Le décalage est nul à la base (raccord au tronc
  // inchangé) et plein au sommet ; `lean` = 1 amène l'axe du haut du cou exactement à z = 0. Mesuré sur adultMale : le haut du cou était à z ≈ +52 (≈ 0,13 h derrière le pivot, penché vers l'arrière en montant).
  const zTop = zc0(top);
  // Itération 17, `torso.neckForward` (h, 0 = inchangé) : le haut du cou est déplacé de `forward × h` vers l'ARRIÈRE du corps (z décroissant ; z > 0 = avant, `build.ts` : creux sternal +82, sacrum −154 ; itération 18 : le libellé d'origine « vers le visage » était faux, le nom `neckForward` est conservé) ; `neckLean` soustrait lui aussi de z. Nul à la base, plein au sommet, même lissage que `neckLean`.
  // Mesuré (ear-shoulder-numbers) : l'acromion est devant le porion de 0,01 h (baby) à 0,13 h (elderMale) ; la ligne de plomb de référence les aligne. La tête est décalée d'autant par `headForwardShiftX` (head-back.ts).
  const zc = (y: number): number => zc0(y) - (lean * zTop + forward * a.h) * (1 - sm((y - top) / span));
  const raw = (y: number, psi: number): P3 => p3(X(y) * Math.sin(psi), y, zc(y) + 0.9 * X(y) * Math.cos(psi));
  const point = (y: number, psi: number, lift = 0): { p: P3; n: P3 } => {
    const e = 0.004 * a.h, P = raw(y, psi);
    let n = norm3(cross3(sub3(raw(y + e, psi), raw(y - e, psi)), sub3(raw(y, psi + 0.01), raw(y, psi - 0.01))));
    if (dot3(n, sub3(P, p3(0, y, zc(y)))) < 0) n = mul3(n, -1);
    return { p: add3(P, mul3(n, lift)), n };
  };
  const ys = [top, top + 0.35 * span, top + 0.7 * span, a.baseY + 0.04 * a.h];
  const env0 = vol({ id: 'neck', name: 'cou (colonne cervicale)', group: 'neck', kind: 'skin', level: 0, layer: 0 }, ys.map((y) => ({ c: p3(0, y, zc(y)), a: X(y), b: 0.9 * X(y), hint: p3(0, 0, 1) })));
  // Itération 19, `torso.neckTopFlat` (0 = inchangé) : `loft` oriente chaque anneau perpendiculairement à la tangente de l'axe. L'axe du cou (lordose cervicale, bosse gaussienne de `spine.z`) n'est pas vertical : composante z de la tangente du premier anneau |t.z| = 0,066, soit 3,8° (adultMale, hôte 11, `neckLean` 1 ; première version de ce commentaire : « 17 à 22° », estimation fausse tirée de la pente de la bosse, corrigée par `tests/body-19.test.ts`).
  // Le tube du cou est ouvert : de dos ou à 135° on voit l'INTÉRIEUR du mur avant, le mur arrière ne commençant que 19 px d'hôte plus bas dans la colonne du G-buffer (adultMale, hôte 3 ; ce chiffre et les 3,8° ci-dessus ne sont pas réconciliés : le bord arrière dépend aussi de l'espacement des anneaux). Bande violette de 25 px à l'image (110, 72, 86 contre 161, 91, 74 pour la peau), normale vue de signe inversé (scripts/body-19/neck-column.ts, `neckInterior`).
  // Le sommet du cou est coupé à l'horizontale par la tête : les anneaux du haut sont ramenés vers le repère horizontal (t = vers le bas, u = −x, w = +z), poids `topFlat` au sommet, nul au-delà de 30 % de la longueur du cou (lissé).
  const flat = (st: Volume['stations']): Volume['stations'] => st.map((q) => {
    const k = Math.min(1, Math.max(0, topFlat)) * (1 - sm((q.c.y - top) / (0.3 * span)));
    if (k <= 0) return q;
    const t = norm3(add3(mul3(q.t, 1 - k), mul3(p3(0, 1, 0), k))), um = add3(mul3(q.u, 1 - k), mul3(p3(-1, 0, 0), k)), u = norm3(sub3(um, mul3(t, dot3(um, t)))), w0 = cross3(t, u), w = dot3(w0, p3(0, 0, 1)) < 0 ? mul3(w0, -1) : w0;
    return { ...q, t, u, w };
  });
  const envelope: Volume = topFlat > 0 ? { ...env0, stations: flat(env0.stations) } : env0;
  void male;
  return { point, envelope, top };
}
