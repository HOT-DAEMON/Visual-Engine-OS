import type { RibbonProfile } from '../ribbon';
import { crossings, lerp, type P2 } from '../puff/kit';
import { at, slice } from '../hime/clump';
import { buildSleek, type SleekBuild } from '../sleek/build';
import { sleekProfileOf } from '../sleek/profile';
import { toUV } from '../sleek/outline';
import { prng } from '../vec';
import { napeHem46 } from '../sleek/nape46';
import { BOB_LIMITS } from './limits';
import { bobToSleek, type BobSpec } from './spec';

/**
 * PROFIL DE LA FAMILLE « CARRÉ » (passe 31) : celui de `sleek` (calotte, frange, rideaux, matière, 4 couches de vérification) avec les limites de profil propres au carré (`limits.ts`) + une MASSE DE NUQUE portée par `jawBacking`.
 * Un carré enveloppe la tête jusqu'au menton : sans masse derrière le cou on voit le fond entre le cou et les panneaux latéraux (premier rendu de la passe 31 : « deux panneaux accrochés aux tempes »).
 * ERREUR DOCUMENTÉE : une première version l'ajoutait aux masses pleines (`solids`) ; elles sont peintes PAR-DESSUS le visage (rendu : visage entièrement noir). `jawBacking` est le seul fond que l'hôte peint avec la tête du moteur DÉCOUPÉE.
 * STATUT : la nuque est INCONNUE (aucune vue arrière) ; son ourlet est DÉDUIT (ourlet latéral le plus haut − 0,03 H : la nuque est plus courte que les côtés dans un carré, jamais plus longue).
 */
/** Contour de la nuque en (s, t) : SUIT l'enveloppe extérieure réelle des rideaux, rangée par rangée, rentrée de 0,035 H (ce sont les mèches qui dessinent la silhouette ; une largeur fixe dépassait des panneaux aux angles hauts : constaté au rendu) ; bas en arc convexe de 0,025 H (ourlet − 0,03 + 0,025 : jamais sous l’ourlet latéral le plus court ; une flèche de 0,045 H dépassait de 0,015 H : défaut trouvé par `verifyBob`). */
/**
 * OURLET DE NUQUE DES ONDULÉS (passe 33). Constat sur le rendu (retour utilisateur) : l'ourlet en arc lisse + trois marches horizontales faisait un RECTANGLE, un « drapeau » derrière la tête, pas des cheveux.
 * Les pointes d'une mèche ne sont jamais alignées : on dessine un ourlet en POINTES irrégulières (5-8 mèches de longueurs inégales, pointe en bas, creux entre elles), jamais plus bas que l'ourlet de l'arc lisse (invariant du carré : la nuque ne dépasse pas les côtés).
 * `a` ∈ [0, 1] de la gauche à la droite de la nuque ; retour : décalage vertical (H, ≤ 0) à AJOUTER à l'arc. Déterministe par graine (flux `seed × 911 + 5`, indépendant des autres).
 */
export function napeHemOffset(S: SleekBuild['S']): (a: number) => number {
  const g = prng(S.seed * 911 + 5); const K = 5 + Math.floor(g() * 4); const T: { c: number; lift: number; depth: number }[] = [];
  for (let k = 0; k < K; k++) T.push({ c: (k + 0.5 + (g() - 0.5) * 0.5) / K, lift: g() * 0.03, depth: 0.03 + g() * 0.04 });
  return (a: number): number => {
    const w = 1 / K; let k = Math.min(K - 1, Math.max(0, Math.floor(a / w))); const q = T[k] as { c: number; lift: number; depth: number };
    const u = (a - k * w) / w; const cu = (q.c - k * w) / w; const tent = u < cu ? u / Math.max(1e-6, cu) : (1 - u) / Math.max(1e-6, 1 - cu);   // 1 à la pointe, 0 aux creux
    const edge = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, a))), 0.5);   // 0 aux deux extrémités : pas de marche contre le panneau latéral
    return -(q.lift + q.depth * (1 - Math.pow(tent, 0.8))) * edge;
  };
}
/**
 * OURLET LISSÉ (passe 38). Les pointes en tente de `napeHemOffset` étaient des triangles à flancs droits (« lames anguleuses » de la passe 37). Avec `finish.smooth`, l'ourlet est passé par un noyau gaussien étroit (σ = 0,011 de la largeur de nuque) : pointes arrondies à petit rayon, creux adoucis, flancs courbes.
 * Invariant du carré préservé : un filtre de moyenne ne dépasse jamais le MAXIMUM du signal, donc la nuque ne descend pas plus bas que l'ourlet non lissé le plus bas (verifié par `verifyBob`). Absent = passe 37 octet pour octet.
 */
export function napeHemSmooth(S: SleekBuild['S']): (a: number) => number {
  if (S.nape46) return napeHem46(S.nape46);   // passe 46 : grands lobes irréguliers (déjà lisses : ni gaussienne ni rangée de tentes)
  const raw = napeHemOffset(S); if (!S.finish?.smooth) return raw;
  const M = 240; const sig = 0.011 * M; const R = Math.ceil(3 * sig); const ker: number[] = []; let ks = 0; for (let i = -R; i <= R; i++) { const w = Math.exp(-(i * i) / (2 * sig * sig)); ker.push(w); ks += w; }
  const v: number[] = []; for (let i = 0; i <= M; i++) { const r = raw(Math.min(1 - 1e-6, Math.max(1e-6, i / M))); v.push(Number.isFinite(r) ? r : 0); }   // `raw` rend NaN en a = 1 (tente légèrement négative sous `pow`) : jamais échantillonné avant, on borne
  const sm: number[] = v.map((_, i) => { let s = 0; for (let k = -R; k <= R; k++) s += (ker[k + R] as number) * (v[Math.min(M, Math.max(0, i + k))] as number); return s / ks; });
  return (a: number): number => { const x = Math.min(1, Math.max(0, a)) * M; const i = Math.min(M - 1, Math.floor(x)); return lerp(sm[i] as number, sm[i + 1] as number, x - i); };
}
export function napeRing(B: SleekBuild): P2[] {
  const S = B.S; const hem = Math.min(...B.curt.filter((c) => c.k === 0).map((c) => (at(c.clump, 1) as P2)[1])) - 0.03; const t0 = S.jawT - 0.06; const N = 10; const cap = S.rD + 0.025 + (S.sideFlare ?? 0) - 0.02;
  const polys = B.curt.map((c) => ({ sg: c.sg, ring: slice(c.clump, 0, 1, 1, 0, 0) }));
  const ext = (sg: 1 | -1, t: number): number => { let m = 0; for (const q of polys) if (q.sg === sg) for (const x of crossings(q.ring, t)) m = Math.max(m, Math.abs(x)); return m > 0 ? Math.min(cap, m - 0.035) : cap * 0.9; };
  const rnd = (t: number): number => (S.wavy || S.finish ? 1 - 0.14 * Math.pow(Math.max(0, (t - (hem - 0.16)) / 0.16), 2) : 1);   // ondulés : coins du bas ARRONDIS (un panneau à angle droit se lit comme un drapeau)
  const L: P2[] = []; const R: P2[] = []; for (let i = 0; i <= N; i++) { const t = lerp(t0, hem, i / N); L.push([-ext(-1, t) * rnd(t), t]); R.push([ext(1, t) * rnd(t), t]); }
  const out: P2[] = [...L]; const xl = (L[N] as P2)[0]; const xr = (R[N] as P2)[0]; const M = 12;
  if (S.wavy || S.finish) { const off = napeHemSmooth(S); const MM = S.nape46 ? 200 : 96; for (let i = 1; i < MM; i++) { const a = i / MM; out.push([lerp(xl, xr, a), hem + 0.025 * Math.sin(Math.PI * a) + off(a)]); } return [...out, ...R.reverse()]; }
  for (let i = 1; i < M; i++) { const a = i / M; out.push([lerp(xl, xr, a), hem + 0.025 * Math.sin(Math.PI * a)]); }
  return [...out, ...R.reverse()];
}
export const napeBackingOf = (B: SleekBuild): (readonly [number, number])[] => napeRing(B).map((p) => toUV(p[0], p[1]));

/**
 * MODELÉ DE LA NUQUE (passe 32). Constat de la passe 31, chiffré : la nuque était un aplat de gris 122 (`jawBackingGray` = ton le plus sombre des bandes de ton) alors que le corps des mèches des panneaux est autour de 60 : « plus clair que les côtés ».
 * Cause : la nuque n'a pas de mèches à elle, elle prenait un gris de support. Ce qu'on sait d'une nuque de carré (déduit, aucune vue arrière) : ce sont des cheveux DERRIÈRE la tête, donc dans son ombre portée — plus sombres que les panneaux près de la mâchoire et du cou —
 * et un peu éclaircis vers l'ourlet, où la lumière passe sous la masse. On la peint donc en quatre marches (cel-shading comme le reste) : fond = gris moyen des panneaux − 16, puis +9, +18 aux 32 % et 62 % de la hauteur, et un liseré d'ourlet +28 sur les 0,03 H du bas.
 * Seuls les gris sont déduits ; les niveaux de coupe sont des fractions de la hauteur de la nuque (déduits, une seule famille de lecture : aucune vue arrière ne les mesure).
 */
export interface NapeBand { readonly ring: readonly (readonly [number, number])[]; readonly gray: number; readonly t0: number }
export function napeBandsOf(B: SleekBuild, P: RibbonProfile): { readonly base: number; readonly panel: number; readonly bands: readonly NapeBand[] } {
  const ring = napeRing(B); const ts = ring.map((p) => p[1]); const top = Math.min(...ts); const hem = Math.max(...ts);
  if (B.S.wavy || B.S.finish) return strandNape(B, P, ring, top, hem);   // passe 37 : le carré droit reçoit aussi la nuque en mèches (le « drapeau » à trois marches horizontales est resté pour le rejeu)
  const bodies = (P.accessories ?? []).filter((a) => a.kind === 'curtain-band').map((a) => a.gray ?? 0); const panel = bodies.length ? bodies.reduce((a, b) => a + b, 0) / bodies.length : 60;
  const base = Math.max(30, panel - 16); const levels = [{ t: top + 0.32 * (hem - top), g: base + 9 }, { t: top + 0.62 * (hem - top), g: base + 18 }, { t: hem - 0.03, g: base + 28 }];
  const bands = levels.map((l): NapeBand | null => {
    const xs = crossings(ring, l.t); if (xs.length < 2) return null; const xl = Math.min(...xs); const xr = Math.max(...xs);
    const below = ring.filter((p) => p[1] >= l.t); return { ring: [[xl, l.t] as P2, ...below, [xr, l.t] as P2].map((p) => toUV(p[0], p[1])), gray: Math.round(l.g), t0: l.t };
  }).filter((b): b is NapeBand => b !== null);
  return { base: Math.round(base), panel, bands };
}
/**
 * MÈCHES DE NUQUE DES ONDULÉS (passe 33) : au lieu de trois marches horizontales, 12-17 mèches VERTICALES effilées (lentilles du haut vers l'ourlet) qui suivent l'onde et épousent les bords de la nuque.
 * Grisaille DÉDUITE (aucune vue arrière) : plus sombre en haut (ombre portée de la tête et du cou), plus claire vers l'ourlet ; chaque mèche a son propre écart (±8). Chaque mèche s'arrête AVANT l'ourlet local en pointes (`napeHemOffset`).
 */
function strandNape(B: SleekBuild, P: RibbonProfile, ring: readonly P2[], top: number, hem: number): { readonly base: number; readonly panel: number; readonly bands: readonly NapeBand[] } {
  const S = B.S; const g = prng(S.seed * 911 + 71); const bodies = (P.accessories ?? []).filter((a) => a.kind === 'curtain-band').map((a) => a.gray ?? 0); const panel = bodies.length ? bodies.reduce((a, b) => a + b, 0) / bodies.length : 60;
  const base = Math.max(30, panel - 16); const off = napeHemSmooth(S); const N = 14 + Math.floor(g() * 4); const bands: NapeBand[] = [];
  const span = (t: number): [number, number] | null => { const xs = crossings(ring as P2[], t); return xs.length < 2 ? null : [Math.min(...xs), Math.max(...xs)]; };
  const hemBase = (a: number): number => hem + 0.025 * Math.sin(Math.PI * a) + off(a);
  for (let i = 0; i < N; i++) {
    const fc = (i + 0.3 + g() * 0.4) / N; const fw = 0.028 + g() * 0.03; const cyc = 0.8 + g() * 1.2; const ph = g() * 6.28; const amp = 0.012 + g() * 0.02;
    const ta = top + (0.05 + g() * 0.4) * (hem - top); const tb = Math.min(hem - 0.012, hemBase(fc) - 0.012 - g() * 0.02); if (tb - ta < 0.17) continue;
    const gray = Math.round(base + 6 + (ta - top) / (hem - top) * 10 + g() * 12 - 4);
    const L: P2[] = []; const Rr: P2[] = []; const K = S.finish?.smooth ? 16 : 9;   // passe 38 : 16 segments le long de la mèche (9 = flancs à facettes visibles)
    for (let j = 0; j <= K; j++) { const f = j / K; const t = lerp(ta, tb, f); const sp = span(Math.min(t, hem - 0.05)); if (!sp) continue; const tp   // bords lus au-dessus de la zone des pointes : dans les creux de l'ourlet, `crossings` ne rend plus les bords latéraux
       = Math.pow(Math.sin(Math.PI * f), 0.6); const c = fc + amp * Math.sin(2 * Math.PI * cyc * f + ph); const w = fw * tp;
      // passe 37 : pour la mèche du bord, l'onde pousse `c` près de 0 (ou 1) ; borner séparément les deux bords les INVERSAIT (bord gauche à droite du bord droit : recoupement, 66 graines sur 200). On borne le CENTRE, puis on en déduit les bords. Ondulés : inchangé (octets de la passe 36).
      const cc = S.finish && !S.wavy ? Math.min(0.99 - w, Math.max(0.01 + w, c)) : c;
      L.push([lerp(sp[0], sp[1], Math.max(0.01, cc - w)), t]); Rr.push([lerp(sp[0], sp[1], Math.min(0.99, cc + w)), t]); }
    if (L.length < 4) continue; const back = Rr.reverse();
    // passe 37 : à la racine la largeur est NULLE, donc le premier point du bord gauche et le dernier du bord droit coïncident : sommet dupliqué que `selfCrossings` compte comme un contact (66 graines sur 200 avaient une bande « non simple » sans défaut visible). Retiré pour le carré droit ; les ondulés gardent le sommet (octets de la passe 36).
    const dup = B.S.finish && !B.S.wavy && back.length > 0 && Math.hypot((back[back.length - 1] as P2)[0] - (L[0] as P2)[0], (back[back.length - 1] as P2)[1] - (L[0] as P2)[1]) < 1e-9;
    const poly = [...L, ...(dup ? back.slice(0, -1) : back)]; bands.push({ ring: poly.map((p) => toUV(p[0], p[1])), gray, t0: ta });
  }
  return { base: Math.round(base), panel, bands };
}
export const bobProfileOf = (B: SleekBuild): RibbonProfile => sleekProfileOf(B, BOB_LIMITS);
export const bobProfile = (Bs: BobSpec): RibbonProfile => bobProfileOf(buildSleek(bobToSleek(Bs)));
