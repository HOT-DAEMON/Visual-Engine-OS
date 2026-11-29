import type { BodyInput, NeckAnchor } from '../body';
import { bodyFrame } from '../body/frame';
import { reveal, tierOf } from '../body/muscle-tiers';
import { BodyParams } from '../body/types';
import type { Volume, VolumeSet } from '../body/volume';
import { handShot, type HandPx } from './hand-render';
import type { VCheck } from './volume';

const chk = (id: string, layer: VCheck['layer'], ok: boolean, detail: string): VCheck => ({ id, layer, ok, detail });
type V3 = { x: number; y: number; z: number };
const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z, len = (a: V3): number => Math.hypot(a.x, a.y, a.z);
const mean = (v: Volume): V3 => ({ x: v.stations.reduce((s, q) => s + q.c.x, 0) / v.stations.length, y: v.stations.reduce((s, q) => s + q.c.y, 0) / v.stations.length, z: v.stations.reduce((s, q) => s + q.c.z, 0) / v.stations.length });
const first = (v: Volume): V3 => v.stations[0]!.c, last = (v: Volume): V3 => v.stations[v.stations.length - 1]!.c;
/** Distance d'un point à la DROITE (a,b), et abscisse t le long de a→b. */
const distLine = (p: V3, a: V3, b: V3): number => { const ab = sub(b, a), t = dot(sub(p, a), ab) / (dot(ab, ab) || 1e-9), q = { x: a.x + t * ab.x - p.x, y: a.y + t * ab.y - p.y, z: a.z + t * ab.z - p.z }; return len(q); };
const angle = (u: V3, v: V3): number => (Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v) || 1e-9)))) * 180) / Math.PI;
/** Pixels dont la couleur change de plus de 12/255 entre deux rendus. Renvoie -1 si les deux images n'ont PAS le même cadrage (taille différente) : une comparaison pixel à pixel serait alors fausse (cas d'un volume qui dépasse de la silhouette). */
function changed(P: HandPx, Q: HandPx): number { if (P.pixels.w !== Q.pixels.w || P.pixels.h !== Q.pixels.h) return -1; const A = P.pixels.rgba, B = Q.pixels.rgba; let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i]! - B[i]!) + Math.abs(A[i + 1]! - B[i + 1]!) + Math.abs(A[i + 2]! - B[i + 2]!) > 12) n++; return n; }

/**
 * MAIN, ITÉRATION 10 — trois couches, mesures de `references/anatomy/ref-05-mains.jpg` (relevé manuel, ±6 px / 286 ; voir `measures.json`).
 *  GÉOMÉTRIE : chaque losange de tendon dorsal est dans le couloir de son doigt (écart transversal ≤ 0,6 × rayon du doigt, mesuré dans le sens index → auriculaire) et à 0,42 L ± 0,06 L du poignet ; le métacarpien du pouce se raccorde à sa phalange proximale (≤ 0,6 rayon).
 *  ANATOMIE  : losange 0,096 × 0,16 L → allongement 1,4–2,2 (ref 1,67) ; thénar de 0,30–0,45 L de long (ref 0,40) ; pouce écarté de l'index de 15–75° et son bout plus loin de l'axe du majeur que sa base (il ne se replie pas sur la paume).
 *  STYLE     : retirer les losanges change l'image de dos ; retirer le coussinet palmaire change l'image de face ; palier 2 non atteint → non applicable, non prouvé. Images : main et avant-bras L seuls (`hand-render.ts`).
 */
export function handChecks10(set: VolumeSet, raw: BodyInput, a: NeckAnchor): VCheck[] {
  const out: VCheck[] = [], g = (id: string) => set.byId.get(id), f = bodyFrame(BodyParams.parse(raw), a), L = f.arm.hand, rows: string[] = [];
  const sides = ['L', 'R'] as const, wrist = (sd: string): V3 | null => { const w = g(`joint.wrist.${sd}`); return w ? mean(w) : null; };
  let bad = 0, offLane = 0, offLevel = 0;
  for (const sd of sides) {
    const w = wrist(sd), i1 = g(`finger.1.1.${sd}`), p1 = g(`finger.4.1.${sd}`);
    if (!w || !i1 || !p1) { bad++; continue; }
    const m1 = g(`finger.2.1.${sd}`);
    if (!m1) { bad++; continue; }
    // Sens transversal = index → auriculaire, rendu PERPENDICULAIRE à l'axe poignet → majeur (sinon la composante longitudinale, 8° ici, fausse l'écart des losanges, situés 0,24 paume en arrière des doigts).
    const fa0 = sub(first(m1), w), fl = len(fa0) || 1e-9, fa = { x: fa0.x / fl, y: fa0.y / fl, z: fa0.z / fl }, ac = sub(first(p1), first(i1)), pr = dot(ac, fa), ac2 = { x: ac.x - pr * fa.x, y: ac.y - pr * fa.y, z: ac.z - pr * fa.z }, an = len(ac2) || 1e-9, rad = { x: ac2.x / an, y: ac2.y / an, z: ac2.z / an };
    for (let k = 1; k <= 4; k++) {
      const d = g(`diamond.${k}.${sd}`), fv = g(`finger.${k}.1.${sd}`);
      if (!d || !fv) { bad++; continue; }
      const c = mean(d), rr = fv.stations[0]!.a, lane = Math.abs(dot(sub(c, first(fv)), rad)) / rr, lvl = len(sub(c, w)) / L;
      if (lane > 0.6) offLane++;
      if (Math.abs(lvl - 0.42) > 0.06) offLevel++;
      if (sd === 'L') rows.push(`${k}: ${lane.toFixed(2)} r / ${lvl.toFixed(2)} L`);
    }
  }
  out.push(chk('hand.geo.diamonds-placed', 'geometry', bad === 0 && offLane === 0 && offLevel === 0, `losanges (4 par main) : hors du couloir de leur doigt (écart transversal ≤ 0,6 rayon) ${offLane}, hors niveau 0,42 L ± 0,06 ${offLevel}, manquants ${bad} ; main L (écart / niveau) ${rows.join(' · ')}`));
  // Les losanges restent DANS la paume : bord latéral (|écart transversal| + demi-largeur) ≤ demi-largeur de la paume au même niveau. La 1re version dépassait de la silhouette (2,4 unités), visible comme des dents au bord de la main.
  let outside = 0, worst = 0;
  for (const sd of sides) {
    const pal = g(`palm.${sd}`), i1 = g(`finger.1.1.${sd}`), p1 = g(`finger.4.1.${sd}`), m1 = g(`finger.2.1.${sd}`), w = wrist(sd);
    if (!pal || !i1 || !p1 || !m1 || !w) { outside++; continue; }
    const fa0 = sub(first(m1), w), fl = len(fa0) || 1e-9, fa = { x: fa0.x / fl, y: fa0.y / fl, z: fa0.z / fl }, ac = sub(first(p1), first(i1)), pr = dot(ac, fa), ac2 = { x: ac.x - pr * fa.x, y: ac.y - pr * fa.y, z: ac.z - pr * fa.z }, an = len(ac2) || 1e-9, rad = { x: ac2.x / an, y: ac2.y / an, z: ac2.z / an };
    const c0 = pal.stations[0]!.c, ax = sub(pal.stations[pal.stations.length - 1]!.c, c0), a2 = dot(ax, ax) || 1e-9;
    for (let k = 1; k <= 4; k++) {
      const d = g(`diamond.${k}.${sd}`);
      if (!d) { outside++; continue; }
      for (const q of d.stations) {
        const t = Math.max(0, Math.min(1, dot(sub(q.c, c0), ax) / a2)), pos = t * (pal.stations.length - 1), i = Math.min(pal.stations.length - 2, Math.floor(pos)), ps = pal.stations, half = ps[i]!.a + (ps[i + 1]!.a - ps[i]!.a) * (pos - i);
        const mid = { x: c0.x + ax.x * t, y: c0.y + ax.y * t, z: c0.z + ax.z * t }, edge = (Math.abs(dot(sub(q.c, mid), rad)) + q.a) / half;
        worst = Math.max(worst, edge);
        if (edge > 1) outside++;
      }
    }
  }
  out.push(chk('hand.geo.diamonds-inside-palm', 'geometry', outside === 0, `bord latéral des losanges / demi-largeur de la paume : pire cas ${worst.toFixed(2)} (≤ 1,00) ; stations au-dehors ou volumes manquants ${outside}`));
  const att = sides.map((sd) => { const m = g(`thumb-metacarpal.${sd}`), p = g(`finger.0.1.${sd}`); return m && p ? len(sub(last(m), first(p))) / p.stations[0]!.a : 99; });
  out.push(chk('hand.geo.thumb-metacarpal-attached', 'geometry', att.every((q) => q <= 0.6), `métacarpien du pouce → phalange proximale : ${att.map((q) => q.toFixed(2)).join(' / ')} rayon (≤ 0,6)`));
  const d1 = g('diamond.2.L'), th = g('thenar.L'), w = wrist('L');
  if (d1 && th && w) {
    const wd = d1.stations.reduce((m, q) => Math.max(m, q.a), 0) * 2, ht = len(sub(last(d1), first(d1))), asp = ht / wd, tl = len(sub(last(th), first(th))) / L;
    out.push(chk('hand.ana.diamond-aspect', 'anatomy', asp >= 1.4 && asp <= 2.2, `allongement du losange (hauteur/largeur) ${asp.toFixed(2)} (1,4–2,2 ; ref-05 : 1,67)`));
    out.push(chk('hand.ana.thenar-length', 'anatomy', tl >= 0.3 && tl <= 0.45, `thénar de ${tl.toFixed(2)} L de long (0,30–0,45 ; ref-05 : 0,40)`));
  } else out.push(chk('hand.ana.diamond-aspect', 'anatomy', false, 'losange ou thénar manquant'));
  const t1 = g('finger.0.1.L'), i1 = g('finger.1.1.L'), m1 = g('finger.2.1.L'), t3 = g('finger.0.3.L');
  if (t1 && i1 && m1 && t3) {
    const ab = angle(sub(last(t1), first(t1)), sub(last(i1), first(i1))), dB = distLine(first(t1), first(m1), last(m1)), dT = distLine(last(t3), first(m1), last(m1));
    out.push(chk('hand.ana.thumb-abduction', 'anatomy', ab >= 15 && ab <= 75 && dT > dB, `pouce écarté de l'index de ${ab.toFixed(0)}° (15–75°) ; bout à ${(dT / L).toFixed(2)} L de l'axe du majeur, base à ${(dB / L).toFixed(2)} L (le bout doit être plus loin)`));
  } else out.push(chk('hand.ana.thumb-abduction', 'anatomy', false, 'phalanges du pouce, index ou majeur manquantes'));
  const dm = g('diamond.1.L'), want = dm ? reveal(tierOf(set.measures.vis as number), dm.tier ?? 0) >= 0.04 : false;
  if (!want) out.push(chk('hand.sty.diamonds-visible', 'style', true, `non applicable : palier ${dm?.tier} non atteint à vis = ${(set.measures.vis as number).toFixed(2)} ; géométrie et anatomie contrôlées, style NON prouvé visuellement`));
  else { const n = changed(handShot(set, 180, 'd1'), handShot(set, 180, 'd0', /^diamond\./)); out.push(chk('hand.sty.diamonds-visible', 'style', n >= 120, n < 0 ? 'cadrage différent avec et sans losanges : comparaison impossible' : `retirer les losanges change ${n} pixels sur la main et l’avant-bras L vus de dos (≥ 120 ; observé 251–311 sur 6 archétypes)`)); }
  const np = changed(handShot(set, 0, 'p1'), handShot(set, 0, 'p0', /^palm-pad\./));
  out.push(chk('hand.sty.palm-pad-visible', 'style', np >= 150, np < 0 ? 'cadrage différent avec et sans coussinet : comparaison impossible' : `retirer le coussinet palmaire change ${np} pixels sur la main et l’avant-bras L vus de face (≥ 150 ; observé 309–487 sur 13 archétypes)`));
  return out;
}
