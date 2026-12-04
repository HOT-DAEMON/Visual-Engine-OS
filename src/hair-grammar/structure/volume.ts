import { DEFAULT_HEAD, aimOnShell, facing, landmarks, project, sectionAt, type View } from '../head';
import type { ReprAnchor } from '../repr/types';
import { v3, type V3 } from '../vec';
import { deduced, unknown, type Prop } from './state';
import type { Pt, RefPose, VolumeSamples } from './types';
import type { HeadPose } from './quat';
import { projectPose, qRotate } from './quat';

/**
 * DÉDUCTION 3D, étage « reconstruction » (docs/HAIR-EXTRACTION-METHOD.md, règle 4 et 5). Une référence est une vue unique : le volume n'y est JAMAIS observé. Deux déductions, chacune avec ses hypothèses NOMMÉES :
 *  1. la POSE de la référence, ajustée sur la distance œil proche → contour lointain du visage (`faceContourU` du profil) avec la tête par défaut de la grammaire (mêmes proportions que le moteur) ;
 *  2. la POSITION 3D des points d'un trait par lancer de rayon sur la coque du crâne gonflée du décollement `lift` — INCONNU, donc on le BORNE (`LIFT`) et on garde l'incertitude (`spread`) au lieu de choisir une valeur.
 * Un trait que le rayon manque (retombée libre hors de la coque : longs, tresses, touffes) n'a PAS de profondeur : `unknown`, jamais une profondeur inventée.
 */
export const H0 = DEFAULT_HEAD;
/** Décollement plausible d'un cheveu posé sur le crâne (H) : 0,01 (collé) à 0,12 (volume d'un afro ou d'un dôme). Hypothèse, pas une mesure. */
export const LIFT: readonly [number, number] = [0.01, 0.12];
const LIFT_MID = (LIFT[0] + LIFT[1]) / 2;
/** Au moins cette part des points doit toucher la coque pour qu'on déduise un volume ; en dessous, `unknown`. */
export const MIN_HIT = 0.8;

const NEAR_EYE = (anchor: ReprAnchor): V3 => { const lm = landmarks(H0); return anchor.eye === 'imageRight' ? lm.eyeR : lm.eyeL; };

/** Demi-largeur de la silhouette du crâne au niveau y sous un lacet donné : x projeté du bord lointain et du bord proche (section elliptique de demi-axes a, b, centre zc). */
export function silhouetteAt(yawDeg: number, y: number): { readonly l: number; readonly r: number } | null {
  if (y < -H0.ry || y > H0.chinY) return null;
  const s = sectionAt(H0, y); const a = (yawDeg * Math.PI) / 180; const c = s.zc * Math.sin(a); const w = Math.sqrt((s.a * Math.cos(a)) ** 2 + (s.b * Math.sin(a)) ** 2);
  return { l: c - w, r: c + w };
}

/** Pose de la référence : lacet ajusté par pas de 0,5° ; tangage et roulis INCONNUS (assumés nuls, dit dans leur raison). Le visage de face (`anchor.pose === 'frontal'`) ne s'ajuste pas : 0° est déclaré par l'ancre. */
export function deduceRefPose(anchor: ReprAnchor, contourU: number): { pose: RefPose; view: View; hScale: number } {
  const assume = ['tête = tête par défaut de la grammaire (mêmes proportions que le moteur : l\'écart de proportion de la référence n\'est pas modélisé)', 'tangage = 0 et roulis = 0 (tête verticale dans l\'image, comme `RefMap` le suppose)'];
  const lmk = landmarks(H0); const eye = NEAR_EYE(anchor); const sign = anchor.eye === 'imageRight' ? -1 : 1; const U = Math.abs(contourU);
  let best = { yaw: 0, gap: Infinity };
  if (anchor.pose === 'frontal') best = { yaw: 0, gap: Infinity };
  const eyeY = H0.eyeY;
  const D = (yaw: number): number => { const sil = silhouetteAt(yaw, eyeY); if (!sil) return NaN; const a = (yaw * Math.PI) / 180; const xe = eye.x * Math.cos(a) + eye.z * Math.sin(a); return anchor.eye === 'imageRight' ? xe - sil.l : sil.r - xe; };
  if (anchor.pose !== 'frontal') for (let a = 0; a <= 75; a += 0.5) { const y = sign * a; const g = D(y) - U; if (Math.abs(g) < Math.abs(best.gap)) best = { yaw: y, gap: g }; }
  else best = { yaw: 0, gap: D(0) - U };
  const hs = anchor.pose === 'frontal' ? Math.min(1.4, Math.max(0.6, U / Math.max(1e-6, D(0)))) : 1;
  const conf = anchor.pose === 'frontal' ? 0.6 : Math.max(0, 1 - Math.abs(best.gap) / Math.max(1e-6, 0.08)) * 0.7;   // de face : 0° est DÉCLARÉ par l'ancre, l'écart de largeur est absorbé par l'échelle horizontale
  const a = (best.yaw * Math.PI) / 180; const xe = eye.x * Math.cos(a) + eye.z * Math.sin(a);
  const view: View = { yaw: best.yaw, pitch: 0, s: 1, tx: -xe, ty: -eye.y };
  const axisProj = project(view, v3(0, lmk.eyeR.y, lmk.noseBase.z));
  const basis = anchor.pose === 'frontal' ? `pose de face déclarée par l'ancre ; écart de largeur œil→contour ${best.gap.toFixed(3)} H` : `lacet ajusté sur la distance œil proche → contour lointain (${U.toFixed(3)} H) ; écart résiduel ${best.gap.toFixed(3)} H`;
  const pose: RefPose = {
    yawDeg: deduced(best.yaw, anchor.pose === 'frontal' ? Math.min(conf, 0.7) : conf, basis, assume),
    pitchDeg: unknown('une vue unique ne donne pas le tangage (assumé 0 pour les déductions 3D)'),
    rollDeg: unknown('une vue unique ne donne pas le roulis (assumé 0 pour les déductions 3D)'),
    axisU: deduced(axisProj.x * hs, Math.min(conf, 0.7), 'axe médian du visage projeté avec la tête par défaut au lacet déduit', assume),
    head: 'default-head',
  };
  return { pose, view, hScale: hs };
}

/** Point 3D de la coque gonflée de `lift` à (élévation, azimut) en degrés : l'inverse de la lecture de `aimOnShell`. */
export function shellPoint(el: number, az: number, lift: number): V3 {
  const e = (el * Math.PI) / 180; const a = (az * Math.PI) / 180; const rx = H0.rx + lift; const ry = H0.ry + lift; const rz = H0.rz + lift;
  return v3(rx * Math.cos(e) * Math.sin(a), -ry * Math.sin(e), H0.cz + rz * Math.cos(e) * Math.cos(a));
}

/** Profondeur déduite d'une polyligne (repère de tête (u, v) = repère image de la vue de référence). `unknown` si trop de points manquent la coque. */
export function deduceVolume(pts: readonly Pt[], view: View, poseConf: number, hScale = 1): Prop<VolumeSamples> {
  const out: (V3 | null)[] = []; const spread: (number | null)[] = []; let hit = 0;
  for (const [u0, v] of pts) {
    const u = u0 / hScale;   // tête de face plus étroite que la tête par défaut : on élargit la référence à la tête par défaut avant le rayon
    const m = aimOnShell(H0, view, u, v, LIFT_MID); const lo = aimOnShell(H0, view, u, v, LIFT[0]); const hi = aimOnShell(H0, view, u, v, LIFT[1]);
    if (!m || !lo || !hi) { out.push(null); spread.push(null); continue; }
    const p = shellPoint(m.el, m.az, LIFT_MID); const a = shellPoint(lo.el, lo.az, LIFT[0]); const b = shellPoint(hi.el, hi.az, LIFT[1]);
    out.push(p); spread.push(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / 2); hit++;
  }
  const frac = hit / Math.max(1, pts.length);
  if (frac < MIN_HIT) return unknown(`${hit}/${pts.length} points seulement touchent la coque : retombée libre hors du crâne, profondeur non déterminable`, 'volume');
  const finite = spread.filter((x): x is number => x !== null).sort((x, y) => x - y); const med = finite[finite.length >> 1] ?? 0;
  const conf = 0.8 * Math.max(0, 1 - med / 0.12) * Math.min(1, poseConf / 0.5 + 0.2) * frac;
  return deduced({ points: out, spread, lift: LIFT, liftMid: LIFT_MID, hit }, conf, `rayon caméra → coque du crâne gonflée de ${LIFT[0]}–${LIFT[1]} H (médiane d'incertitude ${med.toFixed(3)} H)`,
    [`décollement inconnu, borné à [${LIFT[0]}, ${LIFT[1]}] H (milieu ${LIFT_MID})`, 'le trait est posé SUR la coque côté caméra (un trait devant le visage peut en être détaché)', 'pose de la référence déduite (lacet) ; tangage = roulis = 0', 'tête par défaut de la grammaire' + (hScale !== 1 ? ` mise à l'échelle horizontale ×${hScale.toFixed(2)} (largeur de visage mesurée)` : '')], 'volume');
}

export interface ProjectedStrand { readonly pts: readonly ({ readonly x: number; readonly y: number; readonly d: number; readonly visible: boolean } | null)[]; readonly visibleFrac: number }
/**
 * Projette les points 3D déduits d'une mèche sous une pose quelconque (quaternion, ±360° sans perte) : la mèche TOURNE avec la tête selon sa géométrie spatiale, elle n'est pas une image qu'on fait pivoter.
 * `visible` = tourné vers la caméra (normale de la coque, `head.facing`). Les points sans profondeur (`null`) restent `null` : on ne les projette pas.
 */
export function projectVolume(vol: VolumeSamples, pose: HeadPose, view: { s: number; tx: number; ty: number }): ProjectedStrand {
  const pts = vol.points.map((p) => { if (!p) return null; const r = projectPose(pose, view, p); const n = qRotate(pose.q, v3((p.x) / (H0.rx * H0.rx), p.y / (H0.ry * H0.ry), (p.z - H0.cz) / (H0.rz * H0.rz))); return { ...r, visible: n.z > 0 }; });
  const vis = pts.filter((q) => q?.visible).length; return { pts, visibleFrac: vis / Math.max(1, pts.length) };
}
export { facing };
