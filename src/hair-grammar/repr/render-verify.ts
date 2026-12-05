import type { FaceLandmarks } from '../../face';
import { posedFace, type PosedFace } from '../../face/pose';
import { ISO_LIMITS } from '../iso-verify';
import { rasterize } from '../render-fast';
import { GRAY_PALETTE, RIBBON_STYLE, type RibbonPalette } from '../ribbon-scene';
import { ribbonLength, type FaceLandmarks as RefLandmarks, type RibbonProfile } from '../ribbon';
import { LIMITS01, verifyRibbonAnatomy } from '../ribbon-verify';
import type { Check, Report } from '../verify';
import { contourGap, fitYaw, GRAY_HI, GRAY_LO, refMapFromFace, restituteGroup } from './restitute';
import type { HairRepresentation, RefMap } from './types';

/**
 * COUCHE DE VÉRIFICATION DU RENDU RESTITUÉ (docs/HAIR-RENDER-VERIFY.md) : la référence extraite est posée sur la tête du moteur principal (même similitude que `referenceHair`) puis on contrôle ce qui est
 * RÉELLEMENT peint, dans le repère de CETTE tête — pas dans celui de la référence (déjà couvert par `verify.ts`). Trois couches :
 *  - géométrie : tout est fini et dans le cadre ; les cheveux ne recouvrent ni les yeux, ni le nez, ni la bouche du moteur ; pas de miettes flottantes ;
 *  - anatomie : MÊMES contrôles que `verifyRibbonAnatomy` (volume au-dessus du crâne, débord, largeur, frange, mèches latérales), mais évalués avec les repères de la tête du moteur (sommet du crâne, contour
 *    lointain posé, nez, menton) au lieu de ceux de la référence, avec une tolérance `ANATOMY_TOL` pour les proportions de tête différentes ;
 *  - style : pas de grands bords rectilignes (taches rectangulaires de tons), palette ordonnée, trait ni invisible ni épais, plusieurs niveaux de ton lisibles, couverture de la peau bornée.
 * Limite assumée : ce sont des garde-fous mesurés, pas un jugement de beauté (revue visuelle : `artefacts/`).
 */
export interface RenderVerdict { readonly restituted: boolean; readonly yawDeg: number; readonly geometry: Report; readonly anatomy: Report; readonly style: Report; readonly measures: Record<string, number>; readonly ok: boolean }
export interface RenderVerifyOpts { readonly yawDeg?: number; readonly pal?: RibbonPalette; /** pixels de trame par pixel du moteur (défaut 1,5) */ readonly scale?: number; /** couche peinte, comme `hair.reference.layers` (défaut du schéma : `ribbons`) */ readonly layers?: 'auto' | 'bands' | 'ribbons' }

/** Tolérance sur les bornes d'anatomie du profil (fraction de la hauteur de tête) : l'unité de la référence est 2 × (menton − yeux), pas la hauteur de tête du moteur ; deux têtes n'ont pas les mêmes proportions. */
export const ANATOMY_TOL = 0.1;
/** Bornes de style du rendu (mesurées sur les 11 références × 4 graines, voir docs/HAIR-RENDER-VERIFY.md). */
export const RENDER_LIMITS = { straightEdge: 0.22, specks: 0.03, strokeMedian: [0.002, 0.06] as const, skinCover: 0.4, tonesMin: 3 };

const chk = (name: string, value: number, min: number, max: number): Check => ({ name, value, min, max, ok: Number.isFinite(value) && value >= min && value <= max });
const rep = (layer: Report['layer'], checks: Check[]): Report => ({ layer, checks, ok: checks.every((c) => c.ok) });
const lumHex = (hex: string): number => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
const hairOf = (P: RibbonProfile) => P.ribbons.filter((r) => r.role === 'hair');

/** Repères de la tête du moteur exprimés dans le repère de la référence (u, v en unités de référence) : inverse de la similitude `RefMap`. */
export function engineLandmarks(P: RibbonProfile, map: RefMap, lm: FaceLandmarks, posed: PosedFace, anchorEye: 'imageRight' | 'imageLeft'): RefLandmarks {
  const U = map.k * P.frame.unit; const u = (x: number): number => (x - map.tx - map.k * P.frame.ox) / U; const v = (y: number): number => (y - map.ty - map.k * P.frame.oy) / U;
  const far = anchorEye === 'imageRight' ? -posed.skullHalf(lm.eyeY) : posed.skullHalf(lm.eyeY);
  return { crownV: v(-lm.H / 2), faceContourU: u(far), noseTipV: v(lm.noseTipY), mouthV: v(lm.mouthY), chinV: v(lm.chinY) };
}

/**
 * Zones de traits de la tête du moteur (px, repère local), de la TAILLE des zones `protect` du profil (à l'échelle de la similitude ; yeux : œil proche = la boîte du profil posée telle quelle (l'origine de la similitude EST l'œil du moteur), œil lointain = sa taille centrée sur le nœud lointain du moteur, défaut iris ±0,09 × ±0,07 U ; nez : largeur seule, de mi-chemin yeux → pointe jusqu'à la base, bouche 0,22 × 0,11 U) et centrées sur
 * les traits du MOTEUR : œil proche (nœud posé), œil lointain, dos du nez, bouche. L'œil lointain n'est contrôlé que si le profil le protège (`oeil_loin`) : sinon la référence elle-même le cache sous les cheveux (cellules 05, 08, 09, 10).
 */
export function featureBoxes(P: RibbonProfile, U: number, lm: FaceLandmarks, posed: PosedFace, anchorEye: 'imageRight' | 'imageLeft', frontal = false): { name: string; box: [number, number, number, number] }[] {
  const sz = (name: string, w: number, h: number): [number, number] => { const z = P.protect?.find((q) => q.name === name); return z ? [(z.box[2] - z.box[0]) * U, (z.box[3] - z.box[1]) * U] : [w * U, h * U]; };
  const out: { name: string; box: [number, number, number, number] }[] = []; const near = anchorEye === 'imageRight' ? 'eyeR' : 'eyeL'; const far = near === 'eyeR' ? 'eyeL' : 'eyeR';
  const eye = (id: string, name: string): void => { const n = frontal ? (id === 'eyeR' ? { x: lm.orbit.right.cx, y: lm.orbit.right.cy, visible: true } : { x: lm.orbit.left.cx, y: lm.orbit.left.cy, visible: true }) : posed.nodes.get(id); if (!n || n.visible === false) return; const z = P.protect?.find((q) => q.name === name); const [w, h] = z ? [(z.box[2] - z.box[0]) * U, (z.box[3] - z.box[1]) * U] : [0.18 * U, 0.14 * U]; const c = id === near && z ? [n.x + (z.box[0] + z.box[2]) * U / 2, n.y + (z.box[1] + z.box[3]) * U / 2] : [n.x, n.y]; out.push({ name, box: [c[0] as number - w / 2, c[1] as number - h / 2, c[0] as number + w / 2, c[1] as number + h / 2] }); };
  eye(near, 'oeil_proche'); if (P.protect?.some((q) => q.name === 'oeil_loin')) eye(far, 'oeil_loin');
  const nose = posed.nodes.get('nose'); const mouth = posed.nodes.get('mouth');
  if (nose) { const [w] = sz('nez', 0.15, 0.17); out.push({ name: 'nez', box: [nose.x - w / 2, (lm.eyeY + lm.noseTipY) / 2, nose.x + w / 2, lm.noseBaseY] }); } // pointe et ailes : le haut du dos du nez, entre les yeux, peut passer sous une frange
  if (mouth) { const [w, h] = sz('bouche', 0.22, 0.11); out.push({ name: 'bouche', box: [mouth.x - w / 2, lm.mouthY - h / 2, mouth.x + w / 2, lm.mouthY + h / 2] }); }
  return out;
}

interface Grid { readonly w: number; readonly h: number; readonly s: number; readonly x0: number; readonly y0: number; readonly a: Uint8Array; readonly lum: Float32Array }
const inkShare = (g: Grid, box: readonly [number, number, number, number]): number => {
  const ax = Math.max(0, Math.floor((box[0] - g.x0) * g.s)); const bx = Math.min(g.w, Math.ceil((box[2] - g.x0) * g.s)); const ay = Math.max(0, Math.floor((box[1] - g.y0) * g.s)); const by = Math.min(g.h, Math.ceil((box[3] - g.y0) * g.s));
  let n = 0; let ink = 0; for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) { n++; if ((g.a[y * g.w + x] as number) > 127) ink++; }
  return n ? ink / n : 0;
};

/** Composantes 4-connexes de l'encre : part d'encre dans les composantes minuscules (miettes flottantes) et bord de la plus grande. */
function specks(g: Grid, tinyPx: number): number {
  const lab = new Int32Array(g.w * g.h).fill(-1); const area: number[] = []; const stack: number[] = []; let total = 0;
  for (let i = 0; i < lab.length; i++) {
    if ((g.a[i] as number) <= 127 || (lab[i] as number) >= 0) continue; const id = area.length; let n = 0; stack.push(i); lab[i] = id;
    while (stack.length) {
      const p = stack.pop() as number; n++; const x = p % g.w; const y = (p - x) / g.w;
      for (const q of [x > 0 ? p - 1 : -1, x < g.w - 1 ? p + 1 : -1, y > 0 ? p - g.w : -1, y < g.h - 1 ? p + g.w : -1]) if (q >= 0 && (g.a[q] as number) > 127 && (lab[q] as number) < 0) { lab[q] = id; stack.push(q); }
    }
    area.push(n); total += n;
  }
  return total ? area.filter((n) => n < tinyPx).reduce((s, n) => s + n, 0) / total : 0;
}

/** Plus long bord parfaitement vertical ou horizontal (px de trame) : frontière alpha ou changement de luminance > 12 niveaux entre deux pixels voisins. */
function longestStraightEdge(g: Grid): number {
  const edge = (i: number, j: number): boolean => ((g.a[i] as number) > 127) !== ((g.a[j] as number) > 127) || ((g.a[i] as number) > 127 && Math.abs((g.lum[i] as number) - (g.lum[j] as number)) > 12);
  let best = 0;
  for (let x = 1; x < g.w; x++) { let run = 0; for (let y = 0; y < g.h; y++) { if (edge(y * g.w + x - 1, y * g.w + x)) { run++; if (run > best) best = run; } else run = 0; } }
  for (let y = 1; y < g.h; y++) { let run = 0; for (let x = 0; x < g.w; x++) { if (edge((y - 1) * g.w + x, y * g.w + x)) { run++; if (run > best) best = run; } else run = 0; } }
  return best;
}

export function verifyRestitution(rep0: HairRepresentation, lm: FaceLandmarks, o: RenderVerifyOpts = {}): RenderVerdict {
  const P = rep0.faithful; if (!P) throw new Error(`verifyRestitution : ${rep0.id} n'a pas de couche fidèle`);
  const yawDeg = o.yawDeg ?? fitYaw(P, rep0.anchor, lm).yawDeg; const posed = posedFace(lm, yawDeg);
  const gap = contourGap(P, rep0.anchor, lm, posed); const restituted = Math.abs(gap) <= rep0.anchor.contourTolU; const measures: Record<string, number> = { restituted: restituted ? 1 : 0, contour_gap: gap };
  if (!restituted) { const na = (layer: 'geometry' | 'anatomy' | 'style'): Report => rep(layer, [chk('restitué (sinon repli procédural, rien à contrôler ici)', 0, 0, 0)]); return { restituted, yawDeg, geometry: na('geometry'), anatomy: na('anatomy'), style: na('style'), measures, ok: true }; }
  const map = refMapFromFace(P, rep0.anchor, lm, posed); const U = map.k * P.frame.unit; const pal = o.pal ?? GRAY_PALETTE(RIBBON_STYLE.ink); const s = o.scale ?? 1.5;
  // — trame : seuls les cheveux, fond transparent, cadre large (volume, mèches basses) —
  // Cadre ADAPTATIF : l'ancien cadre (±1,25 W × −1,6…+1,6 H) tant que tous les cheveux y tiennent (rendu de contrôle identique au bit près pour les références existantes) ; élargi aux seuls points qui le dépassent
  // (tresse longue de h09 : 1,4 H sous l'œil), dans la limite de la BORNE DE SANITÉ (±4 W × ±4 H) : au-delà, le point reste « hors du cadre » et le contrôle échoue (coordonnées aberrantes).
  const hp = hairOf(P).flatMap((q) => q.p); const mx = hp.map((q) => map.tx + map.k * (P.frame.ox + q[0] * P.frame.unit)); const my = hp.map((q) => map.ty + map.k * (P.frame.oy + q[1] * P.frame.unit));
  const SANE_X = 4 * lm.W, SANE_Y = 4 * lm.H; const sx = mx.filter((x) => Math.abs(x) <= SANE_X), sy = my.filter((y) => Math.abs(y) <= SANE_Y); const MARGIN = 0.05;
  const x0 = Math.min(-1.25 * lm.W, ...sx.map((x) => x - MARGIN * lm.W)); const xe = Math.max(1.25 * lm.W, ...sx.map((x) => x + MARGIN * lm.W));
  const y0 = Math.min(-1.6 * lm.H, ...sy.map((y) => y - MARGIN * lm.H)); const ye = Math.max(1.6 * lm.H, ...sy.map((y) => y + MARGIN * lm.H)); const vw = xe - x0; const vh = ye - y0;
  const grp = restituteGroup(rep0, map, pal, 'rv', { scope: 'hair', layers: o.layers ?? 'ribbons' });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${vw} ${vh}" width="${vw * s}" height="${vh * s}"><defs>${grp.defs.join('')}</defs>${grp.markup}</svg>`;
  const r = rasterize(svg, Math.round(vw * s)); const g: Grid = { w: r.width, h: r.height, s: r.width / vw, x0, y0, a: new Uint8Array(r.width * r.height), lum: new Float32Array(r.width * r.height) };
  for (let i = 0; i < g.a.length; i++) { g.a[i] = r.rgba[i * 4 + 3] as number; g.lum[i] = 0.299 * (r.rgba[i * 4] as number) + 0.587 * (r.rgba[i * 4 + 1] as number) + 0.114 * (r.rgba[i * 4 + 2] as number); }
  // — géométrie —
  const finite = [map.k, map.tx, map.ty, ...mx, ...my].filter((v) => !Number.isFinite(v)).length;
  const outside = mx.filter((x) => !(Math.abs(x) <= SANE_X)).length + my.filter((y) => !(Math.abs(y) <= SANE_Y)).length;   // hors borne de sanité (NaN compris)
  const geo: Check[] = [chk('coordonnées posées non finies', finite, 0, 0), chk('points de ruban hors du cadre de vérification', outside, 0, 0), chk('unité de référence posée / hauteur de tête du moteur', U / lm.H, 0.6, 1.4)];
  for (const z of featureBoxes(P, U, lm, posed, rep0.anchor.eye, rep0.anchor.pose === 'frontal')) { const v = inkShare(g, z.box); measures[`encre_${z.name}`] = v; geo.push(chk(`cheveux sur ${z.name} (part)`, v, 0, ISO_LIMITS.hairInProtect)); }
  const tiny = Math.max(4, Math.round(0.0004 * lm.W * lm.H * g.s * g.s)); const sp = specks(g, tiny); measures['miettes'] = sp; geo.push(chk('part d\'encre en miettes flottantes', sp, 0, RENDER_LIMITS.specks));
  // — anatomie : mêmes contrôles que la référence, repères du moteur —
  const L = P.limits ?? LIMITS01; const wide = (b: readonly [number, number]): [number, number] => [b[0] - ANATOMY_TOL, b[1] + ANATOMY_TOL];
  const E = engineLandmarks(P, map, lm, posed, rep0.anchor.eye);
  const moved: RibbonProfile = { ...P, landmarks: E, limits: { crown: wide(L.crown), overhang: wide(L.overhang), width: wide(L.width), fringe: wide(L.fringe), side: wide(L.side) } };
  const A = verifyRibbonAnatomy({ ...moved, ribbons: P.ribbons.filter((q) => q.role === 'hair') });
  const ana: Check[] = A.checks.map((c) => ({ ...c, name: `tête du moteur : ${c.name}` }));
  const skin = inkShare(g, [-lm.outline.W / 2 * 0.9, lm.eyeY, lm.outline.W / 2 * 0.9, lm.chinY]); measures['couverture_peau'] = skin; ana.push(chk('part du bas du visage (yeux → menton) couverte', skin, 0, RENDER_LIMITS.skinCover));
  for (const c of A.checks) measures[c.name] = c.value;
  // — style —
  const straight = longestStraightEdge(g) / g.s / lm.H; measures['bord_rectiligne'] = straight; const lvls = new Set<number>(); for (let i = 0; i < g.a.length; i += 3) if ((g.a[i] as number) > 250) lvls.add(Math.round((g.lum[i] as number) / 12));
  const ws = hairOf(P).flatMap((q) => q.p.map((p) => p[2] * U)).sort((a, b) => a - b); const med = (ws[Math.floor(ws.length / 2)] as number) / lm.H; measures['trait_median'] = med;
  const lInk = lumHex(pal.ink); const lLo = lumHex(pal.gray(GRAY_LO)); const lHi = lumHex(pal.gray(GRAY_HI));
  const lensOk = hairOf(P).filter((q) => ribbonLength(q) * U < 0.004 * lm.H).length;
  const sty: Check[] = [
    chk('plus long bord rectiligne / H (taches rectangulaires)', straight, 0, rep0.straightEdgeMax ?? RENDER_LIMITS.straightEdge),
    chk('trait médian / H', med, RENDER_LIMITS.strokeMedian[0], RENDER_LIMITS.strokeMedian[1]),
    chk('niveaux de ton lisibles dans le rendu (pas de 12)', lvls.size, RENDER_LIMITS.tonesMin, 400),
    chk('palette : encre ≤ ombre ≤ reflet (luminance)', lInk <= lLo + 1e-6 && lLo <= lHi + 1e-6 ? 1 : 0, 1, 1),
    chk('rubans plus courts que 0,4 % de H (invisibles)', lensOk, 0, Math.ceil(0.02 * hairOf(P).length)),
  ];
  const G = rep('geometry', geo); const An = rep('anatomy', ana); const S = rep('style', sty);
  return { restituted, yawDeg, geometry: G, anatomy: An, style: S, measures, ok: G.ok && An.ok && S.ok };
}
