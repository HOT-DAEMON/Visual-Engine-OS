import type { SkinStates, SkinZoneId } from '../../schema';

/**
 * ÉTATS TEMPORAIRES — architecture causale : événement → réponses physiologiques / de surface → canaux de composition.
 * Chaque réponse a sa latence, son temps de montée, sa décroissance et son seuil ; la rougeur monte vite et s'efface plus lentement.
 * Aucune mémoire cachée : l'état à l'instant `time` est une fonction PURE de l'historique des événements (rejouable, sans saut entre images).
 */
export type Channel = 'flush' | 'pallor' | 'cyanosis' | 'periorbital' | 'sweat' | 'wet' | 'tears' | 'dryness' | 'goosebumps' | 'dust' | 'mud' | 'wrinkle';
export interface Response {
  readonly channel: Channel; readonly zones: readonly (readonly [SkinZoneId, number])[] | null; readonly amp: number;
  readonly latency: number; readonly rise: number; readonly decay: number; readonly threshold?: number; readonly set?: string;
}
type Zones = Response['zones'];
const r = (channel: Channel, zones: Zones, amp: number, latency: number, rise: number, decay: number, extra: Partial<Response> = {}): Response => ({ channel, zones, amp, latency, rise, decay, ...extra });
const FLUSH_FACE: Zones = [['cheek', 1], ['noseTip', 0.6], ['forehead', 0.45], ['ear', 0.7], ['neckFront', 0.35], ['chin', 0.35]];
const BLUSH: Zones = [['cheek', 1], ['cheekbone', 0.7], ['ear', 0.85], ['noseBridge', 0.35]];
const EXTREMITY: Zones = [['noseTip', 1], ['ala', 0.8], ['ear', 1], ['cheek', 0.55]];
const SWEAT: Zones = [['forehead', 1], ['noseBridge', 0.8], ['upperLip', 0.9], ['temple', 0.8], ['neckFront', 0.6], ['cheek', 0.35], ['chin', 0.4]];
export const RESPONSES: Readonly<Record<string, readonly Response[]>> = {
  effort: [r('flush', FLUSH_FACE, 1, 15, 90, 420), r('sweat', SWEAT, 1, 90, 240, 700, { threshold: 0.25 })],
  heat: [r('flush', FLUSH_FACE, 0.8, 30, 150, 300), r('sweat', SWEAT, 0.8, 60, 200, 500, { threshold: 0.2 })],
  cold: [r('pallor', null, 0.55, 3, 30, 150), r('cyanosis', [['lips', 1]], 0.8, 120, 300, 260, { threshold: 0.4 }), r('flush', EXTREMITY, 0.9, 45, 180, 360), r('cyanosis', EXTREMITY, 0.25, 90, 300, 300), r('goosebumps', null, 1, 2, 12, 45, { threshold: 0.2 })],
  embarrassment: [r('flush', BLUSH, 1.1, 1.5, 7, 60, { threshold: 0.1 })],
  fear: [r('pallor', null, 1, 0.8, 3, 90), r('goosebumps', null, 0.6, 1, 6, 30), r('sweat', SWEAT, 0.35, 6, 30, 200)],
  fever: [r('flush', [['cheek', 1], ['forehead', 0.9], ['noseBridge', 0.4], ['chin', 0.5]], 0.85, 60, 600, 1800), r('sweat', SWEAT, 0.55, 300, 900, 1200), r('periorbital', null, 0.35, 60, 600, 1800)],
  fatigue: [r('periorbital', null, 1, 0, 1200, 3600), r('pallor', null, 0.3, 0, 1200, 3600)],
  dehydration: [r('dryness', null, 1, 0, 1800, 3600), r('periorbital', null, 0.5, 0, 1800, 3600)],
  crying: [r('flush', [['lidUpper', 1], ['underEye', 1], ['noseTip', 0.9], ['ala', 0.9], ['cheek', 0.4]], 0.85, 3, 30, 600), r('tears', null, 1, 4, 12, 90)],
  irritation: [r('flush', null, 1, 4, 30, 1500)],
  slap: [r('flush', null, 1.3, 0.3, 3, 420)],
  water: [r('wet', null, 1, 0, 1, 200), r('sweat', SWEAT, 0.8, 0, 2, 120)],
  dust: [r('dust', null, 1, 0, 1, 1e9)],
  mud: [r('mud', null, 1, 0, 1, 1e9)],
  smile: [r('wrinkle', null, 1, 0, 0.25, 0.35, { set: 'nasolabial' }), r('wrinkle', null, 0.7, 0.05, 0.3, 0.35, { set: 'crowsFeet' }), r('wrinkle', null, 0.4, 0.05, 0.3, 0.35, { set: 'underEye' })],
  frown: [r('wrinkle', null, 1, 0, 0.2, 0.4, { set: 'glabella' })],
  surprise: [r('wrinkle', null, 1, 0, 0.15, 0.35, { set: 'forehead' })],
  squint: [r('wrinkle', null, 1, 0, 0.2, 0.3, { set: 'crowsFeet' }), r('wrinkle', null, 0.8, 0, 0.2, 0.3, { set: 'underEye' })],
};

/** Enveloppe temporelle d'une réponse (0 … 1) : latence, montée exponentielle, puis décroissance PROPRE après la fin de la cause. */
export function envelope(time: number, at: number, duration: number | undefined, q: Response): number {
  const start = at + q.latency;
  if (time <= start) return 0;
  const end = duration === undefined ? Infinity : at + duration + q.latency;
  const up = (t: number): number => 1 - Math.exp((-3 * Math.max(0, t - start)) / Math.max(1e-3, q.rise));
  return time <= end ? up(time) : up(end) * Math.exp((-3 * (time - end)) / Math.max(1e-3, q.decay));
}

export interface LocalLesion { readonly kind: 'bruise' | 'wound' | 'slap' | 'irritation'; readonly theta: number; readonly v: number; readonly amount: number; readonly ageDays: number; readonly seed: number }
export interface StateField {
  /** Intensité par canal et par région ; la clé `*` vaut pour toute la peau. */
  readonly zones: ReadonlyMap<Channel, ReadonlyMap<SkinZoneId | '*', number>>;
  readonly wrinkles: ReadonlyMap<string, number>;
  readonly lesions: readonly LocalLesion[];
  readonly tearsAge: number;
}

export function evaluateStates(st: SkinStates): StateField {
  const zones = new Map<Channel, Map<SkinZoneId | '*', number>>(), wrinkles = new Map<string, number>(), lesions: LocalLesion[] = [];
  let tearsAge = 0;
  // Composition « probabiliste » : deux causes du même canal s'ajoutent sans dépasser 1 ni s'écraser.
  const add = <K>(m: Map<K, number>, k: K, v: number): void => { const o = m.get(k) ?? 0; m.set(k, 1 - (1 - o) * (1 - Math.min(1, v))); };
  st.events.forEach((e, i) => {
    const age = st.time - e.at;
    if (age < 0) return;
    if (e.kind === 'bruise' || e.kind === 'wound') {
      lesions.push({ kind: e.kind, theta: e.theta ?? 34, v: e.v ?? 0.6, amount: e.intensity, ageDays: age / 86400, seed: i + 1 });
      return;
    }
    for (const q of RESPONSES[e.kind] ?? []) {
      const th = q.threshold ?? 0, drive = Math.max(0, (e.intensity - th) / (1 - th));
      const v = drive * q.amp * envelope(st.time, e.at, e.duration, q);
      if (v < 0.004) continue;
      if (q.channel === 'wrinkle') { add(wrinkles, q.set!, v); continue; }
      if (q.channel === 'tears') tearsAge = Math.max(tearsAge, age);
      if ((e.kind === 'slap' || e.kind === 'irritation') && q.channel === 'flush') { lesions.push({ kind: e.kind, theta: e.theta ?? 36, v: e.v ?? 0.6, amount: Math.min(1, v), ageDays: age / 86400, seed: i + 1 }); continue; }
      let m = zones.get(q.channel);
      if (!m) zones.set(q.channel, (m = new Map()));
      if (q.zones) for (const [z, w] of q.zones) add(m, z, v * w);
      else add(m, '*', v);
    }
  });
  return { zones, wrinkles, lesions, tearsAge };
}
