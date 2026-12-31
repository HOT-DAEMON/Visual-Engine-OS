import { cells, clamp01, fbm, hash, smooth } from './noise';
import { curve, near } from './curves';
import { sOf, tOf, zoneOf, zoneWeight } from './chart';
import { coat, type NodeContext, type SkinNode } from './nodes';
import type { Channel } from './states';
import type { SkinZoneId } from '../../schema';

/** FILMS ET DÉPÔTS de surface : sébum, eau, sueur (gouttes persistantes), larmes, poussière, boue, squames. Jamais de pigment. */
export interface Drop { readonly id: number; readonly s: number; readonly t: number; readonly r: number; readonly trail: number }
const SWEAT_SITES: readonly SkinZoneId[] = ['forehead', 'forehead', 'forehead', 'temple', 'noseBridge', 'upperLip', 'cheek', 'chin', 'neckFront', 'neckSide'];

/**
 * Gouttes : la goutte `i` a une position, une taille et un seuil d'apparition fixes ; elle existe dès que la sueur locale dépasse son seuil
 * (identité persistante d'une image à l'autre), et les grosses glissent avec le temps (gravité).
 */
export function droplets(c: NodeContext): Drop[] {
  const sw = c.states.zones.get('sweat'), wet = c.cx.surface.wetness;
  if (!sw && wet <= 0) return [];
  const seed = c.cx.identity.seed + 700, out: Drop[] = [], born = c.cx.states.events.filter((e) => ['effort', 'heat', 'water', 'fever', 'fear'].includes(e.kind));
  const t0 = born.length ? Math.min(...born.map((e) => e.at)) : 0;
  for (let i = 0; i < 170; i++) {
    const id = SWEAT_SITES[i % SWEAT_SITES.length]!, q = zoneOf(id)!, rad = Math.sqrt(hash(seed, i, 1)), a = hash(seed, i, 2) * Math.PI * 2, side = q.paired && hash(seed, i, 3) < 0.5 ? -1 : 1;
    const theta = side * q.theta + q.rt * rad * Math.cos(a), v = q.v + q.rv * rad * Math.sin(a);
    const local = sw ? Math.max(sw.get(id) ?? 0, sw.get('*') ?? 0) : 0, amount = Math.max(local, wet * 0.75);
    if (amount * amount < 0.08 + 0.92 * hash(seed, i, 4)) continue;
    const big = hash(seed, i, 5) ** 3, r = (0.55 + 1.7 * big) * (0.7 + 0.5 * amount);
    const slide = big > 0.22 ? Math.min(26, Math.max(0, c.cx.states.time - t0 - 240 * hash(seed, i, 6)) * 0.035 * big) : 0;
    out.push({ id: i, s: sOf(theta), t: tOf(v) + slide, r: c.style.hard ? r * 1.6 : r, trail: slide });
  }
  return c.style.hard ? out.filter((d) => d.id % 5 === 0) : out;
}

export function filmNodes(c: NodeContext, drops: readonly Drop[]): SkinNode[] {
  const { cx, states: st, mmPerPx } = c, seed = cx.identity.seed, sf = cx.surface, out: SkinNode[] = [];
  const add = (id: string, apply: SkinNode['apply'], source: SkinNode['source'] = 'environment'): void => { out.push({ id, source, depth: 'surface', nature: 'material', apply }); };
  const zone = (ch: Channel, p: Parameters<typeof zoneWeight>[0]): number => { const m = st.zones.get(ch); if (!m) return 0; let v = 0; for (const [z, k] of m) v = Math.max(v, z === '*' ? k : k * zoneWeight(p, z)); return v; };
  if (sf.sebum > 0) add('film.sebum', (a, { p }) => {
    const w = Math.max(zoneWeight(p, 'forehead'), zoneWeight(p, 'noseBridge'), zoneWeight(p, 'noseTip'), 0.9 * zoneWeight(p, 'ala'), 0.75 * zoneWeight(p, 'chin'), 0.5 * zoneWeight(p, 'cheekbone'));
    a.gloss = Math.max(a.gloss, sf.sebum * w);
  }, 'physiology');
  if (sf.wetness > 0 || st.zones.has('wet')) add('film.water', (a, { p, s, t }) => {
    const w = Math.max(sf.wetness, zone('wet', p));
    if (w <= 0) return;
    // Film en plaques et coulées : des reflets NETS, contrairement au gras.
    const patch = smooth(-0.05, 0.45, fbm(s / 7, t / 15, 0, seed + 60, 3));
    a.gloss = Math.max(a.gloss, 0.6 * w); a.glint = Math.max(a.glint, w * patch);
  });
  if (drops.length > 0) add('film.droplets', (a, { s, t }) => {
    for (const d of drops) {
      const dx = s - d.s, dy = t - d.t, r = Math.max(d.r, 0.9 * mmPerPx);
      if (Math.abs(dx) > r * 2 || dy > r * 2 || dy < -(d.trail + r * 2)) continue;
      const q = Math.hypot(dx, dy) / r;
      if (q < 1) {
        a.glint = Math.max(a.glint, 0.9);
        // Lentille : point lumineux en haut à gauche, bord inférieur assombri.
        if (Math.hypot(dx + 0.32 * r, dy + 0.36 * r) < 0.34 * r) coat(a, [255, 255, 255], 0.85);
        else coat(a, [60, 34, 30], 0.18 * smooth(0.55, 1, q) * smooth(-0.3, 0.8, dy / r));
      } else if (dy > 0 && q < 1.7) coat(a, [45, 24, 22], 0.22 * (1.7 - q) * clamp01(dy / r));
      else if (d.trail > 1 && dy < 0 && dy > -d.trail && Math.abs(dx) < r * 0.45) a.glint = Math.max(a.glint, 0.6 * (1 + dy / d.trail));
    }
  }, 'physiology');
  if (st.zones.has('tears')) {
    // Coulée : du coin de l'œil au menton, en suivant le sillon de la joue ; l'ondulation évite le trait rectiligne.
    const lines = [-1, 1].map((sg) => {
      const way = [[14, 0.466], [19, 0.54], [27, 0.645], [26, 0.78], [20, 0.93]] as const, pts: [number, number][] = [];
      for (let i = 0; i < way.length - 1; i++) for (let k = 0; k < 5; k++) { const u = k / 5, a = way[i]!, b = way[i + 1]!, y = a[1] + (b[1] - a[1]) * u; pts.push([sOf(sg * (a[0] + (b[0] - a[0]) * u)) + 2.2 * fbm(y * 17, sg, 0, seed + 75), tOf(y)]); }
      return curve(pts, 1.1, 1);
    });
    const reach = clamp01(st.tearsAge / 35), amt = st.zones.get('tears')!.get('*') ?? 0;
    add('film.tears', (a, { s, t }) => {
      for (const l of lines) {
        const n = near(l, s, t);
        if (!n || n.u > reach) continue;
        const k = Math.exp(-((n.d / Math.max(1.1, mmPerPx)) ** 2)) * amt, head = Math.exp(-(((n.u - reach) / 0.04) ** 2));
        a.glint = Math.max(a.glint, k); a.gloss = Math.max(a.gloss, 0.5 * k);
        coat(a, [255, 255, 255], k * (0.08 + 0.4 * head));
      }
    }, 'physiology');
  }
  if (sf.dryness > 0 || st.zones.has('dryness')) add('film.flakes', (a, { p, s, t }) => {
    const d = Math.max(sf.dryness, zone('dryness', p));
    if (d <= 0) return;
    const w = Math.max(zoneWeight(p, 'cheek'), zoneWeight(p, 'forehead'), zoneWeight(p, 'perioral'), zoneWeight(p, 'lips'), zoneWeight(p, 'chin'), 0.25);
    const n = fbm(s / 2.2, t / 1.4, 0, seed + 70, 3), rim = cells(s / 3, t / 2.4, seed + 71);
    coat(a, [240, 228, 218], d * w * (0.6 * smooth(0.18, 0.5, n) + 0.3 * (1 - smooth(0.02, 0.12, rim.d2 - rim.d1))));
    a.gloss *= 1 - d;
  });
  if (st.zones.has('dust')) add('material.dust', (a, { p, s, t }) => {
    const k = zone('dust', p);
    // Voile fin et granuleux, à peine inégal (la poussière ne forme pas de taches).
    const grain = hash(Math.floor(s * 1.6), Math.floor(t * 1.6), seed), veil = 0.3 + 0.18 * fbm(s / 34, t / 34, 0, seed + 80, 3);
    coat(a, [176, 148, 112], k * (veil + (grain > 0.82 ? 0.4 : 0)));
  });
  if (st.zones.has('mud')) {
    const age = c.cx.states.time - Math.min(...c.cx.states.events.filter((e) => e.kind === 'mud').map((e) => e.at)), dry = clamp01(age / 3600);
    add('material.mud', (a, { p, s, t }) => {
      const k = zone('mud', p);
      if (k <= 0) return;
      // Plaques franches surtout sur le bas du visage, et éclaboussures rondes autour.
      const n = fbm(s / 34 , t / 30, 0, seed + 90, 3) + 0.22 * fbm(s / 8, t / 8, 3, seed + 91, 2) + 0.75 * (Math.min(p.v, 0.95) - 0.72);
      const drop = cells(s / 11, t / 11, seed + 93), splash = drop.id > 0.8 ? 1 - smooth(0.1, 0.2 + 0.12 * ((drop.id * 7) % 1), drop.d1) : 0;
      const m = k * Math.max(smooth(0.13, 0.19, n), splash);
      // La boue sèche s'éclaircit, devient mate et se craquelle.
      const crack = dry > 0.5 ? 1 - smooth(0.02, 0.09, cells(s / 6, t / 6, seed + 92).d2 - cells(s / 6, t / 6, seed + 92).d1) : 0;
      coat(a, [74 + 68 * dry, 52 + 56 * dry, 34 + 44 * dry], 0.96 * m * (1 - 0.85 * crack));
      a.glint = Math.max(a.glint, 0.5 * m * (1 - dry));
    });
  }
  return out;
}
