import { crossings, inside, type P2 } from '../puff/kit';
import { selfCrossings } from '../buns/verify';
import { faceHalfAt } from '../puff/puff';
import { SWEEP_RANGES, type SweepHairSpec } from './spec';
import { sweepShape, type SweepShape } from './shape';
import { sweepFrame } from './guides';
import { guidePoints, onSheet, type Sheet } from '../sheet/surface';
import { endAngles, extentAt, maxTurn, openRuns, slenderness } from './verify-form';
import { prng } from '../vec';
import { LQ } from '../repr/palette-lacquer';

/**
 * VÉRIFICATION DE RENDU de la famille « nappe balayée » : cohérence GÉOMÉTRIQUE, ANATOMIQUE et de STYLE, sur la géométrie (repère s, t). Les seuils sont des GARDE-FOUS DÉDUITS (aucune mesure sur pixels) :
 * ils refusent une coiffure cassée, ils ne jugent pas sa beauté. Les contrôles sur PIXELS sont ceux de la couche commune `scripts/hair-grammar/lib-render-verify.ts` (entrée `sweep`).
 */
export interface SweepIssue { readonly layer: 'geometry' | 'anatomy' | 'style'; readonly message: string }
/** Zones que la chevelure ne doit jamais couvrir : (s, t) des yeux, du nez, de la bouche, du menton. */
export const KEEP_CLEAR: readonly P2[] = [[-0.16, 0.5], [0.16, 0.5], [-0.24, 0.48], [0.24, 0.48], [0, 0.42], [0, 0.65], [0, 0.8], [-0.12, 0.8], [0.12, 0.8], [0, 0.95], [-0.16, 0.42], [0.16, 0.42]];
/** Largeur minimale (H) de la masse au-delà du visage, à chaque côté, entre le front et le menton : en dessous, le flanc se lit comme une ficelle. */
export const MIN_FLANK = 0.04;
/** Fenêtre de l'oreille côté balayé (mesurée sur le moteur, 8 visages) : doit rester libre quand `tuck`. */
export const EAR_WINDOW: readonly P2[] = [[0.355, 0.54], [0.355, 0.58], [0.34, 0.6]];
/** Épaisseur admise (H) de la chevelure AU-DESSUS de l'ellipse du crâne : plaquée en dessous, casque au-dessus. Mesuré sur 300 graines : 0,06 à 0,18. */
export const CROWN_VOLUME = [0.045, 0.22] as const;
/** Calotte CARRÉE : largeur à 0,04 H sous le sommet rapportée à la largeur à t = 0,4. Mesuré : 0,45 à 0,54 (passe 48 : jusqu'à 0,60). */
export const MAX_BOXINESS = 0.57;
/** Nombre de cellules (u, v) d'une nappe dont l'orientation s'inverse : une nappe repliée sur elle-même donne des ombres incohérentes. Les pointes (u > 2,6) convergent et sont exclues. */
export function foldedCells(S: Sheet): number {
  let pos = 0; let neg = 0;
  for (let i = 0; i < 26; i++) for (let j = 0; j < 5; j++) {
    const u = i / 10; const v = j / 5; const a = onSheet(S, u, v); const b = onSheet(S, u + 0.1, v); const c = onSheet(S, u, v + 0.2);
    const k = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (k > 1e-7) pos++; else if (k < -1e-7) neg++;
  }
  return Math.min(pos, neg);
}
const cv = (a: readonly number[]): number => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) / (m || 1); };

/** Angle admis au bout d'un reflet (`endAngles` : mesuré ≤ 122° sur 300 graines ; l'ancienne coupe nette avait une médiane de 140°) et élancement minimal de la raie (`slenderness` : mesuré ≥ 23). Bornes DÉDUITES. */
export const MAX_END_ANGLE = 128;
/** Écart minimal (H) de la mèche de visage à l'axe au-dessus du menton : au-delà des commissures et des ailes du nez. DÉDUIT. */
export const TENDRIL_CLEAR = 0.24;
export const MIN_PART_SLENDER = 14;
/** Passe 52. Cassure de lisière (`maxTurn`, mesurée ≤ 28° sur 1 000 graines : contour d'oreille et tempe compris) ; écart d'ampleur entre côté balayé et côté raie à 1,2 ≤ t ≤ 1,6 (mesuré 0,27 à 0,52 H) ;
 * débord admis d'une pièce de mèche hors de la silhouette arrière (le fond est de la chevelure : au-delà, une tache flotte sur le décor). Bornes DÉDUITES avec marge. */
export const MAX_HAIRLINE_TURN = 36;
export const MIN_SIDE_CONTRAST = 0.16;
export function verifySweep(S: SweepHairSpec, H: SweepShape = sweepShape(S)): SweepIssue[] {
  const out: SweepIssue[] = []; const add = (layer: SweepIssue['layer'], message: string): void => { out.push({ layer, message }); };
  const pieces = [...H.pieces, ...H.under, ...H.backShade];
  if ([H.ring, H.backing, ...pieces.map((p) => p.ring)].some((r) => r.some(([s, t]) => !Number.isFinite(s) || !Number.isFinite(t)))) add('geometry', 'coordonnée non finie');
  for (const q of pieces) if (q.grad && !(Math.hypot(q.grad.b[0] - q.grad.a[0], q.grad.b[1] - q.grad.a[1]) > 0.05)) add('geometry', `dégradé sans axe (${q.kind})`);
  const x = selfCrossings(H.ring); if (x > 0) add('geometry', `la silhouette se recoupe (${x})`);
  if (selfCrossings(H.backing) > 0) add('geometry', 'le fond de nuque se recoupe');
  for (const r of H.flicks) if (selfCrossings(r) > 0) add('geometry', 'une mèche libre se recoupe');
  // le dôme couvre le crâne (ellipse 0,45 × 0,46 H) : arc supérieur, côté par côté
  for (let a = -75; a <= 75; a += 5) { const q: P2 = [0.44 * Math.sin((a * Math.PI) / 180), 0.46 - 0.45 * Math.cos((a * Math.PI) / 180)]; if (!inside(H.ring, q)) add('anatomy', `crâne nu à ${a}° (s=${q[0].toFixed(2)}, t=${q[1].toFixed(2)})`); }
  for (const q of KEEP_CLEAR) if (inside(H.ring, q) || H.flicks.some((r) => inside(r, q))) add('anatomy', `cheveux sur le visage en s=${q[0]}, t=${q[1]}`);
  if (S.tuck) for (const [s, t] of EAR_WINDOW) if (inside(H.ring, [S.side * s, t])) add('anatomy', `oreille couverte en s=${(S.side * s).toFixed(2)}, t=${t}`);
  for (const t of [0.25, 0.4, 0.6, 0.8, 0.95, 1.3]) {
    const xs = crossings(H.ring, t); if (!xs.length) { add('geometry', `masse absente à t=${t}`); continue; }
    if (t > 1) continue;
    const half = faceHalfAt(t); if (-(xs[0] as number) - half < MIN_FLANK || (xs[xs.length - 1] as number) - half < MIN_FLANK) add('style', `flanc trop mince à t=${t}`);
  }
  const F = sweepFrame(S, prng(S.seed * 313 + 9));
  for (const [name, sheet] of [['balayée', F.far], ['raie', F.near]] as const) { const n = foldedCells(sheet); if (n) add('geometry', `nappe ${name} repliée (${n} cellules)`); }
  for (let a = -60; a <= 60; a += 10) {
    const sn = Math.sin((a * Math.PI) / 180); const cs = Math.cos((a * Math.PI) / 180); let d = 0;
    while (d < 0.4 && inside(H.ring, [(0.44 + d) * sn, 0.46 - (0.45 + d) * cs])) d += 0.004;
    if (d < CROWN_VOLUME[0] || d > CROWN_VOLUME[1]) add('anatomy', `volume de calotte hors bornes à ${a}° (${d.toFixed(3)} H)`);
  }
  const width = (t: number): number => { const x = crossings(H.ring, t); return x.length ? (x[x.length - 1] as number) - (x[0] as number) : 0; };
  const boxiness = width(Math.min(...H.ring.map((p) => p[1])) + 0.04) / width(0.4);
  if (boxiness > MAX_BOXINESS) add('style', `calotte carrée (${boxiness.toFixed(2)})`);
  for (const kind of ['root', 'roll-under', 'cast', 'mass-light']) if (!H.pieces.some((p) => p.kind === kind)) add('style', `relief de raie, de lisière ou de dôme absent (${kind})`);
  const stops = H.backShade.find((p) => p.kind === 'back-body')?.grad?.stops ?? [];
  if (!stops.length || stops.some(([at, gray]) => at > 0.2 && at < 0.7 && gray <= LQ.deep)) add('style', 'masse arrière en trou noir à hauteur du visage');
  if (!H.backShade.some((p) => p.kind === 'back-strand')) add('style', 'aucune mèche derrière les joues et les oreilles');
  // FOND EN MÈCHES (atlas 05 G06, G08) : des mèches distinctes, des pointes décalées, de vrais vides entre elles
  const locks = H.backShade.filter((p) => p.kind === 'back-lock');
  if (locks.length < 4) add('style', `fond sans grandes mèches (${locks.length})`);
  const low = H.backTips.map((p) => p[1]);
  if (low.length && Math.max(...low) - Math.min(...low) < 0.1) add('style', 'pointes du dos alignées');
  if (low.length && openRuns([H.backing, ...locks.map((p) => p.ring)], Math.max(...low) - 0.45, Math.max(...low) - 0.04) < 2) add('style', 'masse arrière en plaque : aucun vide entre les mèches');
  for (const q of H.pieces) if ((q.kind === 'halo' || q.kind === 'core' || q.kind === 'wave-light') && Math.max(...endAngles(q.ring)) > MAX_END_ANGLE) add('style', `reflet à bout coupé (${q.kind}, ${Math.max(...endAngles(q.ring)).toFixed(0)}°)`);
  const part = H.pieces.find((p) => p.kind === 'part');
  if (!part) add('style', 'raie absente');
  else { const q = slenderness(part.ring); if (q.len < 0.18 || q.ratio < MIN_PART_SLENDER) add('style', `raie en coin (longueur ${q.len.toFixed(2)}, élancement ${q.ratio.toFixed(0)})`); }
  // MÈCHE DE VISAGE : devant la peau, donc contrôlée à part (jamais sur les yeux, le nez, la bouche ; jamais à moins de `TENDRIL_CLEAR` de l'axe au-dessus du menton)
  const lock = H.pieces.find((p) => p.kind === 'tendril');
  if (S.tendril && !lock) add('style', 'mèche de visage demandée mais absente');
  if (lock && (KEEP_CLEAR.some((q) => inside(lock.ring, q)) || lock.ring.some(([s, t]) => t < 1 && Math.abs(s) < TENDRIL_CLEAR))) add('anatomy', 'la mèche de visage empiète sur les traits');
  if (S.flow === 'wavy' && H.pieces.filter((p) => p.kind === 'wave-light').length < 2) add('style', 'longueurs ondulées sans reflet sur les bombés');
  // LISIÈRE en arc (atlas 05 §1.2) : ni coin à la tempe, ni cassure
  for (const [name, sheet] of [['balayée', F.far], ['raie', F.near]] as const) { const a = maxTurn(guidePoints(sheet.inner.slice(0, 2), 40)); if (a > MAX_HAIRLINE_TURN) add('anatomy', `lisière anguleuse côté ${name} (${a.toFixed(0)}°)`); }
  // côté raie : la nappe couvre le bord du visage (sinon un liseré de peau et l'oreille percent entre joue et cheveux)
  for (const t of [0.3, 0.45, 0.6]) if (!inside(H.ring, [-S.side * 0.35, t])) add('anatomy', `bord du visage découvert côté raie à t=${t}`);
  // ASYMÉTRIE (atlas 05 §0, §6.1) : deux rideaux jumeaux refusés
  const contrast = extentAt(H.ring, S.side, 1.2, 1.6) - extentAt(H.ring, -S.side as 1 | -1, 1.2, 1.6);
  if (contrast < MIN_SIDE_CONTRAST) add('style', `côtés jumeaux (écart ${contrast.toFixed(2)} H)`);
  // UN éclat (réf. 05) et UNE nappe arrière d'un seul contour
  for (const kind of ['halo', 'core']) if (H.pieces.filter((p) => p.kind === kind).length > 1) add('style', `plusieurs éclats (${kind})`);
  if (H.backShade.filter((p) => p.kind === 'back-ink').length !== 1) add('style', 'masse arrière en morceaux cernés séparément');
  if (selfCrossings(H.backSilhouette) > 0) add('geometry', 'la nappe arrière se recoupe');
  if (S.templeT - S.hairT < 0.18) add('style', 'lisière presque horizontale (la nappe ne balaie pas)');
  if (H.shineDepths.length < SWEEP_RANGES.teeth[0]) add('style', 'reflet sans dents');
  else if (cv(H.shineDepths) < 0.2) add('style', `dents du reflet régulières (cv ${cv(H.shineDepths).toFixed(2)}) : impression de scie`);
  const tipT = H.tipPoints.map((p) => p[1]); if (Math.max(...tipT) - Math.min(...tipT) < 0.08) add('style', 'pointes toutes à la même hauteur (coupe mécanique)');
  if (H.lockCount < 4) add('style', 'trop peu de grandes mèches');
  return out;
}
