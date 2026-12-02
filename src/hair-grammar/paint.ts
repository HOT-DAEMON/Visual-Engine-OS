import { bladeOutline, makeBlade, smoothPath, type Blade } from './blade';
import { viewRayInHead, type HeadSpec, type View } from './head';
import { walk, type LockSpec } from './lock';
import type { V2 } from './vec';

/**
 * PEINTURE d'une coiffure : chaque mèche devient une lame 2D remplie (ton), cernée d'un trait d'encre dont l'épaisseur varie
 * (bord d'ombre en croissant côté `shadow`), avec quelques brins fins. Couches : `back` (derrière la tête : faces cachées),
 * `front` (sur le crâne), `over` (devant le visage). Le tout est du SVG de chemins : aucun filtre, rastérisation rapide.
 */
export interface PaintStyle {
  readonly ink: string;
  readonly lineW: number;
  readonly light: string;
  readonly mid: string;
  readonly dark: string;
}
export const INK: PaintStyle = { ink: '#111', lineW: 0.85, light: '#f3f1ee', mid: '#e2e0dd', dark: '#26262a' };

const f = (v: number): string => (Math.round(v * 100) / 100).toString();
const pt = (p: V2): string => `${f(p.x)} ${f(p.y)}`;

/** Remplissage d'après le ton relatif (−1 sombre … +1 clair). */
export function fillOf(tone: number, st: PaintStyle): string {
  if (tone <= -0.6) return st.dark;
  if (tone < 0) return st.mid;
  return st.light;
}

/** Polygone du croissant d'ombre d'une lame (partagé par le rendu SVG et l'ajustement par synthèse : un seul calcul). */
export function crescentPolygon(blade: Blade, tone: number): V2[] {
  const inset = blade.right.map((p, i) => { const c = blade.spine[i] as V2; return { x: p.x + (c.x - p.x) * 0.3, y: p.y + (c.y - p.y) * 0.3 }; });
  const n = blade.right.length; const a: V2[] = []; const b: V2[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1); const k = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.03) / 0.94))) ** 0.7 * (tone < 0 ? 0.5 : 1);
    const e = blade.right[i] as V2; const m = inset[i] as V2;
    a.push(e); b.push({ x: e.x + (m.x - e.x) * k, y: e.y + (m.y - e.y) * k });
  }
  return [...a, ...b.reverse()];
}

/** Brins fins d'une lame (polylignes parallèles à l'axe). */
export function strandLines(blade: Blade, strands: number): V2[][] {
  const out: V2[][] = [];
  for (let s = 0; s < strands; s++) {
    const u = ((s + 1) / (strands + 1)) * 2 - 1;
    const i0 = Math.floor(blade.spine.length * 0.12); const i1 = Math.floor(blade.spine.length * (0.62 + 0.3 * ((s * 7) % 5) / 5));
    const line: V2[] = [];
    for (let i = i0; i <= i1; i++) { const l = blade.left[i] as V2; const r = blade.right[i] as V2; const k = (u + 1) / 2; line.push({ x: l.x + (r.x - l.x) * k, y: l.y + (r.y - l.y) * k }); }
    if (line.length > 3) out.push(line);
  }
  return out;
}

/** Couche d'une mèche d'après la normale moyenne de sa partie centrale (même règle pour le rendu et l'ajustement). */
export function layerOfLock(L: LockSpec, blade: Blade): 'back' | 'front' | 'over' {
  if (L.layer !== 'auto') return L.layer;
  const mid = blade.facing.slice(Math.floor(blade.facing.length * 0.2), Math.floor(blade.facing.length * 0.8));
  const meanFacing = mid.reduce((a, b) => a + b, 0) / Math.max(1, mid.length);
  return meanFacing < -0.05 ? 'back' : 'front';
}

export interface PaintedLock { readonly spec: LockSpec; readonly blade: Blade; readonly layer: 'back' | 'front' | 'over'; readonly svg: string }

/**
 * Peint une mèche. `svg` est PARESSEUX (getter énumérable, mémoïsé) : contour lissé, croissant d'ombre et brins ne sont construits qu'à la première lecture. Les recherches (`closeFlanks`, `clearCorridor` : des milliers de candidates
 * dont seules la lame et la couche servent) ne les paient plus (≈ 35 % du coût de `paintLock`, mesuré au profil CPU) ; tout consommateur du SVG (copie par spread comprise) lit la même valeur qu'avant, au caractère près.
 */
export function paintLock(h: HeadSpec, L: LockSpec, view: View, st: PaintStyle = INK): PaintedLock {
  let memo = PAINT_MEMO.get(L); if (!memo) { memo = []; PAINT_MEMO.set(L, memo); }
  for (const m of memo) if (m.h === h && m.view === view && m.st === st) return m.out;
  const out = paintLockRaw(h, L, view, st); if (memo.length >= 4) memo.shift(); memo.push({ h, view, st, out }); return out;
}
/**
 * Mémo par IDENTITÉ de (mèche, tête, vue, style) : une mèche non modifiée garde le même `PaintedLock` — donc la même lame — d'un tour de réparation / de vérification à l'autre, ce qui rend possible le cache des relations de
 * recouvrement par couple de lames (`occlusion.ts`). Valide parce que `LockSpec`, `HeadSpec`, `View` sont traités en lecture seule et que lames et mèches peintes ne sont jamais modifiées en place (vérifié par recherche dans le code).
 * Une mèche éditée est un NOUVEL objet (spread) : aucune entrée périmée possible. Au plus 4 variantes (tête, vue, style) par mèche.
 */
const PAINT_MEMO = new WeakMap<LockSpec, { h: HeadSpec; view: View; st: PaintStyle; out: PaintedLock }[]>();

function paintLockRaw(h: HeadSpec, L: LockSpec, view: View, st: PaintStyle): PaintedLock {
  const ray = viewRayInHead(view);
  const samples = walk(h, L);
  const blade = makeBlade(L, samples, view, ray);
  const layer = layerOfLock(L, blade);
  let svg: string | undefined;
  const build = (): string => {
    const parts: string[] = [];
    parts.push(`<path d="${smoothPath(bladeOutline(blade), true)}" fill="${fillOf(L.tone, st)}" stroke="${st.ink}" stroke-width="${st.lineW}" stroke-linejoin="round"/>`);
    // Bord d'ombre : croissant côté droit de la lame (sens racine → pointe), plus épais au milieu.
    parts.push(`<path d="${smoothPath(crescentPolygon(blade, L.tone), true)}" fill="#111"/>`);
    // Brins fins parallèles à l'axe (texture).
    for (const line of strandLines(blade, L.strands)) parts.push(`<path d="${smoothPath(line)}" fill="none" stroke="#111" stroke-width="0.4" opacity="0.6"/>`);
    return parts.join('');
  };
  void pt;
  const out = { spec: L, blade, layer } as { spec: LockSpec; blade: Blade; layer: 'back' | 'front' | 'over'; svg: string };
  Object.defineProperty(out, 'svg', { enumerable: true, configurable: true, get: () => (svg ??= build()) });
  return out;
}

export interface HairPainting { readonly back: string; readonly front: string; readonly over: string; readonly locks: PaintedLock[] }

export function paintHair(h: HeadSpec, locks: readonly LockSpec[], view: View, st: PaintStyle = INK): HairPainting {
  const painted = locks.map((L) => paintLock(h, L, view, st));
  const pick = (l: 'back' | 'front' | 'over'): string => painted.filter((p) => p.layer === l).map((p) => p.svg).join('');
  return { back: pick('back'), front: pick('front'), over: pick('over'), locks: painted };
}
