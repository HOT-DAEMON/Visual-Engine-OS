import { darken, lighten, luminance, parseHex } from '../core/color';
import { mulberry32 } from '../core/prng';
import { ornamentColor } from '../geometry/eye/ornament';
import type { OrnamentSpec } from '../schema/eye-ornament';
import type { PhotoIris } from './eye-iris-families-photo';
import { judgeIrisDetail } from './eye-iris-judge';

/**
 * VARIANTES D'UNE FAMILLE D'IRIS (passe 53). La variante 0 est la famille FIDÈLE à sa référence. Les autres gardent sa structure et font varier ses motifs selon des AXES
 * indépendants, tirés par combinaisons de 3 à 6 : nombre, taille, trajectoire, inclinaison, orientation, teinte, saturation, brillance, intensité, irrégularité,
 * bordure, continuité du contour, et motifs ajoutés. La pupille n'est jamais touchée. Passe 54 : la variante est ensuite JUGÉE contre sa famille (`eye-iris-judge.ts`, budget de charge).
 */
export const IRIS_VARIATION_SALT = 0x7a21a7e5;
export const IRIS_AXES = ['count', 'size', 'path', 'tilt', 'heading', 'hue', 'saturation', 'brightness', 'intensity', 'irregularity', 'border', 'continuity', 'extras'] as const;
export type IrisAxis = (typeof IRIS_AXES)[number];

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Rnd = () => number;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const round = (v: number): number => Math.round(v * 1000) / 1000;
const pick = <T,>(r: Rnd, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(r() * xs.length))]!;

/** Rotation de teinte (degrés) d'une couleur, luminance et saturation gardées. */
export function rotateHue(hex: string, deg: number): string {
  const [r, g, b] = parseHex(hex).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, c = max - min;
  if (c === 0) return hex;
  const s = c / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  h = (((h * 60 + deg) % 360) + 360) % 360;
  const k = (n: number): string => { const q = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * clamp(l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)), 0, 1)).toString(16).padStart(2, '0'); };
  return `#${k(0)}${k(8)}${k(4)}`;
}

/** Applique `fn` à toute couleur `#rrggbb` d'une valeur, où qu'elle soit. */
const mapColors = <T,>(v: T, fn: (c: string) => string): T => {
  if (typeof v === 'string') return (/^#[0-9a-fA-F]{6}$/.test(v) ? fn(v) : v) as T;
  if (Array.isArray(v)) return v.map((x) => mapColors(x, fn)) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapColors(x, fn)])) as T;
  return v;
};
const scaleKey = (o: Obj | undefined | null, key: string, k: number, a: number, b: number, int = false): void => {
  if (o && typeof o[key] === 'number') o[key] = int ? Math.round(clamp(o[key] * k, a, b)) : round(clamp(o[key] * k, a, b));
};

/** Les couches de motifs d'un détail d'iris, par nature. */
const layersOf = (d: Obj) => ({ orn: (d.ornaments ?? []) as Obj[], motifs: (d.motifs ?? []) as Obj[], fil: (d.filaments ?? []) as Obj[], grain: (d.grain ?? []) as Obj[] });

const AXIS: Record<Exclude<IrisAxis, 'hue' | 'saturation' | 'extras'>, (d: Obj, r: Rnd, tint: string) => void> = {
  count: (d, r) => {
    const k = pick(r, [0.55, 0.7, 1.4, 1.75]); const { orn, motifs, fil, grain } = layersOf(d);
    orn.forEach((o) => { if (o.path !== 'center' && o.count > 4) scaleKey(o, 'count', k, 3, 200, true); });
    motifs.forEach((m) => { if (m.kind === 'beads' && m.count > 1) scaleKey(m, 'count', k, 3, 64, true); if (m.kind === 'rosette' && m.petals > 0) m.petals = clamp(m.petals + (k > 1 ? 2 : -1), 3, 24); });
    fil.forEach((o) => scaleKey(o, 'count', k, 8, 600, true)); grain.forEach((o) => scaleKey(o, 'count', k, 8, 900, true));
    for (const [obj, key, a, b] of [[d.flower, 'count', 4, 8], [d.emblem, 'rays', 6, 24], [d.accent, 'spikes', 12, 48], [d.slits, 'count', 6, 36], [d.constellation, 'count', 5, 12], [d.bubbles, 'count', 4, 28]] as const) scaleKey(obj, key, k, a, b, true);
  },
  size: (d, r) => {
    const k = pick(r, [0.7, 0.82, 1.22, 1.4]), k2 = pick(r, [0.75, 1, 1.3]); const { orn, motifs, fil, grain } = layersOf(d);
    orn.forEach((o) => { if (o.shape !== 'ring') { scaleKey(o, 'length', k, 0.012, 1.3); scaleKey(o, 'width', k2, 0.004, 0.8); } else scaleKey(o, 'width', k2, 0.004, 0.12); });
    motifs.forEach((m) => { if (m.kind === 'beads') { scaleKey(m, 'size', k, 0.01, 0.3); scaleKey(m, 'elong', k2, 0.5, 3); } else if (m.kind === 'crescent') scaleKey(m, 'width', k, 0.02, 0.3); else if (m.petals > 0) scaleKey(m, 'outer', k > 1 ? 1.1 : 0.9, 0.12, 0.98); });
    fil.forEach((o) => scaleKey(o, 'width', k, 0.002, 0.04)); grain.forEach((o) => scaleKey(o, 'size', k, 0.003, 0.16));
    scaleKey(d.halftone, 'size', k, 0.1, 0.6); scaleKey(d.flower, 'reach', k > 1 ? 1.08 : 0.9, 0.4, 0.95); scaleKey(d.flower, 'width', k2, 0.5, 1.2);
  },
  path: (d, r) => {
    const { orn, motifs, fil } = layersOf(d);
    orn.forEach((o) => {
      if (o.path === 'ring' && o.count > 4) { o.path = pick(r, ['spiral', 'arc', 'scatter']); if (o.path === 'spiral') o.span = pick(r, [540, 720, 900]); if (o.path === 'arc') o.span = pick(r, [180, 240, 300]); if (o.path === 'scatter') o.span = 360; }
      else if (o.path !== 'center') scaleKey(o, 'radius', pick(r, [0.75, 1.2]), 0.15, 0.95);
    });
    const shift = pick(r, [-0.14, -0.08, 0.08, 0.14]);
    motifs.forEach((m) => { if (m.kind === 'beads') { m.rho = round(clamp(m.rho + shift, 0.12, 0.92)); m.spread = round(clamp((m.spread ?? 0) + Math.abs(shift) / 2, 0, 0.3)); } });
    fil.forEach((o) => { o.curl = round(clamp((o.curl ?? 0) + pick(r, [-0.8, -0.45, 0.45, 0.8]), -1, 1)); });
  },
  tilt: (d, r) => {
    const deg = pick(r, [-45, -30, -18, 18, 30, 45]); const { orn, motifs, fil } = layersOf(d);
    orn.forEach((o) => { o.tilt = round(clamp((o.tilt ?? 0) + deg, -180, 180)); });
    motifs.forEach((m) => { if (m.kind !== 'crescent') m.twist = round((((m.twist ?? 0) + deg + 540) % 360) - 180); });
    fil.forEach((o) => { o.curl = round(clamp((o.curl ?? 0) + deg / 90, -1, 1)); });
    if (d.flower) d.flower.twist = round(clamp((d.flower.twist ?? 0) + deg, -45, 45));
  },
  heading: (d, r) => {
    const turn = pick(r, [90, 180, 270]); const { orn, motifs } = layersOf(d);
    orn.forEach((o) => { o.heading = ((o.heading ?? 0) + turn) % 360; });
    motifs.forEach((m) => { if (m.kind === 'crescent') m.angle = round((((m.angle ?? 90) + turn + 540) % 360) - 180); else m.twist = round((((m.twist ?? 0) + turn + 540) % 360) - 180); });
    if (d.halftone) d.halftone.axisDeg = round((((d.halftone.axisDeg ?? -90) + turn + 540) % 360) - 180);
    if (d.emblem && typeof d.emblem.moonDeg === 'number') d.emblem.moonDeg = round((((d.emblem.moonDeg + turn + 540) % 360) - 180));
  },
  brightness: (d, r) => {
    const up = r() < 0.6, k = pick(r, [0.22, 0.38]);
    // Les aplats très sombres sont STRUCTURELS (évidements, cratères) : les éclaircir effacerait la forme.
    const f = (c: string): string => (luminance(c) < 0.02 ? c : up ? lighten(c, k) : darken(c, k)); const { orn, motifs, fil, grain } = layersOf(d);
    orn.forEach((o) => { o.brightness = up ? k : -k; });
    for (const list of [motifs, fil, grain]) list.forEach((o) => { for (const key of ['fill', 'color', 'stroke']) if (typeof o[key] === 'string') o[key] = f(o[key]); });
    if (d.accent) d.accent.color = f(d.accent.color);
  },
  intensity: (d, r) => {
    const k = pick(r, [0.6, 0.75, 1.3, 1.5]); const { orn, motifs, fil, grain } = layersOf(d);
    for (const list of [orn, fil, grain]) list.forEach((o) => scaleKey(o, 'opacity', k, 0.3, 1));
    motifs.forEach((m) => scaleKey(m, 'opacity', k, 0.75, 1));   // structure de l'iris : jamais effacée
    orn.forEach((o) => { o.glow = round(clamp((o.glow ?? 0) + (k > 1 ? 0.45 : -0.3), 0, 1)); });
    for (const o of [d.accent, d.halftone, d.flower]) scaleKey(o, 'opacity', k, 0.3, 1);
  },
  irregularity: (d, r) => {
    const up = r() < 0.75, v = pick(r, [0.45, 0.7, 0.95]); const { orn, motifs, fil, grain } = layersOf(d);
    orn.forEach((o) => { if (o.shape !== 'ring' && o.path !== 'center') o.irregularity = up ? v : 0; });
    motifs.forEach((m) => { if (m.kind === 'beads' && m.count > 1) m.jitter = up ? v : 0; });
    fil.forEach((o) => { o.clump = up ? v : 0; }); grain.forEach((o) => { o.ragged = up ? v : 0; o.cluster = up ? v : 0; });
    if (d.flower) d.flower.irregularity = up ? round(v * 0.5) : 0;
  },
  border: (d, r, tint) => {
    const color = pick(r, ['#ffffff', '#fff1b8', '#1a0c22', lighten(tint, 0.5), rotateHue(tint, 150)]), width = pick(r, [0.01, 0.016, 0.024]); const { orn, motifs } = layersOf(d);
    orn.forEach((o) => { if (o.length >= 0.04) { o.stroke = color; o.strokeWidth = width; } });
    motifs.forEach((m) => { if (m.kind !== 'crescent') { m.stroke = color; m.strokeWidth = width; if (m.kind === 'rosette' && m.fill === null) m.fill = null; } });
    if (d.flower) d.flower.rim = round(clamp((d.flower.rim ?? 0.4) + 0.35, 0, 1));   // la fleur n'a pas de couleur de contour : son liseré s'affirme
  },
  continuity: (d, r, tint) => {
    const v = pick(r, [0.2, 0.4, 0.65]); const { orn, motifs } = layersOf(d);
    orn.forEach((o) => { if (o.length >= 0.04) { o.continuity = v; o.stroke = o.stroke ?? lighten(tint, 0.6); o.strokeWidth = o.strokeWidth ?? 0.016; } });
    motifs.forEach((m) => { if (m.kind !== 'crescent') { m.continuity = v; m.stroke = m.stroke ?? lighten(tint, 0.6); m.strokeWidth = m.strokeWidth ?? 0.016; } });
  },
};

/** Géométrie : après variation, aucune perle ne dépasse le limbe (on resserre la dispersion, puis l'anneau, puis la taille). */
function keepInIris(d: Obj): void {
  for (const m of (d.motifs ?? []) as Obj[]) {
    if (m.kind !== 'beads') continue;
    const reach = (): number => m.rho + (m.spread ?? 0) + m.size * (1 + (m.jitter ?? 0.3)) * Math.max(1, m.elong ?? 1);
    if (reach() > 1.03 && m.spread) m.spread = 0;
    while (reach() > 1.03 && m.rho > 0.4) m.rho = round(m.rho - 0.02);
    while (reach() > 1.03 && m.size > 0.012) m.size = round(m.size * 0.92);
  }
}

/** Motifs AJOUTÉS : 1 ou 2 couches tirées axe par axe, fines (elles enrichissent sans masquer la structure de la référence). */
function extras(r: Rnd, tint: string): OrnamentSpec[] {
  const span = (a: number, b: number): number => round(a + (b - a) * r());
  const palette = ['#ffffff', '#fff1b8', lighten(tint, 0.45), lighten(tint, 0.7), rotateHue(lighten(tint, 0.3), 140), rotateHue(lighten(tint, 0.3), -90), darken(tint, 0.55)];
  return Array.from({ length: pick(r, [1, 1, 2]) }, (): OrnamentSpec => {
    const shape = pick(r, ['star', 'dot', 'diamond', 'drop', 'bar', 'crescent', 'ring', 'heart'] as const), ring = shape === 'ring';
    // Trajectoires de COURONNE seulement : un motif ajouté qui traverse le centre se lit comme un autocollant posé sur l'emblème.
    const path = ring ? 'center' : pick(r, ['ring', 'ring', 'arc', 'spiral'] as const);
    const count = ring ? 1 : pick(r, [4, 6, 8, 12, 18, 28, 44]), small = count > 16 ? 0.6 : 1, outlined = r() < 0.3;
    return {
      shape, path, count,
      radius: ring ? 0 : span(0.6, 0.86), span: path === 'spiral' ? span(420, 900) : ring ? span(150, 360) : span(90, 360),
      heading: pick(r, [0, 45, 90, 180, 270]),
      length: ring ? span(0.45, 0.88) : round(span(0.06, 0.14) * small), width: ring ? span(0.008, 0.028) : round(span(0.022, 0.06) * small),
      points: pick(r, [4, 5, 6, 8]), arms: pick(r, [[1], [1, 0.55], [1.3, 0.8, 1, 0.8]]),
      orient: pick(r, ['radial', 'radial', 'tangent', 'fixed', 'inward'] as const), tilt: shape === 'heart' ? 0 : pick(r, [0, 0, 20, -20, 45, 90]),
      grade: ring ? 0 : pick(r, [0, 0, -0.8, 0.8]), irregularity: ring ? 0 : pick(r, [0, 0.25, 0.55, 0.9]),
      color: pick(r, palette), color2: r() < 0.5 ? null : pick(r, palette),
      brightness: pick(r, [0, 0, 0.2, 0.4]), saturation: pick(r, [0, 0.3, 0.6, -0.3]), opacity: span(0.65, 0.95), glow: pick(r, [0, 0, 0.35, 0.7]),
      fill: !(outlined && r() < 0.5), stroke: outlined ? pick(r, palette) : null, strokeWidth: span(0.008, 0.02), continuity: outlined && r() < 0.5 ? span(0.25, 0.7) : 1,
    };
  });
}

/** Axes d'une variante : 3 à 6 axes distincts, tirés par la graine. Source unique de `varyIris` et des preuves. */
export function irisAxesOf(variant: number): IrisAxis[] {
  if (variant === 0) return [];
  const r = mulberry32((variant ^ IRIS_VARIATION_SALT) >>> 0);
  const pool = [...IRIS_AXES];
  const axes = Array.from({ length: 3 + Math.floor(r() * 4) }, () => pool.splice(Math.floor(r() * pool.length), 1)[0]!);
  // Au moins un axe UNIVERSEL : une famille sans motifs (08a) resterait sinon identique à sa référence.
  if (!axes.includes('hue') && !axes.includes('extras')) axes[0] = r() < 0.5 ? 'hue' : 'extras';
  return axes;
}

/** Variante d'un iris de famille. `axes` force les axes (preuves) ; sinon `irisAxesOf(variant)`. `judged: false` = avant le juge (passe 54), pour les preuves avant / après. */
export function varyIris(iris: PhotoIris, variant: number, axes: readonly IrisAxis[] = irisAxesOf(variant), judged = true): PhotoIris {
  if (!axes.length) return iris;
  const out = JSON.parse(JSON.stringify(iris)) as Obj;
  out.detail = out.detail ?? {};
  const tint: string = out.chroma?.upper?.[out.chroma.upper.length >> 1] ?? out.base?.[1]?.color ?? '#6fb8e0';
  // Ordre fixe (celui de `IRIS_AXES`), un flux par axe : un axe ajouté ne change pas le tirage des autres.
  for (const axis of IRIS_AXES) {
    if (!axes.includes(axis)) continue;
    const r = mulberry32((variant ^ IRIS_VARIATION_SALT ^ Math.imul(IRIS_AXES.indexOf(axis) + 1, 0x9e3779b1)) >>> 0);
    if (axis === 'extras') out.detail.ornaments = [...(out.detail.ornaments ?? []), ...extras(r, tint)].slice(0, 10);
    else if (axis === 'hue' || axis === 'saturation') {
      const deg = pick(r, [40, 80, 140, 200, 260, 310]), sat = pick(r, [-0.45, -0.25, 0.3, 0.55]);
      const fn = (c: string): string => (axis === 'hue' ? rotateHue(c, deg) : ornamentColor(c, 0, sat));
      for (const key of ['detail', 'layers', 'chroma', 'base', 'highlights', 'glow']) if (out[key]) out[key] = mapColors(out[key], fn);
    } else AXIS[axis](out.detail, r, tint);
  }
  keepInIris(out.detail);
  if (judged) out.detail = judgeIrisDetail((iris.detail ?? {}) as Obj, out.detail as Obj, 7, { light: lighten(tint, 0.45), pale: lighten(tint, 0.75) });
  return out as unknown as PhotoIris;
}
