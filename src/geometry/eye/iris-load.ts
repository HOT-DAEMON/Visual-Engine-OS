import { parseHex } from '../../core/color';
import type { OrnamentSpec } from '../../schema/eye-ornament';
import { ornamentShapes } from './ornament';
import type { Vec } from './primitives';

/**
 * CHARGE VISUELLE D'UN IRIS (passe 54) : ce que les motifs posés PAR-DESSUS le fond recouvrent réellement, en part du disque d'iris (rayon 1, aire π).
 * SOURCE UNIQUE du juge des variantes (`generation/eye-iris-judge.ts`) et de la vérification (`verify/eye-iris-art54.ts`). Les ornements sont mesurés sur les mêmes polygones
 * que le rendu (`ornamentShapes`) ; perles, rosaces, croissants et grain sur leurs dimensions déclarées (approximation d'aire, suffisante pour comparer une variante à sa famille).
 */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const shoelace = (p: readonly Vec[]): number => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a.x * b.y - b.x * a.y; }, 0)) / 2;
const perimeter = (p: readonly Vec[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + Math.hypot(b.x - a.x, b.y - a.y); }, 0);
/** Ramène un point hors de l'iris sur son bord (le rendu recoupe les motifs au disque). */
const inDisc = (q: Vec): Vec => { const r = Math.hypot(q.x, q.y); return r > 1 ? { x: q.x / r, y: q.y / r } : q; };
const FULL_ORNAMENT = { shape: 'dot', path: 'ring', count: 6, radius: 0.5, span: 360, heading: 0, length: 0.12, width: 0.08, points: 4, arms: [1], orient: 'radial', tilt: 0, grade: 0, irregularity: 0, color: '#ffffff', color2: null, brightness: 0, saturation: 0, opacity: 0.95, glow: 0, fill: true, stroke: null, strokeWidth: 0.025, continuity: 1 } as const;

export interface IrisLoad {
  /** Part du disque recouverte par les motifs (opacité comprise) ; peut dépasser 1 quand ils se superposent. */
  readonly cover: number;
  /** Part de cette couverture dont le centre tombe dans la zone centrale (rayon < 0,35) : là où vit la pupille. */
  readonly central: number;
  /** Nombre de familles de teintes (secteurs de 45°) parmi les couleurs saturées des motifs. */
  readonly hues: number;
}

const hueBucket = (hex: string): number | null => {
  const [r, g, b] = parseHex(hex).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b), c = max - Math.min(r, g, b);
  if (max === 0 || c / max < 0.35 || max < 0.25) return null;   // blancs, gris et noirs : neutres
  const h = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return Math.floor(((h * 60 + 22.5) % 360) / 45);
};

export function irisLoad(detail: Obj | null | undefined, seed = 7): IrisLoad {
  let cover = 0, central = 0;
  const hues = new Set<number>();
  const seen = (...colors: unknown[]): void => { for (const c of colors) if (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) { const b = hueBucket(c); if (b !== null) hues.add(b); } };
  const add = (area: number, r: number, opacity: number): void => { const a = (area * opacity) / Math.PI; cover += a; if (r < 0.35) central += a; };
  const d = detail ?? {};
  (d.ornaments ?? []).forEach((raw: Partial<OrnamentSpec>, k: number) => {
    const o = { ...FULL_ORNAMENT, ...raw, arms: raw.arms ?? [1] } as unknown as OrnamentSpec;
    seen(o.fill ? o.color : o.stroke, o.color2);
    for (const s of ornamentShapes(o, seed + k * 4099)) {
      const pts = s.pts.map(inDisc);
      const cx = pts.reduce((t, q) => t + q.x, 0) / pts.length, cy = pts.reduce((t, q) => t + q.y, 0) / pts.length;
      const fill = o.fill ? shoelace(pts) : 0;
      const line = o.stroke ? perimeter(pts) * o.strokeWidth * o.continuity : 0;
      add(fill + line, o.shape === 'ring' ? Math.hypot(pts[0]!.x, pts[0]!.y) : Math.hypot(cx, cy), o.opacity);
    }
  });
  for (const m of (d.motifs ?? []) as Obj[]) {
    seen(m.fill, m.stroke);
    const opacity = m.opacity ?? 0.9, line = (length: number): number => (m.stroke ? length * (m.strokeWidth ?? 0.02) * (m.continuity ?? 1) : 0);
    if (m.kind === 'beads') {
      const size = m.size ?? 0.05, elong = m.elong ?? 1;
      add((m.count ?? 8) * (Math.PI * size * size * elong * (m.points ? 0.4 : 1) + line(2 * Math.PI * size)), m.rho ?? 0.6, opacity);
    } else if (m.kind === 'crescent') add(((m.span ?? 130) * Math.PI / 180) * (m.rho ?? 0.76) * (m.width ?? 0.11) * 0.67, m.rho ?? 0.76, opacity);
    else {
      const outer = m.outer ?? 0.8, inner = (m.petals ?? 8) > 0 ? m.inner ?? 0.5 : 0, mean = (outer + inner) / 2;
      // Un aplat plein est un FOND (il porte la structure de l'iris), pas une charge : seuls les pétales et les traits comptent.
      add((m.fill && (m.petals ?? 8) > 0 ? Math.PI * (mean * mean) * 0.35 : 0) + line(2 * Math.PI * outer), (m.petals ?? 8) > 0 ? 0.5 : outer, opacity);
    }
  }
  for (const g of (d.grain ?? []) as Obj[]) {
    seen(g.color);
    add((g.count ?? 120) * Math.PI * (g.size ?? 0.012) ** 2, 0.6, g.opacity ?? 0.8);
  }
  return { cover, central, hues: hues.size };
}
