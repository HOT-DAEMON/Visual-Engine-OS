import { darken, lightenKeepHue } from '../../core/color';
import { el, num, urlRef } from '../../core/svg';
import { orbitOf, type MarginCtx, type OpeningGeometry, type OrbitZone } from '../../geometry/eye';
import { halfVectorXY, type LightVector } from '../../lighting/light';
import { SKIN_LIGHT_CHROMA_CAP, softStops } from './soft-falloff';
import type { EyeSpec } from '../../schema';
import { renderMargin } from './orbit-margin-render';

/**
 * EYE-02 orbite ANATOMIQUE (passe 30) : remplace l'ellipse douce de la passe 29. Géométrie : geometry/eye/orbit.ts. Dessinée SOUS l'œil ; aucun filtre, uniquement des dégradés radiaux (donc inerte en fini `flat`, signalé par la vérification).
 *   `brow` règle l'ombre sous l'arcade, la paroi médiale et le rebord clair ; `malar` la gouttière lacrymale et le reflet de la pommette ; `volume` × `visibility` = gain ; `transition` = étalement des zones.
 *   Les zones claires glissent vers la source de lumière (vecteur de demi-angle, comme l'ancien rebord).
 */
/** Opacité de chaque zone à poids 1 et gain nominal (`volume` 0,5 × `visibility` 1 × 2) ; source UNIQUE du rendu et de la vérification. */
export const ORBIT_ALPHA = { brow: 0.45, medial: 0.34, rim: 0.35, trough: 0.34, malar: 0.34 } as const;
export const orbitAlphas = (p: NonNullable<EyeSpec['periocular']>): Record<keyof typeof ORBIT_ALPHA, number> => {
  const o = p.orbit; const gain = 2 * p.volume * p.visibility; if (!o) return { brow: 0, medial: 0, rim: 0, trough: 0, malar: 0 };
  return { brow: ORBIT_ALPHA.brow * o.brow * gain, medial: ORBIT_ALPHA.medial * o.brow * gain, rim: ORBIT_ALPHA.rim * o.brow * gain, trough: ORBIT_ALPHA.trough * o.malar * gain, malar: ORBIT_ALPHA.malar * o.malar * gain };
};
export function renderOrbit(eye: EyeSpec, g: OpeningGeometry, L: LightVector, skin: string, id: string, margin: MarginCtx): { readonly defs: string[]; readonly under: string[] } {
  const p = eye.periocular!; const defs: string[] = []; const under: string[] = [];
  const a = orbitAlphas(p); const shade = darken(skin, 0.45); const tone = lightenKeepHue(skin, 0.6, SKIN_LIGHT_CHROMA_CAP); const glow = lightenKeepHue(skin, 0.85, SKIN_LIGHT_CHROMA_CAP);   // passe 33 : les zones claires gardent la teinte de la peau (le mélange vers le blanc les désaturait : tache blanchâtre)
  const geo = orbitOf(g, p); const half = halfVectorXY(L);
  const put = (name: string, z: OrbitZone, color: string, alpha: number, light = false): void => {
    if (alpha < 0.004) return;
    const cx = z.cx + (light ? half.x * z.rx * 0.18 : 0); const cy = z.cy + (light ? half.y * z.ry * 0.18 : 0);
    defs.push(el('radialGradient', { id: `${id}-orb-${name}-g` }, softStops(color, alpha)));   // passe 33 : profil en cosinus (pente nulle au bord), plus de coude
    under.push(el('ellipse', { id: `${id}-orb-${name}`, cx: num(cx), cy: num(cy), rx: num(z.rx), ry: num(z.ry), transform: `rotate(${num(z.rot)} ${num(cx)} ${num(cy)})`, fill: urlRef(`${id}-orb-${name}-g`) }));
  };
  put('brow', geo.brow, shade, a.brow);
  put('medial', geo.medial, shade, a.medial);
  put('rim', geo.rim, tone, a.rim, true);
  put('trough', geo.trough, shade, a.trough);
  put('malar', geo.malar, glow, a.malar, true);
  if ((p.orbit?.margin ?? 0) > 0) { const m = renderMargin(eye, g, L, skin, id, margin); defs.push(...m.defs); under.push(...m.under); }   // passe 31 : biseau osseux continu, par-dessus les zones douces
  return { defs, under };
}
