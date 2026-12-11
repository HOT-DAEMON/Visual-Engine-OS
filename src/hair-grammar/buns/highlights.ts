import type { Accessory } from '../ribbon';
import { colorOf } from '../descriptors/color';
import { widenBounds } from '../descriptors/family';
import { clamp, inside, lerp, type P2 } from '../puff/kit';
import { prng } from '../vec';

/**
 * REFLETS REJOUÉS PAR LE GÉNÉRATEUR (passe 28, docs/HAIR-BUN-HIGHLIGHTS.md). Avant : les reflets étaient MESURÉS (`descriptors/color.ts`, refs 16, 38, 04, 07 ; 18 en est dépourvue) mais aucun générateur ne les produisait.
 * Ici : un reflet est un petit verre de montre (lentille) CLAIR, orienté comme la mèche qu'il suit, posé PAR-DESSUS les rubans comme `Accessory` à `gray` (donc teinté par la palette des cheveux : un reflet est de la lumière, pas une pièce de couleur propre — séparation intrinsèque / éclairage du TODO).
 * Descripteurs rejoués (observés, plages = `widenBounds` sur 4 références) : part de surface (`share`), longueur, largeur, dureté (→ une ou deux lentilles emboîtées : bord franc ou doux), saut de luminance `dL` (→ marche de gris), part dans la moitié haute (`upper`). `elong` est déduite (longueur / largeur), non rejouée à part.
 * Provisoire : quatre références (2 en cel, 2 en rendu doux) ; la teinte des reflets (`dHue`, ±20°) n'est PAS rejouée (le gris passe par la palette : même teinte que les cheveux).
 */
export interface HlSpec { readonly share: number; readonly len: number; readonly wid: number; readonly hard: number; readonly dL: number; readonly upper: number }
export const HL_IDS = ['16', '38', '04', '07'] as const;
const obs = HL_IDS.map((id) => (colorOf(id)?.highlights as { value: { share: number; length: number; width: number; hardness: number; dL: number; upperShare: number } }).value);
const rg = (k: 'share' | 'length' | 'width' | 'hardness' | 'dL' | 'upperShare', floor: number, hi = Infinity): readonly [number, number] => { const xs = obs.map((o) => o[k]); const w = widenBounds(Math.min(...xs), Math.max(...xs), xs.length, floor, true); return [Math.max(0, w.lo), Math.min(hi, w.hi)]; };
/** Plages de la famille (en H pour les longueurs ; fractions sinon). */
export const HL_RANGES = { share: rg('share', 0.004), len: rg('length', 0.008), wid: rg('width', 0.004), hard: rg('hardness', 0.05, 1), dL: rg('dL', 0.03), upper: rg('upperShare', 0.05, 1) } as const;
/** Part des références mesurées SANS reflets nets (18 sur 5 mesurées) : la famille garde cette possibilité. */
export const HL_ABSENT_P = 0.2;
export function sampleHl(g: () => number): HlSpec | null {
  const draw = (k: keyof typeof HL_RANGES): number => lerp(HL_RANGES[k][0], HL_RANGES[k][1], g()); if (g() < HL_ABSENT_P) return null;
  return { share: draw('share'), len: draw('len'), wid: draw('wid'), hard: draw('hard'), dL: draw('dL'), upper: draw('upper') };
}
/** Biais de la mesure `hlMeasure` (4 σ du contour d'une lentille en sin^0,8 : plus long / plus large que le tracé) : mesuré sur 300 graines = ×1,25 (longueur) et ×1,41 (largeur) ; le tracé est divisé par ces facteurs pour que la valeur MESURÉE retombe sur la valeur échantillonnée. */
export const LEN_K = 1.25; export const WID_K = 1.41;
export interface HlHost { readonly discs: readonly { readonly c: number; readonly r: number; readonly cy: number; readonly sg: 1 | -1 }[]; readonly mass: readonly P2[]; readonly area: number; readonly grayAt: (p: P2) => number; readonly domeR: number; readonly seed: number; readonly low: readonly [number, number] }
const lens = (cl: readonly P2[], wid: number, grow = 1): P2[] => {
  const n = cl.length; const L: P2[] = []; const R: P2[] = [];
  for (let i = 0; i < n; i++) { const a = cl[Math.max(0, i - 1)] as P2; const b = cl[Math.min(n - 1, i + 1)] as P2; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = -(b[1] - a[1]) / d; const ny = (b[0] - a[0]) / d; const w = (wid * grow * Math.sin(Math.PI * (i / (n - 1))) ** 0.8) / 2; const p = cl[i] as P2; L.push([p[0] + nx * w, p[1] + ny * w]); R.push([p[0] - nx * w, p[1] - ny * w]); }
  return [...L, ...R.reverse()];
};
/** Reflets posés sur la masse : `upper` d'entre eux sur les chignons et la calotte, le reste dans la partie basse (frange, mèches) ; toujours entièrement DANS la masse (sinon retirés). */
export function highlightPieces(H: HlSpec, host: HlHost, toUV: (s: number, t: number) => readonly [number, number]): Accessory[] {
  // longueur / largeur DEMANDÉES au tracé : corrigées du biais de mesure (`LEN_K`, `WID_K`)
  const g = prng(host.seed * 389 + 23); const len = H.len / LEN_K; const wid = H.wid / WID_K; const lensArea = 0.69 * len * wid; const N = clamp(Math.ceil((H.share * host.area) / lensArea), 1, 70); const out: Accessory[] = []; const step = clamp(H.dL * 180, 40, 90);
  const ss = host.mass.map((p) => p[0]); const ts = host.mass.map((p) => p[1]); const box = [Math.min(...ss), Math.max(...ss), Math.min(...ts), Math.max(...ts)] as const;
  // reflets GROUPÉS : les lentilles se rassemblent en paquets de ~4 le long d'une même mèche (lu sur 04 : plages de reflets parallèles, jamais des taches isolées)
  const C = Math.max(1, Math.round(N / 4)); const anc = Array.from({ length: C }, (_, i) => ({ up: (i + 0.5) / C < H.upper, disc: Math.floor(g() * 97), onDisc: g() < 0.62, th: lerp(-Math.PI, 0.2, g()), rho: lerp(0.35, 0.9, g()), px: g(), py: g(), ph: (g() - 0.5) * 0.4 }));
  for (let k = 0; k < N; k++) for (let tries = 0; tries < 40; tries++) {
    // l'ancre garde son type (haut / bas) ; si le lieu tombe hors masse, on le retire au hasard
    const A0 = anc[k % C] as (typeof anc)[number]; const A = tries < 4 ? A0 : { ...A0, px: g(), py: g(), th: lerp(-Math.PI, 0.2, g()), rho: lerp(0.35, 0.9, g()) }; const up = A.up; let cl: P2[] | null = null; const n = 12;
    if (up && A.onDisc && host.discs.length) {   // sur un chignon : arc concentrique (suit la spirale)
      const D = host.discs[A.disc % host.discs.length] as HlHost['discs'][number]; const rho = clamp(A.rho + (g() - 0.5) * 0.16, 0.3, 0.92) * D.r; const th = A.th + (g() - 0.5) * 0.5; const span = len / rho;
      cl = Array.from({ length: n }, (_, i) => { const a = th + (i / (n - 1) - 0.5) * span; return [D.sg * (D.c + rho * Math.cos(a)), D.cy + rho * Math.sin(a)] as P2; });
    } else {
      const j = (): number => (g() - 0.5) * 0.08; const p: P2 = up ? [lerp(-host.domeR, host.domeR, A.px) + j(), lerp(box[2], host.low[0], A.py * A.py) + j()] : [lerp(box[0], box[1], A.px) + j(), lerp(host.low[0], box[3], A.py) + j()]; const ph = up ? 0.9 * (p[0] / host.domeR) : Math.PI / 2 + A.ph + (g() - 0.5) * 0.2;
      cl = Array.from({ length: n }, (_, i) => { const x = (i / (n - 1) - 0.5) * len; return [p[0] + x * Math.cos(ph), p[1] + x * Math.sin(ph)] as P2; });
    }
    const core = lens(cl, wid); if (!core.every((p) => inside(host.mass, p))) continue;
    const g0 = host.grayAt(cl[Math.floor(n / 2)] as P2); const gCore = Math.min(240, g0 + step);
    if (H.hard < 0.85) out.push({ kind: 'hl-soft', ring: lens(cl, wid, 1.45).filter((p) => inside(host.mass, p)).map((p) => toUV(p[0], p[1])), gray: Math.min(240, g0 + step * 0.5) });
    out.push({ kind: 'hl', ring: core.map((p) => toUV(p[0], p[1])), gray: gCore }); break;
  }
  if (!out.length && host.discs.length) { const D = host.discs[0] as HlHost['discs'][number]; const rho = 0.6 * D.r; const cl = Array.from({ length: 12 }, (_, i) => { const a = -1.5 + (i / 11 - 0.5) * (len / rho); return [D.sg * (D.c + rho * Math.cos(a)), D.cy + rho * Math.sin(a)] as P2; }); out.push({ kind: 'hl', ring: lens(cl, wid).map((p) => toUV(p[0], p[1])), gray: Math.min(240, host.grayAt(cl[6] as P2) + step) }); }   // repli : au moins une lentille, au cœur du chignon
  return out;
}
/** Descripteurs MESURÉS EN RETOUR sur les lentilles produites (`kind: 'hl'`), même définition que `measure-color.py` : longueur = 4 √λ₁, largeur = 4 √λ₂ (axes principaux d'un ring), part = aire des lentilles / aire de la masse ; unité H (le repère du profil est en H). `mass` : aire (H²) et v médian de la masse. */
export function hlMeasure(acc: readonly Accessory[], massArea: number, vMid: number): { count: number; share: number; len: number; wid: number; upper: number } {
  const cores = acc.filter((a) => a.kind === 'hl'); if (!cores.length) return { count: 0, share: 0, len: 0, wid: 0, upper: 0 };
  const lw: [number, number][] = []; let area = 0; let up = 0;
  for (const a of cores) {
    const n = a.ring.length; const mx = a.ring.reduce((s, p) => s + p[0], 0) / n; const my = a.ring.reduce((s, p) => s + p[1], 0) / n; let sxx = 0; let syy = 0; let sxy = 0;
    for (const p of a.ring) { sxx += (p[0] - mx) ** 2; syy += (p[1] - my) ** 2; sxy += (p[0] - mx) * (p[1] - my); } sxx /= n; syy /= n; sxy /= n;
    const tr = sxx + syy; const dt = Math.sqrt(Math.max(0, ((sxx - syy) / 2) ** 2 + sxy * sxy)); lw.push([4 * Math.sqrt(tr / 2 + dt), 4 * Math.sqrt(Math.max(1e-9, tr / 2 - dt))]);
    let s2 = 0; for (let i = 0; i < n; i++) { const p = a.ring[i] as readonly [number, number]; const q = a.ring[(i + 1) % n] as readonly [number, number]; s2 += p[0] * q[1] - q[0] * p[1]; } area += Math.abs(s2) / 2; if (my < vMid) up++;
  }
  const med = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] as number;
  return { count: cores.length, share: area / massArea, len: med(lw.map((x) => x[0])), wid: med(lw.map((x) => x[1])), upper: up / cores.length };
}
