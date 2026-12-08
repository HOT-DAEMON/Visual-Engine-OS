import { darken, lightenKeepHue } from '../../core/color';
import { el, urlRef } from '../../core/svg';
import { cheekJoinOf, effectiveLowerLid, ringOf, type Frame, type OpeningGeometry } from '../../geometry/eye';
import { halfVectorXY, type LightVector } from '../../lighting/light';
import { gradientStop as stop } from '../../materials';
import type { EyeSpec } from '../../schema';
import { hasCastShadow, isFlat } from './flat-finish';
import { smoothClosed } from './helpers';
import { SKIN_LIGHT_CHROMA_CAP, softStops } from './soft-falloff';
import { renderOrbit } from './orbit-render';

/**
 * EYE-02E / enveloppe cutanée périoculaire (passe 29). Géométrie : geometry/eye/periocular.ts. Dessinée SOUS l'œil (la sclère et l'iris la recouvrent) : c'est de la peau autour de l'ouverture.
 *   anneau orbitaire : creux sombre au ras des paupières + rebord clair décalé vers la lumière (`volume`, étalé par `transition`) ;
 *   raccord à la joue : couches translucides sous le bord libre inférieur (ombre du sillon, plus sombre près du bord) + ellipse claire de bombement de joue.
 * Fini `flat` : aucun dégradé ; le raccord devient un aplat d'ombre à bord dur (comme l'ombre de pli du fini cel), seulement si l'ombre portée est active.
 * `periocular: null` : aucun octet de plus.
 */
export interface PeriocularRender { readonly defs: string[]; readonly under: string[] }
export const CHEEK_LAYER_ALPHA = 0.045;   // opacité d'une couche d'ombre ; RING_LAYERS (10) couches cumulées = 0,45 × `shadow` près du bord

export function renderPeriocular(eye: EyeSpec, g: OpeningGeometry, L: LightVector, skin: string, id: string, frames?: { readonly upper: (t: number) => Frame; readonly lower: (t: number) => Frame }): PeriocularRender {
  const defs: string[] = []; const under: string[] = []; const p = eye.periocular;
  if (!p || p.visibility <= 0.005) return { defs, under };
  const flat = isFlat(eye); const vis = p.visibility; const shade = darken(skin, 0.45); const tone = lightenKeepHue(skin, 0.6, SKIN_LIGHT_CHROMA_CAP); const glow = lightenKeepHue(skin, 0.85, SKIN_LIGHT_CHROMA_CAP);   // passe 33 : teinte de la peau conservée
  if (!flat && p.volume > 0.005 && p.orbit) { const ob = renderOrbit(eye, g, L, skin, id, { creaseHeight: eye.lids.crease.height, bulge: effectiveLowerLid(eye, g, frames)?.bulgeHeight ?? 0, frames }); defs.push(...ob.defs); under.push(...ob.under); }   // passe 30 : orbite anatomique, REMPLACE l'ellipse douce
  else if (!flat && p.volume > 0.005) {
    const r = ringOf(g, p); const half = halfVectorXY(L); const t = p.transition;
    defs.push(
      el('radialGradient', { id: `${id}-orbit-hollow` }, [stop(0.46, shade, 0), stop(0.6, shade, 0.3 * p.volume * vis), stop(0.8 + 0.14 * t, shade, 0)]),
      el('radialGradient', { id: `${id}-orbit-rim` }, [stop(0.64, tone, 0), stop(0.84, tone, 0.14 * p.volume * vis), stop(1, tone, 0)]),
    );
    under.push(
      el('ellipse', { id: `${id}-orbit`, cx: r.cx, cy: r.cy, rx: r.rx, ry: r.ry, fill: urlRef(`${id}-orbit-hollow`) }),
      el('ellipse', { cx: r.cx + half.x * r.rx * 0.14, cy: r.cy + half.y * r.ry * 0.14, rx: r.rx, ry: r.ry, fill: urlRef(`${id}-orbit-rim`) }),
    );
  }
  if (p.cheekJoin) {
    const bulge = effectiveLowerLid(eye, g, frames)?.bulgeHeight ?? 0;
    const cj = cheekJoinOf(g, p, bulge, frames);
    if (cj) {
      const back = (line: readonly { x: number; y: number }[]): string => smoothClosed([...cj.inner, ...[...line].reverse()]);
      if (flat) { if (hasCastShadow(eye) && p.cheekJoin.shadow > 0.005) under.push(el('path', { id: `${id}-cheek-join`, d: back(cj.layers[1]!), fill: darken(skin, 0.3), 'fill-opacity': +(0.3 * p.cheekJoin.shadow * vis).toFixed(3) })); }
      else {
        if (p.cheekJoin.shadow > 0.005) cj.layers.forEach((line, k) => under.push(el('path', { ...(k === 0 ? { id: `${id}-cheek-join` } : {}), d: back(line), fill: shade, 'fill-opacity': +(CHEEK_LAYER_ALPHA * p.cheekJoin!.shadow * vis).toFixed(3) })));
        if (cj.lift) {
          defs.push(el('radialGradient', { id: `${id}-cheek-lift` }, softStops(glow, 0.75 * p.cheekJoin.lift * vis)));   // passe 33 : profil doux
          under.push(el('ellipse', { id: `${id}-cheek-lift-el`, cx: cj.lift.cx, cy: cj.lift.cy, rx: cj.lift.rx, ry: cj.lift.ry, fill: urlRef(`${id}-cheek-lift`) }));
        }
      }
    }
  }
  return { defs, under };
}
