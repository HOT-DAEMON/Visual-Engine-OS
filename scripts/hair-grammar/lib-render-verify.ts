import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ensureGenerated, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { getRepresentation, registerRepresentation } from '../../src/hair-grammar/repr/registry';
import { fitYaw } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { posedFace } from '../../src/face/pose';

/**
 * COUCHE DE VÉRIFICATION DE RENDU, toutes familles (passe 26, docs/HAIR-RENDER-VERIFY-GEN.md ; généralise `verify-render-braid.ts` de la passe 25). La couche MODÈLE ne voit pas ce que le moteur peint : chaque graine est rendue DEUX fois
 * sur le même visage (avec la coiffure, puis crâne nu) ; masque de coiffure = pixels qui diffèrent (somme des canaux > 24). Trois familles de contrôles, tous mesurés sur le rendu :
 *  GÉOMÉTRIE : pas de TROU (fond enclos, absent crâne nu : ≤ max(3 px, `maxHoleShare` × surface) — les boucles ouvertes laissent voir le fond (puff 0,2 %), un interstice de lentille au bord d'une tresse aussi (0,03 %), pas une masse pleine) ; silhouette d'un seul tenant (≤ `maxComps`) ; emprise raisonnable (largeur coiffure ≤ `maxWidthRatio` × largeur de peau) ;
 *  ANATOMIE  : rien sur le centre du visage (yeux → bouche) ; la coiffure COUVRE LE SOMMET (≥ `minCrown` des colonnes centrales de peau ont de la coiffure au-dessus du front : pas de crâne nu) ; tresses sous le menton (`hangs`) ; symétrie gauche/droite de la masse (`maxAsym`, famille symétrique seulement) ;
 *  STYLE     : pas de blanc (reflet > 215 ≤ 0,5 % : max mesuré 0,33 % sur 4 visages × 24 graines) ; ≥ 6 niveaux de luminance ; contraste σ ≥ 8 ; ACCORD DE TEINTE : écart-type circulaire des teintes des pixels chromatiques ≤ `maxHueSd` (couleur unie) — un dégradé racine → pointe l'assouplit (`gradient: true`).
 * Les seuils par famille (`EXPECT`) sont fixés APRÈS mesure sur les graines 1-24 (docs/HAIR-RENDER-VERIFY-GEN.md), pas devinés.
 */
export interface Expect { readonly maxComps: number; readonly hangs: boolean; readonly maxAsym: number; readonly minCrown: number; readonly maxWidthRatio: number; readonly maxHueSd: number; readonly maxHoleShare: number; readonly maxWhite?: number; readonly maxAcc?: number; readonly maxHighHoles?: number }
export const EXPECT: Readonly<Record<GenFamily, Expect>> = {
  puff: { maxComps: 3, hangs: false, maxAsym: 0.45, minCrown: 0.7, maxWidthRatio: 3.2, maxHueSd: 14, maxHoleShare: 0.002 },
  twin: { maxComps: 4, hangs: false, maxAsym: 0.4, minCrown: 0.0, maxWidthRatio: 3.2, maxHueSd: 14, maxHoleShare: 0.0003 },
  braid: { maxComps: 4, hangs: true, maxAsym: 1, minCrown: 0.7, maxWidthRatio: 3.2, maxHueSd: 14, maxHoleShare: 0.0003 },
  // hime (passe 29) : seuils fixés APRÈS mesure sur les graines 1-40 (docs/HAIR-HIME-FAMILY.md). Trous : ≤ 97 px (0,33 %) mesurés = blancs d'œil proches de la couleur du fond (vérifié sur l'image : aucune brèche dans la coiffure) ; blanc : max 0,52 % mesuré = pixels de bord anti-crénelés des rideaux fins (59 px épars, aucun reflet > 215 : localisés par rangée), seuil 0,6 % ; accessoires : 56-66 % (la matière de la famille EST faite d'accessoires : cf. profile.ts).
  hime: { maxComps: 4, hangs: false, maxAsym: 0.5, minCrown: 0.7, maxWidthRatio: 3.2, maxHueSd: 14, maxHoleShare: 0.004, maxAcc: 0.7, maxWhite: 0.006 },
  // sleek (passe 30) : seuils fixés APRÈS mesure sur les graines 1-40 (docs/HAIR-SLEEK-FAMILY.md). « Blanc » : max 2,43 % mesuré (graines 17, 23 : longs rideaux, beaucoup de bord) ; vérifié sur l image : ce sont des pixels de BORD anti-crénelés (fond clair mêlé à la pointe, à 2 px du fond) autour des pointes effilées, pas des reflets (le plus clair des reflets : gris 235 → luminance ≈ 97)
  sleek: { maxComps: 4, hangs: false, maxAsym: 0.45, minCrown: 0.7, maxWidthRatio: 3.2, maxHueSd: 14, maxHoleShare: 0.004, maxAcc: 0.99, maxWhite: 0.03 },
  // bob (passe 31) : seuils fixés APRÈS mesure sur les graines 1-40 (visage 321, 700 px ; docs/HAIR-BOB-FAMILY.md), avec marge. Mesuré (visage 321) : 1 composante ; sur le visage 900 les sourcils comptent comme composantes, comme pour sleek (3-4 : même mesure, hors coiffure ; seuil 4 aligné) ; ≤ 3 trous (3 px), asymétrie ≤ 0,113 (carré quasi symétrique : ourlet ±0,09 H), largeur/hauteur ≤ 1,70, blanc ≤ 0,4 %, part d'accessoires ≤ 0,76, sommet couvert à 100 %. Les seuils de `sleek` (asym 0,45, blanc 3 %) seraient laxistes ici : ils laisseraient passer un côté disparu.
  bob: { maxComps: 4, hangs: false, maxAsym: 0.2, minCrown: 0.9, maxWidthRatio: 2.2, maxHueSd: 14, maxHoleShare: 0.001, maxAcc: 0.9, maxWhite: 0.01 },
  // wavybob / wavylong (passe 33) : seuils fixés APRÈS mesure sur les graines 1-24 × visages 321 et 900 (700 px, 48 rendus par famille ; docs/HAIR-PASS33-WAVY.md), marge ≈ 15-20 %. Mesuré wavybob : 1 composante, ≤ 19 px de trou, asymétrie ≤ 0,079, largeur/peau ≤ 1,67, blanc ≤ 0,28 %, accessoires 31-58 % ; wavylong : ≤ 22 px, asymétrie ≤ 0,102, largeur ≤ 1,74, blanc ≤ 0,17 %, accessoires 25-45 %.
  wavybob: { maxComps: 4, hangs: false, maxAsym: 0.15, minCrown: 0.9, maxWidthRatio: 1.95, maxHueSd: 14, maxHoleShare: 0.001, maxAcc: 0.7, maxWhite: 0.008 },
  wavylong: { maxComps: 4, hangs: false, maxAsym: 0.2, minCrown: 0.9, maxWidthRatio: 2.05, maxHueSd: 14, maxHoleShare: 0.001, maxAcc: 0.6, maxWhite: 0.006 },
  // sweep (passes 47-48) : REMESURÉ en passe 48 sur les graines 1-24 × visages 321 et 900 (700 px) : 1 composante, asymétrie ≤ 0,283 (balayage d'un côté, oreille dégagée), largeur/peau ≤ 1,57, blanc ≤ 0,13 %,
  // pièces ≤ 0,61 (la matière de la famille est faite de pièces), sommet 100 %, teintes σ ≤ 2,7°. Seuils resserrés avec ~15-50 % de marge (garde-fous de régression, pas des juges de beauté).
  // Fond enclos : ≤ 0,6 % de la surface (max mesuré 0,43 % : intervalles VOULUS entre les mèches sous le menton), mais AUCUN trou au-dessus du menton (`maxHighHoles`).
  // passe 52 : côté balayé évasé, côté raie étroit et court (asymétrie VOULUE, réf. 05) : remesuré sur les mêmes 48 rendus, asymétrie ≤ 0,43, emprise ≤ 1,91, trous ≤ 49 px, aucun au-dessus du menton.
  sweep: { maxComps: 2, hangs: false, maxAsym: 0.48, minCrown: 0.98, maxWidthRatio: 2.0, maxHueSd: 8, maxHoleShare: 0.006, maxAcc: 0.75, maxWhite: 0.004, maxHighHoles: 3 },
  buns: { maxComps: 6, hangs: false, maxAsym: 0.45, minCrown: 0.0, maxWidthRatio: 3.2, maxHueSd: 14, maxHoleShare: 0.0003, maxAcc: 0.2 },
};
export interface Metrics { holes: number; comps: number; centerCover: number; crownCover: number; widthRatio: number; asym: number; lowestBelowChin: number; white: number; levels: number; sd: number; hueSd: number; hairPx: number; accShare: number; holeAt?: string; highHoles: number }
export interface Shot { rgba: Uint8Array; w: number; h: number; png: Buffer; chinPx: number }
export interface RenderOpts { /** Rend la coiffure SANS ses accessoires (liens, reflets) : sert à isoler leur contribution (passe 28). */ plain?: boolean; faceSeed?: number; width?: number; color?: string; look?: { tipColor: string; tipReach: number }; /** Lacet imposé (passe 52) : tête nue ET coiffée sont posées pareil. */ yawDeg?: number }
const BG = [0xef, 0xec, 0xe6] as const;
/** Les visages aléatoires tirent AUSSI un `look` (pointes/mi-longueur colorées), une `appearance`, une couleur de racine et des reflets : pour juger la GÉOMÉTRIE d'une famille on les neutralise (couleur unie `color`, sans reflet), sinon l'accord de teinte jugerait le tirage du visage (visage 900 : pointes vertes) et non la coiffure. */
const NEUTRAL = (h: Record<string, unknown>): Record<string, unknown> => { const { look: _l, appearance: _a, rootColor: _r, ...rest } = h; void _l; void _a; void _r; return { ...rest, highlight: 0 }; };
export function renderShot(family: GenFamily, seed: number, bald: boolean, o: RenderOpts = {}): Shot {
  const rep0 = ensureGenerated(family, seed); let rep = rep0;
  if (o.plain && (rep0.faithful as RibbonProfile).accessories) { const pid = `${rep0.id}:plain`; rep = getRepresentation(pid) ?? ((): typeof rep0 => { const { accessories: _a, ...rest } = rep0.faithful as RibbonProfile; void _a; const r = { ...rep0, id: pid, faithful: rest as RibbonProfile } as typeof rep0; registerRepresentation(r); return r; })(); }
  const P = rep.faithful as RibbonProfile; const color = o.color ?? '#2a1d18';
  const f = generateRandomFace(o.faceSeed ?? 321, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  if (!bald) { const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm); host.face = { ...host.face, headPose: { yawDeg: o.yawDeg ?? fit.yawDeg }, hair: { ...NEUTRAL(host.face.hair as Record<string, unknown>), ...(o.look ? { look: o.look } : {}), reference: { id: rep.id, layers: 'ribbons' } } }; }
  else if (o.yawDeg !== undefined) host.face = { ...host.face, headPose: { yawDeg: o.yawDeg } };
  const lmP = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const px0 = (o.width ?? 700) / 860; const chinPx = (470 + 0.62 * lmP.chinY) * px0;
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  const r = new Resvg(sc.svg, { fitTo: { mode: 'width', value: o.width ?? 700 } }).render(); return { rgba: r.pixels as unknown as Uint8Array, w: r.width, h: r.height, png: r.asPng(), chinPx };
}
const px = (p: Uint8Array, i: number): [number, number, number] => [p[i] as number, p[i + 1] as number, p[i + 2] as number];
const lumOf = (p: Uint8Array, i: number): number => { const [r, g, b] = px(p, i); return 0.299 * r + 0.587 * g + 0.114 * b; };
const isBg = (p: Uint8Array, i: number): boolean => { const [r, g, b] = px(p, i); return Math.abs(r - BG[0]) < 6 && Math.abs(g - BG[1]) < 6 && Math.abs(b - BG[2]) < 6; };
function components(mask: Uint8Array, w: number, h: number): number {
  const seen = new Uint8Array(w * h); let n = 0; const st: number[] = [];
  for (let s = 0; s < w * h; s++) { if (!mask[s] || seen[s]) continue; let size = 0; st.push(s); seen[s] = 1;
    while (st.length) { const q = st.pop() as number; size++; const x = q % w; const y = (q - x) / w; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const X = x + dx; const Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (mask[k] && !seen[k]) { seen[k] = 1; st.push(k); } } }
    if (size > 40) n++; }
  return n;
}
/** Pixels de fond ENCLOS (non reliés au bord par du fond ; on traverse aussi les pixels clairs : un goulot d'un pixel dû à l'anti-crénelage n'est pas un trou). */
function enclosed(R: Shot): Uint8Array {
  const { w, h } = R; const reach = new Uint8Array(w * h); const st: number[] = []; const push = (x: number, y: number): void => { const k = y * w + x; if (!reach[k] && lumOf(R.rgba, 4 * k) > 190) { reach[k] = 1; st.push(k); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); } for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (st.length) { const q = st.pop() as number; const x = q % w; const y = (q - x) / w; if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1); }
  const o = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) if (isBg(R.rgba, 4 * k) && !reach[k]) o[k] = 1; return o;
}
/** `C` (facultatif) : la même coiffure SANS accessoires ; les pixels qu'ils changent (liens colorés, reflets) sont exclus de l'accord de teinte (ils ont leur couleur propre, par construction) et comptés dans `accShare`. */
export function measure(A: Shot, B: Shot, C?: Shot): Metrics & { mask: Uint8Array } {
  const { w, h } = A; const hair = new Uint8Array(w * h); const lum: number[] = []; const hues: number[] = []; let acc = 0; let total = 0;   // `lum`, `hues` : pixels de CHEVEUX seuls (hors accessoires : leur couleur et leur clarté leur sont propres)
  
  for (let k = 0; k < w * h; k++) { const i = 4 * k; const a = px(A.rgba, i); const b = px(B.rgba, i); if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 24) { hair[k] = 1; total++; const own = C ? px(C.rgba, i) : a; if (C && Math.abs(a[0] - own[0]) + Math.abs(a[1] - own[1]) + Math.abs(a[2] - own[2]) > 24) { acc++; continue; } lum.push(lumOf(A.rgba, i));
    const mx = Math.max(...a); const mn = Math.min(...a); if (mx - mn > 24 && mx > 40) { const d = mx - mn; const hh = mx === a[0] ? ((a[1] - a[2]) / d) % 6 : mx === a[1] ? (a[2] - a[0]) / d + 2 : (a[0] - a[1]) / d + 4; hues.push((((hh * 60) % 360) + 360) % 360); } } }
  const eA = enclosed(A); const eB = enclosed(B); let holes = 0; let holeAt = ''; let highHoles = 0; for (let k = 0; k < w * h; k++) if (eA[k] && !eB[k]) { if (!holes) holeAt = `${k % w},${Math.floor(k / w)}`; holes++; if (Math.floor(k / w) < A.chinPx) highHoles++; }
  // tête nue : pixels non-fond du rendu crâne nu AU-DESSUS du menton (repère du moteur : indépendant de la couleur de peau) ; y1 = menton
  let x0 = w, x1 = 0, y0 = h; const y1 = Math.round(B.chinPx); for (let k = 0; k < w * Math.min(h, y1); k++) { const i = 4 * k; if (!isBg(B.rgba, i)) { const x = k % w; const y = (k - x) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); } }
  const cx = (x0 + x1) / 2; const bw = (x1 - x0) * 0.15; const by0 = y0 + (y1 - y0) * 0.45; const by1 = y0 + (y1 - y0) * 0.75; let cov = 0; let tot = 0;
  for (let y = Math.round(by0); y < by1; y++) for (let x = Math.round(cx - bw); x < cx + bw; x++) { tot++; if (hair[y * w + x]) cov++; }
  // sommet : colonnes centrales (± 25 % de la largeur de peau) ; la coiffure doit toucher la zone [sommet − 12 % hauteur, sommet + 12 %]
  let crownHit = 0; let crownCols = 0; const hy = Math.round((y1 - y0) * 0.12);
  for (let x = Math.round(cx - (x1 - x0) * 0.25); x <= cx + (x1 - x0) * 0.25; x++) { crownCols++; let hit = false; for (let y = Math.max(0, y0 - hy); y <= y0 + hy && !hit; y++) if (hair[y * w + x]) hit = true; if (hit) crownHit++; }
  let hx0 = w, hx1 = 0, lowest = 0, left = 0, right = 0; for (let k = 0; k < w * h; k++) if (hair[k]) { const x = k % w; const y = (k - x) / w; hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); lowest = Math.max(lowest, y); if (x < cx) left++; else right++; }
  const mu = lum.reduce((s, l) => s + l, 0) / Math.max(1, lum.length); const sd = Math.sqrt(lum.reduce((s, l) => s + (l - mu) ** 2, 0) / Math.max(1, lum.length));
  // écart-type circulaire des teintes (°) : R = |moyenne des vecteurs unitaires|, sd = √(−2 ln R)
  const cs = hues.reduce((s, t) => s + Math.cos((t * Math.PI) / 180), 0) / Math.max(1, hues.length); const sn = hues.reduce((s, t) => s + Math.sin((t * Math.PI) / 180), 0) / Math.max(1, hues.length); const R = Math.min(1, Math.hypot(cs, sn));
  return { holes, comps: components(hair, w, h), centerCover: cov / tot, crownCover: crownHit / Math.max(1, crownCols), widthRatio: (hx1 - hx0) / Math.max(1, x1 - x0), asym: Math.abs(left - right) / Math.max(1, left + right), lowestBelowChin: (lowest - y1) / Math.max(1, y1 - y0),
    white: lum.filter((l) => l > 215).length / Math.max(1, lum.length), levels: new Set(lum.map((l) => Math.floor(l / 16))).size, sd, hueSd: hues.length < 200 ? 0 : (Math.sqrt(-2 * Math.log(Math.max(R, 1e-9))) * 180) / Math.PI, hairPx: total, accShare: acc / Math.max(1, total), holeAt, highHoles, mask: hair };
}
/** Part la plus forte d'un ŒIL (ellipse autour de sa position POSÉE) couverte par la coiffure, tête nue `B` contre tête coiffée `A` (passe 52 : tête tournée, l'œil se déplace sous la frange). */
export function eyeCover(A: Shot, B: Shot, faceSeed: number, yawDeg: number): number {
  const host = generateRandomFace(faceSeed, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color: '#2a1d18', seed: 4 } } as never).objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const posed = posedFace(lm, yawDeg); const s = A.w / 860; let worst = 0;
  for (const id of ['eyeL', 'eyeR']) {
    const n = posed.nodes.get(id)!; const cx = (430 + 0.62 * n.x) * s; const cy = (470 + 0.62 * n.y) * s; const rx = 0.085 * lm.W * 0.62 * s * Math.max(0.4, n.scaleX); const ry = 0.04 * lm.W * 0.62 * s;
    let covered = 0; let total = 0;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue; const i = 4 * (y * A.w + x); total++;
      const a = px(A.rgba, i); const b = px(B.rgba, i); if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 24) covered++;
    }
    worst = Math.max(worst, covered / Math.max(1, total));
  }
  return worst;
}
export function issuesOf(m: Metrics, family: GenFamily, opts: { gradient?: boolean } = {}): string[] {
  const e = EXPECT[family]; const out: string[] = [];
  if (m.holes > Math.max(3, e.maxHoleShare * m.hairPx)) out.push(`géométrie: ${m.holes} px de fond enclos (trou) vers ${m.holeAt ?? '?'}`); if (m.comps > e.maxComps) out.push(`géométrie: ${m.comps} composantes (> ${e.maxComps})`); if (m.widthRatio > e.maxWidthRatio) out.push(`géométrie: emprise ${m.widthRatio.toFixed(2)} × la peau (> ${e.maxWidthRatio})`);
  if (e.maxHighHoles !== undefined && m.highHoles > e.maxHighHoles) out.push(`géométrie: ${m.highHoles} px de fond enclos AU-DESSUS du menton (> ${e.maxHighHoles})`);
  if (m.centerCover > 0.01) out.push(`anatomie: coiffure sur ${(100 * m.centerCover).toFixed(1)} % du centre du visage`); if (m.crownCover < e.minCrown) out.push(`anatomie: sommet couvert à ${(100 * m.crownCover).toFixed(0)} % (< ${100 * e.minCrown} %)`);
  if (e.hangs && m.lowestBelowChin < 0.15) out.push('anatomie: les tresses ne descendent pas sous le menton'); if (m.asym > e.maxAsym) out.push(`anatomie: masse asymétrique ${m.asym.toFixed(2)} (> ${e.maxAsym})`);
  if (m.white > (e.maxWhite ?? 0.005)) out.push(`style: ${(100 * m.white).toFixed(2)} % de pixels blancs`); if (m.levels < 6) out.push(`style: ${m.levels} niveaux de luminance < 6`); if (m.sd < 8) out.push(`style: écart-type ${m.sd.toFixed(1)} < 8`);
  if (e.maxAcc !== undefined && m.accShare > e.maxAcc) out.push(`style: accessoires (liens, reflets) sur ${(100 * m.accShare).toFixed(1)} % de la coiffure (> ${100 * e.maxAcc} %)`);
  if (!opts.gradient && m.hueSd > e.maxHueSd) out.push(`style: teintes dispersées (σ ${m.hueSd.toFixed(0)}° > ${e.maxHueSd}°) sur couleur unie`);
  return out;
}
