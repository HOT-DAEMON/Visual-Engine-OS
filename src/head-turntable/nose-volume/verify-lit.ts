import { lightModelOfSpec, patternById } from '../../relief';
import { PART } from '../mesh';
import { buildParts } from '../parts';
import { rasterize } from '../raster';
import { defaultFrame, renderHead } from '../render';
import { withRig } from '../roll';
import type { HeadTurnSpec } from '../types';
import { check, type Check } from '../verify-types';
import { noseVolume } from './mesh';
import { lightInHead, noseFaceShadow } from './light';

/**
 * COUCHE DE VÉRIFICATION DU RENDU ÉCLAIRÉ du nez volumétrique (`docs/NOSE-VOLUME-LIGHT-VERIFY.md`) : cohérence GÉOMÉTRIQUE de l'ombre portée, ANATOMIQUE de la lecture des formes, STYLE du dessin à aplats.
 * Les bornes sont des choix de style calibrés sur les rendus de ce moteur (familles et graines de `scripts/nose-volume/`), pas des mesures sur des sujets réels.
 */
export const LIT_PATTERN = 'three-quarter-right';
export const lightOf = (id: string): ReturnType<typeof lightModelOfSpec> => {
  const q = patternById(id);
  return lightModelOfSpec({}, { style: q.style, shadowHue: q.shadowHue, bias: q.bias, light: { azimuthDeg: q.azimuthDeg, elevationDeg: q.elevationDeg, shadowHardness: q.hardness, sourceSize: q.sourceSize } } as never);
};
const luma = (r: number, g: number, b: number): number => 0.299 * r + 0.587 * g + 0.114 * b;
const BIN = 6;

export interface CastFacts { readonly castSide: number; readonly castCrumbs: number; readonly castReach: number }
export interface ToneFacts { readonly underTones: number; readonly underShards: number; readonly nostrilDelta: number; readonly frontTones: number; readonly shine: number }
interface LitFacts extends CastFacts, ToneFacts {}

/** Mesures du rendu éclairé : champ de l'ombre portée (sans rendu), puis rendus de face et de dessous (rastérisation et peinture à 420 px). */
export function castFacts(s: HeadTurnSpec, pattern = LIT_PATTERN): CastFacts {
  const L = lightOf(pattern), F = noseVolume(s).field, box = F.box, view0 = withRig({ yaw: 0, pitch: 0, roll: 0 }, s), keep = s.nose.regions!.volume!.v.shadow;
  const shade = noseFaceShadow(s, view0, L, keep), l = lightInHead(view0, L.dir), step = 0.004;
  let sx = 0, sy = 0, n = 0, reach = 0;
  const cx = (box.x0 + box.x1) / 2, cy = F.anchors.tip.y, diag = Math.hypot((box.x1 - box.x0) / 2, box.y1 - cy) + 1.6 * (box.z1 - F.face(cx, cy)) * keep + 0.03;
  const x0 = box.x0 - 0.1, x1 = box.x1 + 0.1, y0 = box.y0 - 0.06, y1 = box.y1 + 0.1, W = Math.round((x1 - x0) / step), H = Math.round((y1 - y0) / step), on = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i * step, y = y0 + j * step;
    if (F.body(x, y, F.face(x, y) + 0.001) < 0) continue;   // sous le nez (dès 1 mm de saillie) : masqué par lui
    if (shade({ x, y, z: F.face(x, y) }) > 0.5) { on[j * W + i] = 1; sx += x; sy += y; n++; reach = Math.max(reach, Math.hypot(x - cx, y - cy));}
  }
  const crumbs = (() => { const seen = new Uint8Array(W * H); let small = 0; for (let k = 0; k < W * H; k++) { if (!on[k] || seen[k]) continue; const st = [k]; seen[k] = 1; let a = 0; while (st.length) { const q = st.pop()!; a++; for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const t = q + d; if (t >= 0 && t < W * H && on[t] && !seen[t]) { seen[t] = 1; st.push(t); } } } if (a < 6) small += a; } return n ? small / n : 0; })();
  const mx = cx, my = (box.y0 + box.y1) / 2, dx = n ? sx / n - mx : 0, dy = n ? sy / n - my : 0, g = Math.hypot(l.x, l.y) || 1, m = Math.hypot(dx, dy) || 1;
  const castSide = n ? (-l.x * dx - l.y * dy) / (g * m) : 1;
  return { castSide, castCrumbs: crumbs, castReach: reach / diag };
}
export function toneFactsOf(s: HeadTurnSpec, pattern = LIT_PATTERN): ToneFacts {
  const under = toneFacts(s, 40, pattern), front = toneFacts(s, 0, pattern);
  return { underTones: under.tones, underShards: under.shards, nostrilDelta: under.nostril, frontTones: front.tones, shine: front.shine };
}
/** Toutes les mesures (étalonnage, scripts). */
export const litFacts = (s: HeadTurnSpec, pattern = LIT_PATTERN): LitFacts => ({ ...castFacts(s, pattern), ...toneFactsOf(s, pattern) });

function toneFacts(s: HeadTurnSpec, pitch: number, pattern: string): { tones: number; shards: number; nostril: number; shine: number } {
  const view = withRig({ yaw: 0, pitch, roll: 0 }, s), fr = defaultFrame(840), g = rasterize(buildParts(s), view, fr), r = renderHead({ yaw: 0, pitch, roll: 0 }, s, { frame: fr, ss: 1, background: '#ffffff', light: lightOf(pattern) });
  const bin = new Int16Array(g.id.length).fill(-1), hist = new Map<number, number>(); let nose = 0, cav = 0, cavL = 0, rest = 0, restL = 0, top = 0;
  for (let k = 0; k < g.id.length; k++) {
    if (g.id[k] !== PART.nose) continue;
    const Y = luma(r.rgba[4 * k]!, r.rgba[4 * k + 1]!, r.rgba[4 * k + 2]!); nose++;
    if (g.uv[2 * k]! > 0.3) { cav++; cavL += Y; continue; }
    rest++; restL += Y; top = Math.max(top, Y); const b = Math.round(Y / BIN); bin[k] = b; hist.set(b, (hist.get(b) ?? 0) + 1);
  }
  const major = new Set([...hist].filter(([, v]) => v >= 0.02 * Math.max(1, nose)).map(([b]) => b)), tones = major.size;
  // éclats : plages 4-connexes d'un TON PRINCIPAL de moins de 0,4 % du nez (les pixels de passage entre deux tons ne comptent pas)
  const seen = new Uint8Array(g.id.length); let small = 0;
  for (let k = 0; k < g.id.length; k++) {
    if (bin[k]! < 0 || !major.has(bin[k]!) || seen[k]) continue; const st = [k]; seen[k] = 1; let a = 0;
    while (st.length) { const q = st.pop()!; a++; for (const d of [1, -1, g.w, -g.w]) { const t = q + d; if (bin[t] === bin[k] && !seen[t]) { seen[t] = 1; st.push(t); } } }
    if (a < 0.004 * nose) small += a;
  }
  const mean = restL / Math.max(1, rest), shine = rest ? [...hist].filter(([b]) => b * BIN > mean + 10 && b * BIN >= top - 2 * BIN).reduce((a, [, v]) => a + v, 0) / rest : 0;
  return { tones, shards: small / Math.max(1, nose), nostril: cav ? cavL / cav - mean : 0, shine };
}

/** GÉOMÉTRIE : cohérence de l'ombre portée avec la lumière (sans rendu, rapide). */
export function noseVolumeCast(s: HeadTurnSpec): Check[] {
  const f = castFacts(s);
  return [
    check('geometry', 'vol.nose.cast-side', 'Ombre portée du nez à l\'opposé de la lumière : cosinus (1 = opposée)', f.castSide, 0.5, 1),
    check('geometry', 'vol.nose.cast-whole', 'Ombre portée sans miettes : part de sa surface dans des morceaux de moins de 6 cases', f.castCrumbs, 0, 0.2),
    check('geometry', 'vol.nose.cast-reach', 'Ombre portée : portée maximale ÷ portée physique attendue', f.castReach, 0, 1),
  ];
}
/** ANATOMIE et STYLE : lecture des formes et propreté des aplats dans les rendus éclairés de dessous (40°) et de face. */
export function noseVolumeTones(s: HeadTurnSpec): Check[] {
  const f = toneFactsOf(s);
  return [
    check('anatomy', 'vol.nose.under-forms', 'Vu de dessous, la base se lit en formes : tons distincts (≥ 2 % du nez)', f.underTones, s.nose.regions!.volume!.v.material.shading === 'drawn' ? 3 : 4, 12),   // ombre dessinée : peau, aplat, narine
    check('anatomy', 'vol.nose.nostril-darkest', 'Vu de dessous, l\'ouverture narinaire est plus sombre que le reste du nez (valeur, 0-255)', f.nostrilDelta, -255, -20),
    check('style', 'vol.nose.shards', 'Éclats : part du nez (vu de dessous) dans des plages de ton de moins de 0,4 % du nez', f.underShards, 0, 0.12),
    check('style', 'vol.nose.tones-front', 'De face, tons distincts (aplats, pas de bruit)', f.frontTones, 2, 12),
    check('style', 'vol.nose.shine', 'De face, part de reflet dans le nez', f.shine, 0.005, 0.16),
  ];
}
