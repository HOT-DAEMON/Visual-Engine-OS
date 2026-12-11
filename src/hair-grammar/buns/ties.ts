import type { Accessory } from '../ribbon';
import { lerp, type P2 } from '../puff/kit';
import { widenBounds } from '../descriptors/family';

/**
 * LIENS DE CHIGNON (passe 28, docs/HAIR-BUN-TIES.md). Un lien (perles, chouchou, bande) est une pièce COLORÉE INDÉPENDANTE de la teinte des cheveux : sa couleur n'est pas celle de la palette (vert sur noir en 04, rose sur lavis gris en 15, or sur blond blanc en 47).
 * Passe 27 le peignait avec la palette des cheveux (`bunTie`, un arc sombre : un PLACEHOLDER) ; il est maintenant une couche `RibbonProfile.accessories` (contour + couleur propre + liseré d'encre), peinte par-dessus les rubans.
 * Donnée : `scripts/hair-grammar/measure-bun-ties.py` → `artefacts/hair-pass28/measure/ref<id>-ties.json`. Les nombres ci-dessous sont recopiés de ces fichiers (observés), sauf la couleur du lien de 47 (lue sur composantes dorées isolées : médiane de trois pièces, `#e7af49`) et les formes (déduites, marquées).
 * Observé (3 chignons pour le centroïde ; 5 pièces de couleur) : centroïde du lien à l'angle −80° / −133° / −148° (vers le bas, côté tête ; 0° = extérieur, 90° = haut), rayon 0,31 / 0,75 / 0,43 r, aire 0,04 (perles) à 0,29 r² (bande rose), élongation 1,7–2,0.
 * DÉDUIT : le nombre de perles (04 : 5 visibles + 3 sur le chignon refusé), leur rayon (≈ 0,11-0,14 r), la forme « bande » (47 : coupée par le cadre, géométrie inconnue → valeurs de la lecture à l'œil, jamais mesurées).
 */
export type TieKind = 'beads' | 'wrap' | 'band';
export interface TieSpec { readonly kind: TieKind; readonly angle: number; readonly rho: number; readonly n: number; readonly size: number; readonly color: string }
/** Couleurs OBSERVÉES des liens : 04 perles, 15 bande (2 chignons), 47 anneau (lecture sur composantes isolées). */
export const TIE_COLORS: readonly string[] = ['#6b913e', '#d07489', '#c27087', '#e7af49'];
/** Angle du centroïde du lien en repère de code (y vers le bas : 0 = extérieur, 90 = bas), en radians : 80°, 133°, 148° observés. */
const ANGLES = [80, 133, 148].map((d) => (d * Math.PI) / 180);
const ang = widenBounds(Math.min(...ANGLES), Math.max(...ANGLES), ANGLES.length, 0.1, true);
export const TIE_RANGES = { angle: [Math.max(0.9, ang.lo), Math.min(2.45, ang.hi)], rho: [0.3, 0.75], n: [5, 8], size: [0.9, 1.15], rhoBeads: [0.5, 0.7], rhoBand: [0.6, 0.85] } as const;
const EDGE = '#161616'; const EDGE_W = 0.006;

const hexRgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const rgbHex = (c: readonly number[]): string => `#${c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;
/** Mélange de `h` vers `to` (0 = `h`, 1 = `to`) : ombre (vers le noir) et reflet (vers le blanc) d'une couleur de lien. */
export const mixHex = (h: string, to: readonly number[], k: number): string => { const a = hexRgb(h); return rgbHex(a.map((x, i) => lerp(x, to[i] as number, k))); };

/** Tirage d'un lien : couleur parmi les observées (± clarté), genre libre — l'association couleur × forme est un paramètre STYLISTIQUE (3 familles observées, toute combinaison est plausible : déduit). */
export function sampleTie(g: () => number): TieSpec {
  const R = TIE_RANGES; const u = (k: 'angle' | 'rho' | 'n' | 'size'): number => lerp(R[k][0], R[k][1], g()); const kind: TieKind = (['beads', 'wrap', 'band'] as const)[Math.floor(g() * 3) % 3] as TieKind;
  const jitter = lerp(-14, 14, g()); const base = TIE_COLORS[Math.floor(g() * TIE_COLORS.length) % TIE_COLORS.length] as string; const color = rgbHex(hexRgb(base).map((x) => x + jitter));
  const rho = kind === 'beads' ? lerp(R.rhoBeads[0], R.rhoBeads[1], g()) : kind === 'band' ? lerp(R.rhoBand[0], R.rhoBand[1], g()) : u('rho');
  return { kind, angle: u('angle'), rho, n: Math.round(u('n')), size: u('size'), color };
}

const circle = (c: P2, rad: number, n = 14): P2[] => Array.from({ length: n }, (_, i) => [c[0] + rad * Math.cos((2 * Math.PI * i) / n), c[1] + rad * Math.sin((2 * Math.PI * i) / n)] as P2);
/** Pièces d'un lien sur le chignon de centre (`c`, `cy`), rayon `r`, côté `sg` ; `toUV` : (s, t) → repère du profil. Les contours sont dans le repère (s, t) de la tête. */
export function tieAccessories(T: TieSpec, c: number, r: number, cy: number, sg: 1 | -1, toUV: (s: number, t: number) => readonly [number, number]): Accessory[] {
  const pt = (th: number, rho: number): P2 => [sg * (c + rho * r * Math.cos(th)), cy + rho * r * Math.sin(th)];
  const uv = (ring: readonly P2[]): (readonly [number, number])[] => ring.map((p) => toUV(p[0], p[1]));
  const shade = mixHex(T.color, [0, 0, 0], 0.38); const light = mixHex(T.color, [255, 255, 255], 0.5); const out: Accessory[] = [];
  if (T.kind === 'beads') {
    const span = 1.75; const rad = 0.14 * r * T.size;   // arc de ~100° ; rayon de perle 0,14 r (déduit : ≈ 0,12 r mesuré à l œil sur 04, agrandi pour rester lisible à l échelle du moteur)
    for (let i = 0; i < T.n; i++) { const th = T.angle + span * (i / (T.n - 1) - 0.5); const p = pt(th, T.rho); out.push({ kind: 'bead', ring: uv(circle(p, rad)), fill: T.color, edge: EDGE, edgeW: EDGE_W }, { kind: 'bead-light', ring: uv(circle([p[0] - sg * 0.3 * rad, p[1] - 0.3 * rad], 0.32 * rad, 10)), fill: light }, { kind: 'bead-hole', ring: uv(circle([p[0] + sg * 0.25 * rad, p[1] + 0.35 * rad], 0.22 * rad, 8)), fill: EDGE }); }
  } else if (T.kind === 'wrap') {
    const c0 = pt(T.angle, T.rho); const a = 0.5 * r * T.size; const b = 0.27 * r * T.size; const tx = -Math.sin(T.angle); const ty = Math.cos(T.angle); const nx = Math.cos(T.angle); const ny = Math.sin(T.angle);   // axe long = tangent au chignon
    const at = (x: number, y: number): P2 => [sg * (c + T.rho * r * Math.cos(T.angle) + x * tx + y * nx), cy + T.rho * r * Math.sin(T.angle) + x * ty + y * ny]; void c0;
    const lens = Array.from({ length: 20 }, (_, i) => { const f = (2 * Math.PI * i) / 20; return at(a * Math.cos(f), b * Math.sin(f) * (1 - 0.3 * Math.cos(f) ** 2)); });
    out.push({ kind: 'wrap', ring: uv(lens), fill: T.color, edge: EDGE, edgeW: EDGE_W });
    for (const k of [-0.45, 0.35]) out.push({ kind: 'wrap-fold', ring: uv(Array.from({ length: 9 }, (_, i) => at(a * (k + 0.03), b * (1 - 2 * (i / 8)) * 0.8)).concat(Array.from({ length: 9 }, (_, i) => at(a * (k - 0.03 + 0.05 * Math.sin(Math.PI * (1 - i / 8))), b * (-1 + 2 * (i / 8)) * 0.8)))), fill: shade });
    out.push({ kind: 'wrap-light', ring: uv(Array.from({ length: 12 }, (_, i) => { const f = (2 * Math.PI * i) / 12; return at(a * 0.45 * Math.cos(f) + 0.12 * a, -0.45 * b + 0.14 * b * Math.sin(f)); })), fill: light });
  } else {
    const th0 = T.angle - 0.7; const th1 = T.angle + 0.7; const w = 0.07 * r * T.size; const ring: P2[] = [];
    const rr = T.rho * r; const N = 16; for (let i = 0; i <= N; i++) { const th = lerp(th0, th1, i / N); ring.push([sg * (c + (rr + w) * Math.cos(th)), cy + (rr + w) * Math.sin(th)]); }
    for (let i = N; i >= 0; i--) { const th = lerp(th0, th1, i / N); ring.push([sg * (c + (rr - w) * Math.cos(th)), cy + (rr - w) * Math.sin(th)]); }
    out.push({ kind: 'band', ring: uv(ring), fill: T.color, edge: EDGE, edgeW: EDGE_W });
    for (const f of [0.15, 0.5, 0.85]) out.push({ kind: 'rivet', ring: uv(circle(pt(lerp(th0, th1, f), T.rho), 0.4 * w, 8)), fill: light });
  }
  return out;
}
