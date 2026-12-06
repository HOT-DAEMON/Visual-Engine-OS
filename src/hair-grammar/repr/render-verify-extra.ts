import type { FaceLandmarks } from '../../face';
import { cubicAt as cubicPts, type Cubic } from '../../geometry/eye/primitives';
import { outlinePath } from '../../face/outline';
import { posedFace } from '../../face/pose';
import { rasterize } from '../render-fast';
import { GRAY_PALETTE, RIBBON_STYLE } from '../ribbon-scene';
import type { Check, Report } from '../verify';
import { contourGap, fitYaw, refMapFromFace, restituteGroup } from './restitute';
import type { HairRepresentation } from './types';

/**
 * COUCHE DE VÉRIFICATION DU RENDU — COMPLÉMENT (passe 22, docs/HAIR-PASS22.md). S'ajoute à `verifyRestitution` (render-verify.ts) SANS le modifier : elle contrôle trois choses que
 * celui-ci ne voit pas, toujours sur ce qui est RÉELLEMENT peint dans le repère de la tête du moteur (même similitude, même trame de cheveux seuls) :
 *  - géométrie : MASSE FLOTTANTE — part d'encre dans des composantes ni reliées à la plus grande ni en contact avec le crâne (`miettes` ne voit que les composantes minuscules ; un chignon détaché du crâne est grand) ;
 *  - anatomie  : FENTE CRÂNE–CHEVEUX — le long de l'arc du dôme (sommet → tempe), un tronçon NU court (de `gapMinH` à `gapMaxH` H ; en dessous de 0,01 H c'est un interstice de mèches, invisible) coincé entre deux tronçons couverts = liseré de papier entre le crâne et la masse ; un tronçon nu LONG est un front dégagé,
 *    légitime (jamais compté) ;
 *  - style     : SYMÉTRIE BILATÉRALE (opt-in `symmetric`, pour les coiffures symétriques de face : chignons jumeaux) — recouvrement (IoU) de l'encre et de son miroir par rapport à l'axe de la tête ; mesurée aussi pour les coiffures
 *    asymétriques (raie latérale, mèches balayées) mais jamais exigée d'elles.
 * Limite assumée : garde-fous mesurés, pas un jugement de beauté ; bornes = distribution observée sur les références de face × 4 graines (docs/HAIR-PASS22-REMAINING.md).
 */
export const EXTRA_LIMITS = { floating: 0.02, gapRunsMax: 0, gapMaxH: 0.06, gapMinH: 0.01, band: 0.05, symmetry: 0.8 };
export interface ExtraVerdict { readonly restituted: boolean; readonly geometry: Report; readonly anatomy: Report; readonly style: Report; readonly measures: Record<string, number>; readonly ok: boolean }
export interface ExtraOpts { readonly symmetric?: boolean; readonly scale?: number; readonly layers?: 'ribbons' | 'bands' }

const cubicAt = (c: Cubic, t: number): { x: number; y: number } => cubicPts(c.p0, c.p1, c.p2, c.p3, t);
const chk = (name: string, value: number, min: number, max: number): Check => ({ name, value, min, max, ok: Number.isFinite(value) && value >= min && value <= max });
const rep = (layer: Report['layer'], checks: Check[]): Report => ({ layer, checks, ok: checks.every((c) => c.ok) });

/** Composantes 4-connexes de l'encre (α > 127) : étiquettes et aires. */
function components(a: Uint8Array, w: number, h: number): { lab: Int32Array; area: number[] } {
  const lab = new Int32Array(w * h).fill(-1); const area: number[] = []; const stack: number[] = [];
  for (let i = 0; i < lab.length; i++) {
    if ((a[i] as number) <= 127 || (lab[i] as number) >= 0) continue; const id = area.length; let n = 0; stack.push(i); lab[i] = id;
    while (stack.length) { const p = stack.pop() as number; n++; const x = p % w; const y = (p - x) / w; for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) if (q >= 0 && (a[q] as number) > 127 && (lab[q] as number) < 0) { lab[q] = id; stack.push(q); } }
    area.push(n);
  }
  return { lab, area };
}

export function verifyRestitutionExtra(rep0: HairRepresentation, lm: FaceLandmarks, o: ExtraOpts = {}): ExtraVerdict {
  const P = rep0.faithful; if (!P) throw new Error(`verifyRestitutionExtra : ${rep0.id} n'a pas de couche fidèle`);
  const yawDeg = fitYaw(P, rep0.anchor, lm).yawDeg; const posed = posedFace(lm, yawDeg); const gap = contourGap(P, rep0.anchor, lm, posed); const restituted = Math.abs(gap) <= rep0.anchor.contourTolU;
  const na = (layer: 'geometry' | 'anatomy' | 'style'): Report => rep(layer, [chk('restitué (sinon repli procédural, rien à contrôler ici)', 0, 0, 0)]);
  if (!restituted) return { restituted, geometry: na('geometry'), anatomy: na('anatomy'), style: na('style'), measures: {}, ok: false };
  const map = refMapFromFace(P, rep0.anchor, lm, posed); const s = o.scale ?? 1.5; const pal = GRAY_PALETTE(RIBBON_STYLE.ink);
  // cadre : celui de `verifyRestitution` (±1,25 W × ±1,6 H, élargi aux points de cheveux dans la borne de sanité)
  const hp = P.ribbons.filter((q) => q.role === 'hair').flatMap((q) => q.p); const mx = hp.map((q) => map.tx + map.k * (P.frame.ox + q[0] * P.frame.unit)); const my = hp.map((q) => map.ty + map.k * (P.frame.oy + q[1] * P.frame.unit));
  const SX = 4 * lm.W, SY = 4 * lm.H; const sx = mx.filter((x) => Math.abs(x) <= SX), sy = my.filter((y) => Math.abs(y) <= SY); const M = 0.05;
  const x0 = Math.min(-1.25 * lm.W, ...sx.map((x) => x - M * lm.W)); const xe = Math.max(1.25 * lm.W, ...sx.map((x) => x + M * lm.W)); const y0 = Math.min(-1.6 * lm.H, ...sy.map((y) => y - M * lm.H)); const ye = Math.max(1.6 * lm.H, ...sy.map((y) => y + M * lm.H));
  const vw = xe - x0; const vh = ye - y0; const grp = restituteGroup(rep0, map, pal, 'rx', { scope: 'hair', layers: o.layers ?? 'bands', faceOutline: outlinePath(lm.outline) });
  const r = rasterize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${vw} ${vh}" width="${vw * s}" height="${vh * s}"><defs>${grp.defs.join('')}</defs>${grp.markup}</svg>`, Math.round(vw * s));
  const w = r.width, h = r.height, k = w / vw; const a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = r.rgba[i * 4 + 3] as number;
  const px = (x: number): number => Math.round((x - x0) * k), py = (y: number): number => Math.round((y - y0) * k); const ink = (x: number, y: number): boolean => { const i = px(x), j = py(y); return i >= 0 && i < w && j >= 0 && j < h && (a[j * w + i] as number) > 127; };
  const measures: Record<string, number> = {};
  // contour du crâne : demi-largeur par rangée (chaîne de Bézier de `outline.right`, échantillonnée)
  const pts: { x: number; y: number }[] = []; for (const c of lm.outline.right) for (let t = 0; t <= 1; t += 0.02) pts.push(cubicAt(c, t));
  const halfAt = (y: number): number => { let best = -1; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1] as { x: number; y: number }, q = pts[i] as { x: number; y: number }; if ((y - p.y) * (y - q.y) <= 0 && p.y !== q.y) best = Math.max(best, p.x + ((y - p.y) / (q.y - p.y)) * (q.x - p.x)); } return best; };
  // — géométrie : masse flottante —
  const { lab, area } = components(a, w, h); const total = area.reduce((u, v) => u + v, 0); let main = 0; area.forEach((n, i) => { if (n > (area[main] as number)) main = i; });
  const touchesSkull = new Array<boolean>(area.length).fill(false);
  for (let j = 0; j < h; j++) { const y = y0 + j / k; if (y < -lm.H / 2 || y > lm.chinY) continue; const hw = halfAt(y); if (hw < 0) continue; for (let i = Math.max(0, px(-hw)); i <= Math.min(w - 1, px(hw)); i++) { const l = lab[j * w + i] as number; if (l >= 0) touchesSkull[l] = true; } }
  let floating = 0; area.forEach((n, i) => { if (i !== main && !touchesSkull[i]) floating += n; }); const fl = total ? floating / total : 0; measures['masse_flottante'] = fl;
  const geo = [chk('part d\'encre en masses flottantes (ni reliées à la masse principale ni au crâne)', fl, 0, EXTRA_LIMITS.floating)];
  // — anatomie : fentes entre le crâne et les cheveux, le long de l'arc du dôme (sommet → tempe), des deux côtés —
  const dome = lm.outline.right[0]!; const N = 160; const covered: boolean[] = []; const arc: number[] = [0]; const band = EXTRA_LIMITS.band * lm.H;
  for (let side = 0; side < 2; side++) for (let i = 0; i <= N; i++) {
    const t = side === 0 ? 1 - i / N : i / N; const p = cubicAt(dome, t); const e = 0.002; const p2 = cubicAt(dome, Math.min(1, t + e)), p1 = cubicAt(dome, Math.max(0, t - e)); let nx = p2.y - p1.y, ny = -(p2.x - p1.x); const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    if (nx * p.x + ny * (p.y + lm.H / 4) < 0) { nx = -nx; ny = -ny; }   // normale SORTANTE (loin du centre du crâne)
    const sg = side === 0 ? -1 : 1; let hit = false; for (let d = -band; d <= band && !hit; d += 1 / k) hit = ink(sg * (p.x + nx * d), p.y + ny * d);
    const prev = covered.length ? cubicAt(dome, side === 0 ? 1 - (i - 1) / N : (i - 1) / N) : p; covered.push(hit); arc.push((arc[arc.length - 1] as number) + (i === 0 ? 0 : Math.hypot(p.x - prev.x, p.y - prev.y)));
  }
  let runs = 0, bare = 0; let i = 0; const n = covered.length;
  while (i < n) { if (covered[i]) { i++; continue; } let j = i; while (j < n && !covered[j]) j++; const len = ((arc[j] ?? arc[n] ?? 0) - (arc[i] ?? 0)) / lm.H; if (i > 0 && j < n && len < EXTRA_LIMITS.gapMaxH && len >= EXTRA_LIMITS.gapMinH) { runs++; bare += len; } i = j; }
  measures['fentes_crane_nb'] = runs; measures['fentes_crane_H'] = bare;
  const ana = [chk('fentes de papier entre le crâne et les cheveux (tronçons nus courts entre deux tronçons couverts)', runs, 0, EXTRA_LIMITS.gapRunsMax)];
  // — style : symétrie bilatérale (IoU de l'encre et de son miroir, axe de la tête puis meilleur axe à ± 0,06 W) —
  const iou = (shift: number, yMax: number): number => { let inter = 0, uni = 0; for (let j = 0; j < h; j++) { const y = y0 + j / k; if (y > yMax) break; for (let i2 = 0; i2 < w; i2++) { const x = x0 + i2 / k; const m = ink(2 * shift - x, y); const v = (a[j * w + i2] as number) > 127; if (v && m) inter++; if (v || m) uni++; } } return uni ? inter / uni : 1; };
  const bestAxis = (yMax: number): number => { let b = iou(0, yMax); for (const dx of [-0.06, -0.03, 0.03, 0.06]) b = Math.max(b, iou(dx * lm.W, yMax)); return b; };
  // « haut » : les rangées au-dessus de la ligne des yeux (chignons, calotte, frange) ; le bas (mèches latérales de longueurs différentes) n'est pas exigé symétrique
  const upper = bestAxis(lm.eyeY); const whole = bestAxis(Infinity); measures['symetrie_haut'] = upper; measures['symetrie_totale'] = whole;
  const sty: Check[] = o.symmetric ? [chk('symétrie bilatérale du haut (au-dessus des yeux ; IoU encre / miroir, meilleur axe)', upper, EXTRA_LIMITS.symmetry, 1)] : [];
  const G = rep('geometry', geo), A = rep('anatomy', ana), S = rep('style', sty);
  return { restituted, geometry: G, anatomy: A, style: S, measures, ok: G.ok && A.ok && S.ok };
}
