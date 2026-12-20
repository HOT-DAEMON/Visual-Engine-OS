import { mix } from '../../../../core/color';
import type { Vec } from '../../../../geometry/eye/primitives';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import type { MouthGeo } from '../../../../face/mouth';
import { resolveVis, type MouthExt } from '../../../../face/mouth/ext';
import { gradientStop as stop } from '../../../../materials';
import { lineD } from '../../soft';
import { blobEl, type StructureCtx } from '../kit';

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** Ce que la lumière de scène fait à la cavité : composantes normalisées (voir docs/MOUTH-ENGINE-LIGHT.md). */
export interface CavityLightFactors { readonly top: number; readonly bottom: number; readonly side: number; readonly grazing: number; readonly r: number; readonly rim: number }
export function cavityLightFactors(c: StructureCtx): CavityLightFactors {
  const CL = c.p.mouth.cavityLight, { x, y, z } = c.L;
  // Rasant (élévation faible) ≈ contre-jour pour la translucidité ; `backlit` force un contre-jour simulé (la scène ne peut pas passer derrière la tête).
  const grazing = clamp(1 - z * 2.2, 0, 1);
  return { top: clamp(-y, 0, 1), bottom: clamp(y, 0, 1), side: clamp(x, -1, 1), grazing, r: 0.25 + 1.5 * CL.response, rim: CL.translucency * Math.max(grazing, CL.backlit) };
}

export interface CavityLightLayers { readonly defs: string[]; readonly chin: string[]; readonly floor: string[]; readonly depth: string[]; readonly occlusion: string[]; readonly rim: string[] }

/**
 * Lumière de la cavité (T5/« Lumière de la cavité »). Quatre étages, dans l'ordre de profondeur du rendu :
 *  - `chin` : ombre induite par la lèvre inférieure sur le menton et la mâchoire (peinte AVANT la bouche : les lèvres la recouvrent) ;
 *  - `depth` : assombrissement vers le fond (voûte et coins du fond plus sombres), ombre latérale du côté opposé à la lumière, lumière ambiante de remplissage ;
 *  - `occlusion` : ombre portée de la lèvre supérieure et des dents du haut sur la langue et l'arcade inférieure (lumière du haut), de la lèvre inférieure
 *    (lumière du bas) ; plus la réponse est forte, plus les bandes sont longues et nettes ;
 *  - `rim` : liseré chaud de translucidité sur le bord des lèvres (lumière rasante ou contre-jour).
 * Tout est confiné à la cavité par un clipPath, donc rien ne déborde sur les lèvres ni les dents hors de l'ouverture.
 */
export function renderCavityLight(c: StructureCtx, m: MouthGeo, x: MouthExt, lipColor: string): CavityLightLayers {
  const { p, ra, u, detail, dir, kit } = c, CL = p.mouth.cavityLight, empty: CavityLightLayers = { defs: [], chin: [], floor: [], depth: [], occlusion: [], rim: [] };
  if (CL.mode !== 'on') return empty;
  const F = cavityLightFactors(c), dark = mix('#0c0305', ra.shadow, 0.12), defs: string[] = [], chin: string[] = [], floor: string[] = [], depth: string[] = [], occ: string[] = [], rim: string[] = [];
  const hm = m.halfWidth, gap = m.gapPx, N = m.closure.length;
  const Vd = resolveVis(CL.vis.depth), Vo = resolveVis(CL.vis.occlusion), Vr = resolveVis(CL.vis.rim), Vc = resolveVis(CL.vis.chin);
  const proj = p.mouth.lips.mode === 'detailed' ? 1 + 0.5 * p.mouth.lips.projection : 1;
  // --- Ombre induite sur le menton et la mâchoire (même fermée : la lèvre inférieure porte une ombre). ---
  if (Vc.present && Vc.light > 0) {
    const y0 = m.lowerLipBottomY, drop = clamp(0.18 * hm, 4 * u, 12 * u), open = 0.4 + 0.6 * clamp(gap / (0.45 * hm), 0, 1);
    const k = CL.chinShadow * Vc.light * Vc.amp * open * proj * detail, tl = 0.35 + 0.65 * F.top * F.r / 1.75;
    chin.push(blobEl(c, { c: { x: -dir.x * 0.07 * hm, y: y0 + 0.6 * drop * (0.7 + 0.8 * F.top) }, rx: 0.78 * hm, ry: drop * (0.34 + 0.5 * F.top * F.r / 1.75), rotDeg: 0 }, ra.shadow, Math.min(0.55, 0.4 * k * tl), 1.6 * u));
    chin.push(blobEl(c, { c: { x: -dir.x * 0.1 * hm, y: y0 + 1.7 * drop }, rx: 1.15 * hm, ry: drop * 1.5, rotDeg: 0 }, ra.shadow, Math.min(0.28, 0.2 * k * F.top * F.r / 1.75), 3.2 * u));
  }
  if (!m.cavity.length) return { defs, chin: chin.filter((s) => s !== ''), floor, depth, occlusion: occ, rim };
  const upperEdge = m.cavity.slice(0, N), lowerEdge = m.cavity.slice(N).reverse();
  const ys = m.cavity.map((q) => q.y), y1 = Math.min(...ys), y2 = Math.max(...ys), midY = (y1 + y2) / 2;
  const clip = `${c.id}-cl-clip`;
  defs.push(el('clipPath', { id: clip }, [el('path', { d: polyD(m.cavity) })]));
  // --- Éclairage du plancher : la lumière qui entre par la fente éclaire la langue et le plancher (chaud), d'autant plus que la lumière vient de face ou du bas. ---
  if (Vd.present && Vd.light > 0) {
    const gf = `${c.id}-cl-floor`, aF = Math.min(0.5, 0.34 * c.I * (0.35 + 0.65 * (1 - F.top * F.r / 1.75)) * (1 - 0.7 * CL.backlit) * (0.5 + 0.5 * CL.ambient + 0.4 * (1 - CL.depth)) * Vd.light * Vd.amp);
    defs.push(el('radialGradient', { id: gf, gradientUnits: 'userSpaceOnUse', cx: 0, cy: y2 - 0.22 * gap, r: 0.62 * hm }, [stop(0, '#c4535f', aF), stop(1, '#c4535f', 0)]));
    floor.push(el('path', { d: polyD(m.cavity), fill: urlRef(gf) }));
  }
  // --- Profondeur : voûte sombre, fond sombre sur les côtés (vignettage), ombre latérale ; l'ambiant relève le tout. ---
  if (Vd.present && Vd.light > 0) {
    const k = Vd.light * Vd.amp * (1 + 0.5 * CL.backlit), fill = 1 - 0.55 * CL.ambient;
    const a = Math.min(0.88, (0.2 + 0.72 * CL.depth) * k * fill);
    const gv = `${c.id}-cl-vert`, gr = `${c.id}-cl-vig`, gs = `${c.id}-cl-side`;
    defs.push(el('linearGradient', { id: gv, gradientUnits: 'userSpaceOnUse', x1: 0, y1, x2: 0, y2 }, [stop(0, dark, a), stop(0.5, dark, a * 0.4), stop(1, dark, a * 0.06)]));
    defs.push(el('radialGradient', { id: gr, gradientUnits: 'userSpaceOnUse', cx: 0, cy: midY, r: hm * 1.02 }, [stop(0, dark, 0), stop(0.55, dark, 0), stop(1, dark, Math.min(0.8, 0.6 * CL.depth * k * fill))]));
    const side = F.side * F.r;
    const shadowX = -Math.sign(side || 1) * hm;
    defs.push(el('linearGradient', { id: gs, gradientUnits: 'userSpaceOnUse', x1: shadowX, y1: 0, x2: -shadowX, y2: 0 }, [stop(0, dark, Math.min(0.7, 0.62 * Math.abs(side) * k)), stop(0.6, dark, 0), stop(1, dark, 0)]));
    depth.push(el('path', { d: polyD(m.cavity), fill: urlRef(gv) }), el('path', { d: polyD(m.cavity), fill: urlRef(gr) }));
    if (Math.abs(side) > 0.03) depth.push(el('path', { d: polyD(m.cavity), fill: urlRef(gs) }));
  }
  // --- Occlusion : bandes d'ombre portée le long des bords de la fente, dans la cavité (clip). ---
  if (Vo.present && Vo.light > 0) {
    const k = CL.occlusion * Vo.light * Vo.amp * detail;
    const upA = Math.min(0.85, 0.8 * k * (0.35 + 0.65 * (F.top * F.r / 1.75) + 0.2 * (1 - F.grazing))), loA = Math.min(0.75, 0.7 * k * (0.2 + 0.8 * (F.bottom * F.r / 1.75)));
    const upW = (0.2 + 0.6 * F.top * F.r / 1.75 + 0.2 * CL.occlusion) * gap, loW = (0.12 + 0.5 * F.bottom * F.r / 1.75) * gap;
    const g: string[] = [];
    // Bandes REMPLIES (pas des traits larges) : l'ombre portée a une forme, celle du bord de la fente décalée vers l'intérieur de la cavité.
    const band = (edge: readonly Vec[], dy: number): string => polyD([...edge, ...[...edge].reverse().map((q) => ({ x: q.x, y: q.y + dy }))]);
    if (upA > 0.02) g.push(kit.fill(band(upperEdge, upW), dark, upA, 1.1 * u + 0.1 * gap));
    if (loA > 0.02) g.push(kit.fill(band(lowerEdge, -loW), dark, loA, 1.1 * u + 0.08 * gap));
    if (g.length) occ.push(el('g', { 'clip-path': urlRef(clip) }, g));
  }
  // --- Liseré de translucidité : bord des lèvres (lumière rasante / contre-jour), chaud et fin, par-dessus les lèvres. ---
  if (Vr.present && Vr.light > 0 && F.rim > 0.03) {
    const k = F.rim * Vr.light * Vr.amp * detail, warm = mix(lipColor, '#ff8a70', 0.6);
    const upB = x.lips?.vermilion.upperBorder ?? m.upperLip.slice(0, N), loB = x.lips?.vermilion.lowerBorder ?? m.lowerLip.slice(N).reverse();
    for (const line of [upB, loB]) rim.push(kit.stroke(lineD(line), warm, 1.5 * u, Math.min(0.55, 0.5 * k), 0.9 * u));
    rim.push(kit.fill(polyD(m.upperLip), warm, Math.min(0.3, 0.26 * k), 1.2 * u), kit.fill(polyD(m.lowerLip), warm, Math.min(0.3, 0.26 * k), 1.2 * u));
  }
  return { defs, chin: chin.filter((s) => s !== ''), floor, depth, occlusion: occ, rim };
}
