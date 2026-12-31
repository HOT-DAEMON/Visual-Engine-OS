import { darken, lighten, mix } from '../../core/color';
import { num, el } from '../../core/svg';
import type { FaceLandmarks } from '../../face';
import type { FaceParams } from '../../schema';
import type { ResolvedAppearance } from '../../appearance';
import { direction2D, type LightVector } from '../../lighting/light';
import { intensityFor } from '../../lighting/rig';

/** Contour des deux lèvres du tracé classique : source UNIQUE pour la bouche et pour le détourage de la complexion. */
export function lipShape(p: FaceParams, lm: FaceLandmarks) {
  const m = p.mouth, mw = lm.lips.half * 2, H = lm.H, cy = lm.mouthY, cornerY = lm.lips.cornerY, oh = lm.lips.openH;
  const L = { x: -mw / 2, y: cornerY }, R = { x: mw / 2, y: cornerY };
  const f = (x: number, y: number): string => `${num(x)} ${num(y)}`;
  // Ligne de fermeture : de gauche à droite, déportée vers le bas de `off` au centre.
  const sag = cy + m.curve * 0.006 * H;
  const rima = (off: number): string => `C${f(-mw * 0.2, sag + off / 0.75)} ${f(mw * 0.2, sag + off / 0.75)} ${f(R.x, R.y)}`;
  const rimaBack = (off: number): string => `C${f(mw * 0.2, sag + off / 0.75)} ${f(-mw * 0.2, sag + off / 0.75)} ${f(L.x, L.y)}`;
  const ul = lm.lips.upperH, ll = lm.lips.lowerH, bow = { x: mw * 0.13, y: cy - ul }, dip = { x: 0, y: cy - ul * 0.6 };
  const lowerD = `M${f(L.x, L.y)}${rima(oh)}C${f(R.x - mw * 0.1, R.y + oh + ll * 0.9)} ${f(mw * 0.3, cy + oh + ll)} ${f(0, cy + oh + ll)}C${f(-mw * 0.3, cy + oh + ll)} ${f(L.x + mw * 0.1, L.y + oh + ll * 0.9)} ${f(L.x, L.y)}Z`;
  const upperD = `M${f(L.x, L.y)}C${f(L.x + mw * 0.12, L.y - ul * 0.1)} ${f(-bow.x - mw * 0.1, bow.y)} ${f(-bow.x, bow.y)}C${f(-bow.x + mw * 0.06, bow.y)} ${f(-0.06 * mw, dip.y)} ${f(0, dip.y)}C${f(0.06 * mw, dip.y)} ${f(bow.x - mw * 0.06, bow.y)} ${f(bow.x, bow.y)}C${f(bow.x + mw * 0.1, bow.y)} ${f(R.x - mw * 0.12, R.y - ul * 0.1)} ${f(R.x, R.y)}${rimaBack(0)}Z`;
  return { mw, L, R, oh, rima, rimaBack, lowerD, upperD };
}

/**
 * Bouche : lèvre supérieure (arc de Cupidon), lèvre inférieure, intérieur sombre + dents si ouverte.
 * `curve` déplace les commissures (sourire ↑ / moue ↓) ; `open` écarte la lèvre inférieure.
 */
export function renderMouth(p: FaceParams, lm: FaceLandmarks, skin: string, ra?: ResolvedAppearance, light?: LightVector): string[] {
  const m = p.mouth;
  // Largeur lue dans les repères (bornée par le contour, étirée à l'ouverture) : source unique partagée avec la moustache et la barbe.
  const { mw, L, oh, rima, rimaBack, lowerD, upperD } = lipShape(p, lm);
  const H = lm.H;
  const cy = lm.mouthY;
  const cornerY = lm.lips.cornerY;
  const lipColor = m.color ?? mix(skin, '#b8323f', 0.5);
  const f = (x: number, y: number): string => `${num(x)} ${num(y)}`;
  const ll = lm.lips.lowerH;
  const out: string[] = [];

  if (oh > 0.004 * H) {
    out.push(el('path', { d: `M${f(L.x, L.y)}${rima(0)}${rimaBack(oh)}Z`, fill: '#3a1218' }));
    out.push(el('path', { d: `M${f(L.x, L.y)}${rima(0)}${rimaBack(oh * 0.4)}Z`, fill: '#f3eee4' }));
  }
  // Lèvre inférieure : bord haut = ligne de fermeture (descendue de `oh`), bord bas arrondi.
  out.push(el('path', { d: lowerD, fill: lipColor }));
  // Reflet de la lèvre inférieure : décalé vers la lumière (couleur de la lumière de la peau quand l'apparence est fournie), force ∝ intensité.
  const dir = light ? direction2D(light) : { x: 0, y: -1 };
  const I = light ? intensityFor(light, 'lips') : 1;
  out.push(el('ellipse', { cx: dir.x * mw * 0.1, cy: cy + oh + ll * (0.55 + 0.1 * dir.y), rx: mw * 0.14, ry: ll * 0.16, fill: ra ? mix(lipColor, ra.light, 0.7) : lighten(lipColor, 0.45), opacity: 0.38 * I }));
  // Commissures : légère ombre de chaque coin (la bouche s'enfonce dans la joue), un peu plus forte du côté opposé à la lumière.
  if (ra) for (const s of [-1, 1] as const) out.push(el('ellipse', { cx: s * (mw / 2 + 0.012 * lm.W), cy: cornerY, rx: 0.014 * lm.W, ry: 0.011 * lm.H, fill: ra.shadow, opacity: 0.22 + 0.12 * (s * dir.x < 0 ? 1 : 0) }));
  // Lèvre supérieure : arc de Cupidon puis retour le long de la ligne de fermeture.
  out.push(el('path', { d: upperD, fill: darken(lipColor, 0.08) }));
  out.push(el('path', { d: `M${f(L.x, L.y)}${rima(0)}`, fill: 'none', stroke: darken(lipColor, 0.55), 'stroke-width': mw * 0.012, 'stroke-linecap': 'round' }));
  return out;
}
