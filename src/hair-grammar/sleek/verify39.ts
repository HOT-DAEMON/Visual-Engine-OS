import type { RibbonProfile } from '../ribbon';
import { AXIS_U, CROWN_V } from '../puff/puff';
import { selfCrossings } from '../buns/verify';
import type { SleekBuild } from './build';
import { ROUGH_RANGES } from './rough';
import type { SleekSpec } from './spec';
import type { SleekIssue } from './verify';

/**
 * COUCHE DE VÉRIFICATION DE LA PASSE 39 (espace des descripteurs, sur la SORTIE : jamais sur la spécification), branchée par `verifySleek` quand `S.p39` existe.
 * — FAMILLE : les descripteurs `p39` sont dans `ROUGH_RANGES` ; fentes de frange mesurées sur le bord de l'ouverture comme sur la référence 60 (`slitStats`) : profondeur max ≤ `SLIT39.maxDepth` (hors raie), au moins `minN` fentes ;
 *   reflets de calotte fragmentés (`capStats`) : ≥ `minPieces` morceaux (mesuré 20-55), gains non tous égaux (cv ≥ `minGainCv` ; mesuré 0,039-0,21 sur 200 graines).
 * — ANATOMIE : l'ombre portée sur la peau (`*-skin-cast`) est CONFINÉE à l'ouverture du visage (elle porte `clip`) et décalée d'au plus 0,03 H ; le bord intérieur des rideaux (dégagement du visage) n'est jamais déplacé (vérifié par `verifySleek`).
 * — GÉOMÉTRIE : anneaux d'ombre simples.
 * — STYLE : fentes ni toutes identiques (cv de profondeur ≥ `minCv`) ni en dents de scie régulières (espacement non constant).
 * Bornes MESURÉES sur 120 graines (scripts/hair-grammar/measure-pass39-bounds.ts : profondeur max hors raie 0,030-0,091 H, cv 0,24-0,82, cv d'espacement 0,135-0,46 ; réf. 60 : max 0,049, cv 0,9), bornes = extrêmes mesurés ± marge ; docs/HAIR-PASS39.md.
 */
export const SLIT39 = { maxDepth: 0.1, partZone: 0.06, minN: 4, minCv: 0.18, minPieces: 4, minGainCv: 0.03, castShift: 0.03 } as const;
const CAP_HL = /^(crown|bang-back|bang)-hl$/;
const mean = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const cvOf = (a: readonly number[]): number => { const m = mean(a); return m > 1e-9 ? Math.sqrt(mean(a.map((x) => (x - m) ** 2))) / m : 0; };

export interface SlitStats { readonly n: number; readonly max: number; readonly med: number; readonly cv: number; readonly maxOffPart: number; readonly spacingCv: number }
/** Fentes du bord haut de l'ouverture (même méthode que `measure-pass39.py` : bord plat = percentile 85 glissant sur 0,24 H, fente = bord plat − bord, pic > 0,0066 H). */
export function slitSeries(op: readonly (readonly number[])[]): { xs: number[]; ts: number[]; depth: number[]; pk: number[] } {   // passe 40 : série factorisée pour mesurer aussi la largeur et la forme des fentes (verify40.ts) ; mêmes valeurs qu'avant
  const pts = op.filter((p) => Math.abs(p[0] as number) < 0.3).sort((a, b) => (a[0] as number) - (b[0] as number)); const xs: number[] = []; const ts: number[] = [];
  for (let s = -0.28; s <= 0.28; s += 0.004) { let best = -9; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i] as readonly number[]; const b = pts[i + 1] as readonly number[]; if (s >= (a[0] as number) && s <= (b[0] as number) && (b[0] as number) > (a[0] as number)) { const t = (a[1] as number) + ((s - (a[0] as number)) / ((b[0] as number) - (a[0] as number))) * ((b[1] as number) - (a[1] as number)); if (t > best) best = t; } } if (best > -9) { xs.push(s); ts.push(best); } }
  const win = 30; const depth = ts.map((t, i) => { const w = ts.slice(Math.max(0, i - win), i + win + 1).sort((a, b) => a - b); return (w[Math.floor(w.length * 0.85)] as number) - t; });
  const pk: number[] = []; for (let i = 2; i < depth.length - 2; i++) if ((depth[i] as number) > 0.0066 && (depth[i] as number) >= (depth[i - 1] as number) && (depth[i] as number) > (depth[i + 1] as number) && (pk.length === 0 || i - (pk[pk.length - 1] as number) >= 3)) pk.push(i);
  return { xs, ts, depth, pk };
}
export function slitStats(op: readonly (readonly number[])[], partOff = 0): SlitStats {
  const { xs, depth, pk } = slitSeries(op);
  const d = pk.map((i) => depth[i] as number); const off = pk.filter((i) => Math.abs((xs[i] as number) - partOff) > SLIT39.partZone).map((i) => depth[i] as number); const sorted = [...d].sort((a, b) => a - b);
  const sp = pk.slice(1).map((i, k) => (xs[i] as number) - (xs[pk[k] as number] as number));
  return { n: d.length, max: Math.max(0, ...d), med: sorted[Math.floor(sorted.length / 2)] ?? 0, cv: cvOf(d), maxOffPart: Math.max(0, ...off), spacingCv: cvOf(sp) };
}
export interface CapStats { readonly pieces: number; readonly gainCv: number; readonly heightCv: number }
/** Morceaux de reflet de calotte de la sortie peinte : nombre, dispersion des gris (gain) et des hauteurs (épaisseur). */
export function capStats(P: RibbonProfile): CapStats {
  const hl = (P.accessories ?? []).filter((a) => CAP_HL.test(a.kind)); const hs = hl.map((a) => { const ys = a.ring.map((p) => p[1] - CROWN_V + 0 * AXIS_U); return Math.max(...ys) - Math.min(...ys); });
  return { pieces: hl.length, gainCv: cvOf(hl.map((a) => a.gray ?? 0)), heightCv: cvOf(hs) };
}

export function verifyPass39(S: SleekSpec, B: SleekBuild, P: RibbonProfile): SleekIssue[] {
  const out: SleekIssue[] = []; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); };
  const p = S.p39; if (!p) return out; const K = ROUGH_RANGES;
  const chk = (name: string, v: number, r: readonly [number, number]): void => { if (!(v >= r[0] - 1e-9 && v <= r[1] + 1e-9)) add('family', `p39.${name} ${v.toFixed(3)} hors de la plage ${r[0].toFixed(3)}…${r[1].toFixed(3)}`); };
  chk('cap.clusters', p.cap.clusters, K.clusters); chk('cap.cover', p.cap.cover, K.cover); chk('cap.wobble', p.cap.wobble, K.wobble); chk('cap.widthCv', p.cap.widthCv, K.widthCv); chk('cap.gainCv', p.cap.gainCv, K.gainCv);
  chk('fringe.slitMax', p.fringe.slitMax, K.slitMax); chk('fringe.deep', p.fringe.deep, K.deep); chk('fringe.tiny', p.fringe.tiny, K.tiny);
  chk('edge.amp', p.edge.amp, K.edgeAmp); chk('edge.cycles', p.edge.cycles, K.edgeCycles); chk('edge.from', p.edge.from, K.edgeFrom);
  chk('depth.plane', p.depth.plane, K.plane); chk('skin.s2', p.depth.skin.s2, K.skinS2); chk('skin.a1', p.depth.skin.a1, K.skinA1); chk('skin.a2', p.depth.skin.a2, K.skinA2); chk('skin.gray', p.depth.skin.gray, K.skinGray);
  if (!S.sweep && !S.wavy && !S.panel45) {   // passe 45 : en panneaux (réf. 04) le bord n'est pas la coupe à fentes de la 60 (verify45.ts) ; frange à mèches (le rideau et les ondulés ont leur propre bord : wavy/verify.ts)
    const L = slitStats(B.op, S.partOff);
    if (L.n < SLIT39.minN) add('family', `${L.n} fente(s) de frange : au moins ${SLIT39.minN} (un bord sans une fente est un bandeau)`);
    if (L.maxOffPart > SLIT39.maxDepth) add('family', `fente de ${L.maxOffPart.toFixed(3)} H (> ${SLIT39.maxDepth}) : un triangle, pas une fente (réf. 60 : max 0,049 H)`);
    if (L.n >= 4 && L.cv < SLIT39.minCv) add('style', `fentes de profondeur presque égale (cv ${L.cv.toFixed(2)} < ${SLIT39.minCv}) : dents de scie régulières`);
    if (L.n >= 4 && L.spacingCv < 0.08) add('style', `fentes équidistantes (cv d'espacement ${L.spacingCv.toFixed(2)}) : régulier`);
  }
  if (!S.wavy) { const C = capStats(P); if (C.pieces >= SLIT39.minPieces && C.gainCv < SLIT39.minGainCv) add('style', `reflets de calotte de même gain (cv ${C.gainCv.toFixed(3)} < ${SLIT39.minGainCv}) : un arc régulier`); if (C.pieces < SLIT39.minPieces) add('family', `${C.pieces} morceau(x) de reflet de calotte : au moins ${SLIT39.minPieces}`); }
  for (const a of P.accessories ?? []) if (a.kind.endsWith('-skin-cast')) {
    if (!a.clip) add('anatomy', `ombre portée sur la peau (${a.kind}) sans découpe : elle déborderait de l'ouverture du visage`);
    if (selfCrossings(a.ring.map((q) => [q[0], q[1]] as [number, number])) > 0) add('geometry', `ombre portée (${a.kind}) non simple`);
  }
  return out;
}
