import type { RibbonProfile } from '../ribbon';
import { faceHalfAt } from '../puff/puff';
import type { P2 } from '../puff/kit';
import { selfCrossings } from '../buns/verify';
import { at, slice, widthAt } from '../hime/clump';
import type { SleekBuild } from './build';
import { NECK_CLEAR } from './outline';
import { SLEEK_RANGES, type SleekSpec } from './spec';
import type { SleekIssue } from './verify';

/**
 * COUCHES DE VÉRIFICATION DE LA PASSE 38 (modelé continu, retombée fourchue), branchées par `verifySleek`.
 * — STYLE : saut de ton maximal entre deux morceaux de corps voisins d'un rideau ≤ `TONE_STEP_MAX`. MESURÉ sur 40 graines × 2 familles (sleek, carré) : passe 37 (creux derrière le reflet + marche 3-5) 21-40 gris, médiane 31 ; passe 38 4-10, médiane 7. Borne = max mesuré + 2.
 * — ANATOMIE : une sous-mèche se tient hors du visage (0,8 × demi-largeur) et du cou comme sa mère, n'est pas un paquet (largeur ≤ 0,2 H) et descend (pointe sous la racine).
 * — GÉOMÉTRIE : contour simple, largeurs valides, racine DANS le corps de la mère (une racine hors de la mère se lit comme une pièce collée).
 * — FAMILLE : descripteurs dans leurs plages ; un côté dont une mère descend ≥ 0,28 H sous la mâchoire porte au moins une sous-mèche (sinon : la dalle à bords parallèles de la passe 37).
 */
export const TONE_STEP_MAX = 12;
const MIN_LONG = 0.28;
const key = (p: readonly number[]): string => (p[0] as number).toFixed(5) + ',' + (p[1] as number).toFixed(5);

/** Plus grand écart de gris entre deux morceaux `curtain-band` qui partagent au moins deux sommets (même mèche, coupe voisine). */
export function maxToneStep(acc: NonNullable<RibbonProfile['accessories']>): number {
  const bands = acc.filter((a) => a.kind === 'curtain-band'); const idx = new Map<string, number[]>();
  bands.forEach((b, i) => { for (const p of b.ring) { const k = key(p); const l = idx.get(k) ?? []; l.push(i); idx.set(k, l); } });
  const shared = new Map<string, number>();
  for (const l of idx.values()) { const u = [...new Set(l)]; for (let a = 0; a < u.length; a++) for (let b = a + 1; b < u.length; b++) { const k = `${u[a]}-${u[b]}`; shared.set(k, (shared.get(k) ?? 0) + 1); } }
  let max = 0; for (const [k, c] of shared) { if (c < 2) continue; const [a, b] = k.split('-').map(Number) as [number, number]; max = Math.max(max, Math.abs(((bands[a] as { gray?: number }).gray ?? 0) - ((bands[b] as { gray?: number }).gray ?? 0))); }
  return max;
}

export function verifyPass38(S: SleekSpec, B: SleekBuild, P: RibbonProfile): SleekIssue[] {
  const out: SleekIssue[] = []; const add = (layer: SleekIssue['layer'], detail: string): void => { out.push({ layer, detail }); }; const R = SLEEK_RANGES;
  const chk = (name: string, v: number, r: readonly [number, number]): void => { if (!(v >= r[0] - 1e-9 && v <= r[1] + 1e-9)) add('family', `${name} ${Number.isFinite(v) ? v.toFixed(3) : v} hors de la plage ${r[0]}…${r[1]}`); };
  const sm = S.finish?.smooth;
  if (sm) {
    chk('finish.smooth.glide', sm.glide, R.finGlide);
    const step = maxToneStep(P.accessories ?? []); if (step > TONE_STEP_MAX) add('style', `saut de ton de ${step} gris entre deux morceaux d'un rideau (> ${TONE_STEP_MAX}) : coupe franche dans le modelé`);
  }
  const F = S.fall; if (!F || !S.finish || S.wavy || S.hem) return out;   // passe 41 : même prédicat que `forkLocks` (carré à ourlet : pas de fourche, donc pas d'exigence de fourche)
  chk('fall.split', F.split, R.fallSplit); chk('fall.spread', F.spread, R.fallSpread); chk('fall.drop', F.drop, R.fallDrop); chk('fall.childW', F.childW, R.fallW); chk('fall.two', F.two, R.fallTwo);
  for (const sg of [-1, 1] as const) {
    const long = B.curt.some((c) => c.sg === sg && (at(c.clump, 1) as P2)[1] >= S.jawT + MIN_LONG);
    if (long && !B.fork.some((f) => f.sg === sg)) add('family', `retombée ${sg > 0 ? 'droite' : 'gauche'} longue sans sous-mèche : dalle à bords parallèles`);
  }
  B.fork.forEach((f, i) => {
    const side = f.sg > 0 ? 'droite' : 'gauche'; let w = 0; for (let k = 0; k <= 20; k++) { const x = widthAt(f.clump, k / 20); if (!(x >= 0) || !Number.isFinite(x)) { add('geometry', `sous-mèche ${i} (${side}) : largeur invalide`); break; } w = Math.max(w, x); }
    if (w > 0.2) add('anatomy', `sous-mèche ${i} (${side}) large de ${w.toFixed(3)} H : un paquet, pas une mèche`);
    const ring = slice(f.clump, 0, 1, 1, 0, 0); const sx = selfCrossings(ring as P2[]); if (sx) add('geometry', `sous-mèche ${i} (${side}) : contour non simple (${sx})`);
    const r0 = at(f.clump, 0) as P2; const r1 = at(f.clump, 1) as P2; if (!(r1[1] > r0[1])) add('geometry', `sous-mèche ${i} (${side}) : pointe au-dessus de la racine`);
    // racine dans le corps d'une mère du même côté (distance au chemin central ≤ demi-largeur locale)
    const attached = B.curt.some((c) => c.sg === f.sg && Array.from({ length: 41 }, (_, k) => k / 40).some((u) => { const q = at(c.clump, u); return Math.hypot(q[0] - r0[0], q[1] - r0[1]) <= widthAt(c.clump, u) / 2 + 1e-6; }));
    if (!attached) add('geometry', `sous-mèche ${i} (${side}) : racine hors du corps de sa mère (pièce collée)`);
    for (let k = 10; k <= 20; k++) { const u = k / 20; const q = at(f.clump, u); const ww = widthAt(f.clump, u); if (q[1] < S.jawT) continue; const inner = Math.abs(q[0]) - ww / 2; if (q[1] <= 1 ? inner < 0.75 * faceHalfAt(Math.min(1, q[1])) : inner < NECK_CLEAR - 0.02) { add('anatomy', `sous-mèche ${i} (${side}) sur le visage ou le cou à t=${q[1].toFixed(2)}`); break; } }
  });
  return out;
}
