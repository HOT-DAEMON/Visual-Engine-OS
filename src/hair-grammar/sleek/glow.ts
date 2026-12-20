import type { Accessory } from '../ribbon';
import { clamp, type P2 } from '../puff/kit';
import { prng } from '../vec';
import { toUV } from './outline';
import type { SleekBuild } from './build';

/**
 * HALO DES REFLETS DE CALOTTE (passe 44, docs/HAIR-PASS44-LOOK.md).
 *
 * Défaut constaté sur les rendus des familles à bande commune (longs lisses, carré) : chaque fragment de reflet de calotte est une LENTILLE de ton opaque à bord net posée sur la mèche ; à l'œil elle se lit comme un « autocollant » (référence 60 : le reflet y est
 * un cœur vif entouré d'un éclat qui s'éteint dans la mèche, jamais un aplat à contour net). Les passes 31-39 ont fragmenté et déformé la bande ; aucune n'a ajouté d'éclat autour.
 *
 * Correction : deux halos semi-transparents (`opacity`, déjà supportée par les pièces, passe 34) autour de CHAQUE fragment de la bande commune — la même courbe centrale et la même demi-épaisseur que les reflets (`fitBand`), élargies de `k` puis de `1,45 k` —, découpés à la calotte
 * (anneau du dôme : jamais de lumière sur le front ni dans le fond). Le halo suit donc exactement l'enveloppe des fragments et s'éteint avec eux dans les vides ; aucune forme nouvelle n'est posée à la main.
 * Statut : l'IDÉE (éclat qui s'éteint) est OBSERVÉE sur la référence 60 à l'œil ; les valeurs (`k`, `opacity`, `gray`) sont DÉDUITES (jugement visuel, aucune mesure d'éclat : docs/HAIR-PASS44-LOOK.md). Absent de la spécification = aucun halo, octets de la passe 43.
 */
export interface GlowSpec { readonly k: number; readonly opacity: number; readonly gray: number }
export const GLOW_RANGES = { k: [1.8, 2.4], opacity: [0.16, 0.26], gray: [150, 185] } as const;
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
/** Tirage dans un flux NEUF (`seed × 6007 + 4001`) : aucun tirage des flux existants n'est déplacé. */
export function sampleGlow(seed: number): GlowSpec {
  const g = prng(seed * 6007 + 4001); const u = (r: readonly [number, number]): number => r[0] + g() * (r[1] - r[0]); const R = GLOW_RANGES;
  return { k: u(R.k), opacity: u(R.opacity), gray: u(R.gray) };
}
/** Plus petite demi-épaisseur (H) qui compte comme un fragment : en dessous, la bande est dans un vide et rien n'est peint. */
export const GLOW_MIN_HALF = 0.0012;
const STEPS = 120;
/** Pièces de halo d'une bande commune. `curve.t(s)` : centre de la bande (t) à l'abscisse s ; `curve.half(s)` : demi-épaisseur. Rend [] sans `glow`. */
export function capGlow(B: SleekBuild, curve: { readonly t: (s: number) => number; readonly half: (s: number) => number }): Accessory[] {
  // Le halo est étalonné pour la bande FRAGMENTÉE (`p39.cap`, passe 39) sur la calotte CONTENUE (`contain`, passe 43). Les rejeux de ces passes retirent l'un ou l'autre : ils redonnent leurs octets sans que leurs helpers aient à connaître `glow`.
  const S = B.S; const G = S.glow; if (!G || !S.p39 || !S.contain) return [];
  const clip = B.ring.map((p) => toUV(p[0], p[1])).map(([u, v]) => [r4(u), r4(v)] as const);
  const out: Accessory[] = []; const x0 = -S.rD * 0.97; const x1 = S.rD * 0.97;
  // fragments = suites d'abscisses où la demi-épaisseur dépasse le seuil
  let run: number[] = [];
  const flush = (): void => {
    if (run.length >= 4) {
      for (const [mult, op] of [[G.k, G.opacity], [G.k * 1.45, G.opacity * 0.55]] as const) {
        const top: P2[] = []; const bot: P2[] = [];
        for (const s of run) { const t = curve.t(s); const h = clamp(curve.half(s) * mult, 0, 0.09); top.push([s, t - h]); bot.push([s, t + h]); }
        const ring = [...top, ...bot.reverse()].map((p) => toUV(p[0], p[1])).map(([u, v]) => [r4(u), r4(v)] as const);
        out.push({ kind: 'cap-glow', ring, gray: G.gray, opacity: clamp(op, 0.02, 0.6), clip });
      }
    }
    run = [];
  };
  for (let i = 0; i <= STEPS; i++) { const s = x0 + ((x1 - x0) * i) / STEPS; if (curve.half(s) > GLOW_MIN_HALF) run.push(s); else flush(); }
  flush();
  return out;
}
