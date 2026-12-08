import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, type SceneInput } from '../../src';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import { ensureGenerated, type GenFamily } from '../../src/hair-grammar/puff/generated';
import { fitYaw } from '../../src/hair-grammar/repr';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';

/**
 * VÉRIFICATION SUR LE RENDU (passe 25) — la couche modèle (`braid/verify.ts`) ne voit pas ce que le moteur peint : les fentes blanches vues sur les premières graines (masses de sens opposés qui s'annulaient en remplissage non nul)
 * passaient tout le contrôle de modèle. Chaque graine est rendue DEUX fois sur le même visage (avec la coiffure, puis crâne nu) ; le masque de coiffure = pixels qui diffèrent.
 *  GÉOMÉTRIE : aucun TROU — pixel couleur du fond entouré par la coiffure (pas relié au bord par des pixels de fond) ; silhouette d'un seul tenant (≤ 4 composantes, calotte + tresses) ;
 *  ANATOMIE  : la coiffure ne couvre pas le centre du visage (yeux → bouche : boîte centrale de la peau) ; elle descend plus bas que le menton (tresses pendantes) ;
 *  STYLE     : pas de blanc dans la coiffure (reflet > 215 de luminance ≤ 0,3 % des pixels) ; au moins 6 niveaux de luminance distincts (quantifiés à 16) ; contraste global (écart-type ≥ 8).
 * Usage : npx tsx scripts/hair-grammar/verify-render-braid.ts [graines=1..24] [graine-visage=321] [largeur=700]  → code de sortie 1 si un défaut.
 */
const a = process.argv.slice(2); const [lo, hi] = (a[0] ?? '1..24').split('..').map(Number) as [number, number]; const faceS = Number(a[1] ?? 321); const W = Number(a[2] ?? 700);
const BG = [0xef, 0xec, 0xe6] as const;
function render(seed: number, bald: boolean): { rgba: Uint8Array; w: number; h: number } {
  const rep = ensureGenerated('braid' as GenFamily, seed); const P = rep.faithful as RibbonProfile;
  const f = generateRandomFace(faceS, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color: '#2a1d18', seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  if (!bald) { const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(P, rep.anchor, lm); host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } }; }
  const sc = compileScene({ width: 860, height: 1100, background: '#efece6', objects: f.objects } as SceneInput); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  const r = new Resvg(sc.svg, { fitTo: { mode: 'width', value: W } }).render(); return { rgba: r.pixels as unknown as Uint8Array, w: r.width, h: r.height };
}
const isBg = (p: Uint8Array, i: number): boolean => Math.abs((p[i] as number) - BG[0]) < 6 && Math.abs((p[i + 1] as number) - BG[1]) < 6 && Math.abs((p[i + 2] as number) - BG[2]) < 6;
const isLight = (p: Uint8Array, i: number): boolean => 0.299 * (p[i] as number) + 0.587 * (p[i + 1] as number) + 0.114 * (p[i + 2] as number) > 190;
function components(mask: Uint8Array, w: number, h: number): number { const seen = new Uint8Array(w * h); let n = 0; const st: number[] = []; for (let s = 0; s < w * h; s++) { if (!mask[s] || seen[s]) continue; let size = 0; st.push(s); seen[s] = 1; while (st.length) { const q = st.pop() as number; size++; const x = q % w; const y = (q - x) / w; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const X = x + dx; const Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (mask[k] && !seen[k]) { seen[k] = 1; st.push(k); } } } if (size > 40) n++; } return n; }

const rows: string[] = []; let bad = 0;
for (let seed = lo; seed <= hi; seed++) {
  const A = render(seed, false); const B = render(seed, true); const { w, h } = A; const hair = new Uint8Array(w * h); const lum: number[] = [];
  for (let k = 0; k < w * h; k++) { const i = 4 * k; if (Math.abs((A.rgba[i] as number) - (B.rgba[i] as number)) + Math.abs((A.rgba[i + 1] as number) - (B.rgba[i + 1] as number)) + Math.abs((A.rgba[i + 2] as number) - (B.rgba[i + 2] as number)) > 24) { hair[k] = 1; lum.push(0.299 * (A.rgba[i] as number) + 0.587 * (A.rgba[i + 1] as number) + 0.114 * (A.rgba[i + 2] as number)); } }
  // trous : fond enclos (non relié au bord par du fond) PRÉSENT AVEC la coiffure et ABSENT crâne nu (le visage a ses propres reflets couleur de fond : 33 px sur ce visage, sans rapport avec la coiffure)
  const enclosed = (R: { rgba: Uint8Array }): Uint8Array => { const reach = new Uint8Array(w * h); const st: number[] = []; const push = (x: number, y: number): void => { const k = y * w + x; if (!reach[k] && isLight(R.rgba, 4 * k)) { reach[k] = 1; st.push(k); } };   /* on traverse aussi les pixels CLAIRS (anti-crénelage) : un goulot d'un pixel entre fond et fond n'est pas un trou */
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); } for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (st.length) { const q = st.pop() as number; const x = q % w; const y = (q - x) / w; if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1); }
    const o = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) if (isBg(R.rgba, 4 * k) && !reach[k]) o[k] = 1; return o; };
  const eA = enclosed(A); const eB = enclosed(B); let holes = 0; const hp: string[] = []; for (let k = 0; k < w * h; k++) if (eA[k] && !eB[k]) { holes++; if (hp.length < 3) hp.push(`(${k % w},${Math.floor(k / w)})`); }
  const comps = components(hair, w, h);
  // anatomie : boîte centrale de la peau (crâne nu) = 30 % de la largeur de peau, du 45 % au 85 % de sa hauteur
  let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let k = 0; k < w * h; k++) { const i = 4 * k; const r = B.rgba[i] as number; const g = B.rgba[i + 1] as number; const b = B.rgba[i + 2] as number; if (r > g + 12 && g > b - 4 && r > 110 && !isBg(B.rgba, i)) { const x = k % w; const y = (k - x) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const cx = (x0 + x1) / 2; const bw = (x1 - x0) * 0.15; const by0 = y0 + (y1 - y0) * 0.45; const by1 = y0 + (y1 - y0) * 0.75; let cov = 0; let tot = 0;
  for (let y = Math.round(by0); y < by1; y++) for (let x = Math.round(cx - bw); x < cx + bw; x++) { tot++; if (hair[y * w + x]) cov++; }
  let lowest = 0; for (let k = 0; k < w * h; k++) if (hair[k]) lowest = Math.max(lowest, (k - (k % w)) / w);
  const white = lum.filter((l) => l > 215).length / Math.max(1, lum.length); const lv = new Set(lum.map((l) => Math.floor(l / 16))).size; const mu = lum.reduce((s, l) => s + l, 0) / Math.max(1, lum.length); const sd = Math.sqrt(lum.reduce((s, l) => s + (l - mu) ** 2, 0) / Math.max(1, lum.length));
  const issues: string[] = [];
  if (holes > 3) issues.push(`géométrie: ${holes} px de fond enclos (trou) vers ${hp.join(' ')}`); if (comps > 4) issues.push(`géométrie: ${comps} composantes de coiffure (> 4)`);
  if (cov / tot > 0.01) issues.push(`anatomie: coiffure sur ${(100 * cov / tot).toFixed(1)} % du centre du visage`); if (lowest < y1 + 0.15 * (y1 - y0)) issues.push('anatomie: les tresses ne descendent pas sous le menton');
  if (white > 0.003) issues.push(`style: ${(100 * white).toFixed(2)} % de pixels blancs dans la coiffure`); if (lv < 6) issues.push(`style: ${lv} niveaux de luminance < 6`); if (sd < 8) issues.push(`style: écart-type ${sd.toFixed(1)} < 8`);
  if (issues.length) bad++; rows.push(`graine ${seed}: ${issues.length ? 'DÉFAUT — ' + issues.join(' ; ') : 'ok'}  (trous ${holes}, composantes ${comps}, couverture centre ${(100 * cov / tot).toFixed(2)} %, blanc ${(100 * white).toFixed(2)} %, niveaux ${lv}, σ ${sd.toFixed(1)})`);
}
console.log(rows.join('\n')); console.log(`${hi - lo + 1 - bad}/${hi - lo + 1} graines sans défaut de rendu`);
const out = process.env.RENDER_VERIFY_OUT; if (out) writeFileSync(out, rows.join('\n') + '\n');
process.exit(bad ? 1 : 0);
