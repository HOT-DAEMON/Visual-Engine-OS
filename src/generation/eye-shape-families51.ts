import { mulberry32 } from '../core/prng';
import { inkMixOf, inkParts, openingGeometry, type InkMix } from '../geometry/eye';
import { TRACED_FAMILIES, TRACED_PAINT, TRACED_SHAPES, type TracedFamily } from '../geometry/eye/opening-families';
import { TRACED_NEUTRAL } from '../geometry/eye/opening-styles';
import { eyeballRadius } from '../lighting/gaze3d';
import { NEUTRAL_LID_THICKNESS } from '../geometry/eye/ink-deform';
import { hasWeldedFold } from '../geometry/eye/envelope-ink';
import { Lashes } from '../schema/eye-lashes';
import { EyeSpec } from '../schema';
import { verifyEye } from '../verify/eye';
import type { EyeInput } from './random-eye-helpers';

/**
 * FAMILLES DE FORMES D'YEUX (passe 51). Une famille = l'enveloppe RELEVÉE sur une référence (`shape.style`) : ouverture, encre des paupières / cils / pli
 * (`geometry/eye/envelope-ink.ts`), proportion de la boîte, taille, forme et position de l'iris. Ce module pose ces valeurs sur un œil ; les seules couleurs posées sont
 * l'HABILLAGE mesuré sur la référence (`TRACED_PAINT`, passe 52 : fard, liner du bas, ombre portée teintée), qui suit le composant d'encre qui le porte.
 */
export const SHAPE51_SALT = 0x51a9e0f5;
export const SHAPE51_SHARE = 0.45;
const NEUTRAL_LASHES = Lashes.parse({});

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const r3 = (n: number): number => Math.round(n * 1000) / 1000;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const DEG = 180 / Math.PI;

/** Part des yeux tracés dont les composants sont RECOMBINÉS ; écart de proportion toléré entre l'ouverture et le relevé qui lui prête un composant. */
export const SHAPE51_MIX_SHARE = 0.6;
export const SHAPE51_MIX_ASPECT = 0.2;
export const donorsFor = (fam: TracedFamily): TracedFamily[] => TRACED_FAMILIES.filter((f) => Math.abs(TRACED_SHAPES[f].aspect - TRACED_SHAPES[fam].aspect) <= SHAPE51_MIX_ASPECT);
/** Recombinaison déterministe des composants d'encre ; `null` = l'enveloppe propre de la famille. Seuls les donneurs qui POSSÈDENT le composant sont tirés. */
function mixFor(fam: TracedFamily, rnd: () => number): InkMix | null {
  if (rnd() >= SHAPE51_MIX_SHARE) return null;
  const has = (part: 'upper' | 'lower' | 'crease'): TracedFamily[] => donorsFor(fam).filter((f) => inkParts(f).some((r) => r === part || (r === 'both' && part === 'upper')));
  const pick = (list: TracedFamily[]): TracedFamily | 'none' => list[Math.floor(rnd() * list.length)] ?? 'none';
  const upper = pick(has('upper')); const lower = rnd() < 0.1 ? 'none' : pick(has('lower')); const drawn = rnd() < 0.25 ? 'none' : pick(has('crease'));
  const crease = upper !== 'none' && hasWeldedFold(upper) ? 'none' : drawn;   // réf. 13 : le pli est soudé à la paupière haute, jamais deux
  return { upper: upper === 'none' ? fam : upper, lower, crease };
}

/** Pose la famille `fam`. `rnd` = variation DANS la famille (proportion et inclinaison, faibles) ; sans `rnd`, le relevé exact. */
export function applyShapeFamily(eye: EyeInput, fam: TracedFamily, rnd: (() => number) | null = null): EyeInput {
  if (eye.kind !== 'eye') return eye;
  const T = TRACED_SHAPES[fam]; const N = TRACED_NEUTRAL; const j = (a: number): number => (rnd ? (rnd() - 0.5) * 2 * a : 0);
  const shape = obj(eye.shape); const canthi = obj(eye.canthi);
  const aspect = T.aspect * (1 + j(0.03));
  // Une silhouette haute garde une aire comparable : la largeur se réduit (jamais sous 80 %), elle ne grossit pas.
  const width = Number(shape.width ?? 200) * clamp(Math.sqrt(0.55 / aspect), 0.8, 1);
  const out = {
    ...eye,
    shape: { ...shape, style: fam, ink: rnd ? mixFor(fam, rnd) : null, width: r3(width), height: r3(width * aspect), tiltDeg: r3(N.tiltDeg + j(2)), upperFraction: N.upperFraction, openness: Number(shape.openness ?? 1) },
    canthi: { ...canthi, inner: { ...obj(canthi.inner), roundness: N.innerRoundness, caruncle: 0 }, outer: { ...obj(canthi.outer), roundness: N.outerRoundness } },
    iris: { ...obj(eye.iris), radius: r3(clamp((T.iris.rx * width) / (width * aspect), 0.15, 0.7)), aspect: r3(clamp(T.iris.ry / T.iris.rx, 0.7, 1.8)) },
  } as Obj;
  // Cils et épaisseur : l'encre relevée EST le dessin neutre ; les valeurs d'une identité procédurale le déformeraient. Sur un visage, faible variation autour du neutre.
  const lashes = obj(eye.lashes); const jit = (part: 'upper' | 'lower'): Obj => {
    const N0 = NEUTRAL_LASHES[part]; return { ...obj(lashes[part]), count: N0.count, length: r3(N0.length * (1 + j(0.3))), curl: r3(clamp(N0.curl + j(0.2), 0, 1)), sweep: r3(clamp(N0.sweep + j(8), 0, 60)), angleDeg: 0 };
  };
  out.lashes = { ...lashes, upper: jit('upper'), lower: jit('lower') };
  // Habillage : l'identité porte celui de sa référence ; sur un visage l'ombre teintée et le liner sont toujours là, le fard une fois sur deux.
  const ink = obj(out.shape).ink as InkMix | null; const own = TRACED_PAINT[ink?.upper ?? fam] ?? {}; const cast = TRACED_PAINT[fam]?.cast;
  const halo = own.halo && (!rnd || rnd() < 0.5) ? own.halo : null;
  const paint = halo || own.line || cast ? { halo, line: own.line ?? null, cast: cast ?? null } : null;
  out.lids = { ...obj(eye.lids), thickness: NEUTRAL_LID_THICKNESS, ...(paint ? { paint } : {}) };
  delete (out.shape as Obj).lowerPeak;   // le creux de la paupière basse est celui du tracé
  // Sclère : les références ont un blanc franc (sans lui le blanc ombré dessine un faux contour sous l'œil) ; une identité qui a SA sclère la garde.
  if (!eye.sclera) out.sclera = { base: { type: 'solid', color: '#fbfafc' } };
  // Regard : l'iris se place là où la référence le montre (inversion de la projection 3D de `lighting/gaze3d.ts`).
  const spec = EyeSpec.parse(out); const g = openingGeometry(spec.shape, spec.canthi);
  const dx = (-g.s * g.w) / 2 + g.s * T.iris.cx * g.w - (g.bbox.x + g.bbox.w / 2); const dy = (T.iris.cy - 0.5) * g.hEff - (g.bbox.y + g.bbox.h / 2);
  const R = eyeballRadius(spec) * spec.gaze.travel;
  const pitch = Math.asin(clamp(dy / R, -0.56, 0.56)); const yaw = Math.asin(clamp(dx / (R * Math.cos(pitch)), -0.7, 0.7));
    // Sur un VISAGE (`rnd`) le regard latéral de la référence serait posé en miroir sur la paire (strabisme) : seul l'identité garde son lacet ; la hauteur du regard reste celle du relevé.
  const yawDeg = rnd ? Number(obj(eye.gaze).yawDeg ?? 0) : r3(yaw * DEG);
  const pitchDeg = r3(pitch * DEG);
  return { ...out, gaze: { ...obj(eye.gaze), yawDeg, pitchDeg } } as unknown as EyeInput;
}

/** Les deux règles de lisibilité, telles que `verifyEye` les juge sur l'œil DESSINÉ (expression résolue) : aucune formule recopiée ici. */
function readability(eye: Obj): { ok: boolean; score: number } {
  const c = verifyEye(EyeSpec.parse({ ...eye, id: 'probe', place: undefined })).checks.filter((x) => x.id === 'iris-visible-fraction' || x.id === 'highlights-clipped-share');
  return { ok: c.every((x) => x.ok), score: c.reduce((n, x) => n + (x.id === 'iris-visible-fraction' ? Number(x.value) : -0.3 * Number(x.value)), 0) };
}

/**
 * LISIBILITÉ sur un visage : certaines références couvrent l'iris aux deux tiers, et une expression (paupières basses, regard déplacé) s'y ajoute. Sur les yeux à
 * enveloppe encrée, on corrige le regard (puis le rayon de l'iris ; jamais l'ouverture, que l'expression et ses plis de compression possèdent) du plus petit écart qui
 * suffit, IDENTIQUE pour les deux yeux (sinon strabisme). Le dessin des paupières ne change pas.
 */
export function keepIrisReadable(pair: readonly EyeInput[]): EyeInput[] {
  const inked = (e: EyeInput): boolean => e.kind === 'eye' && !!inkMixOf(obj(e.shape) as { style: string; ink?: InkMix | null });
  if (!pair.every(inked)) return [...pair];
  const moved = (e: EyeInput, d: number, m: number): EyeInput => {
    const o = e as unknown as Obj; const gaze = obj(o.gaze); const iris = obj(o.iris);
    return { ...o, gaze: { ...gaze, pitchDeg: r3(clamp(Number(gaze.pitchDeg ?? 0) + d, -35, 35)) }, iris: { ...iris, radius: r3(clamp(Number(iris.radius ?? 0.46) * m, 0.15, 0.7)) } } as unknown as EyeInput;
  };
  const judge = (d: number, m: number): { ok: boolean; score: number } => {
    const r = pair.map((e) => readability(moved(e, d, m) as unknown as Obj)); return { ok: r.every((x) => x.ok), score: Math.min(...r.map((x) => x.score)) };
  };
  let best = { d: 0, m: 1, ...judge(0, 1) };
  search: for (const m of [1, 0.85, 0.72]) for (let k = 0; k <= 8; k++) for (const d of k ? [-3 * k, 3 * k] : [0]) {
    if (best.ok) break search;
    if (d === 0 && m === 1) continue;
    const r = judge(d, m); if (r.ok || r.score > best.score) best = { d, m, ...r };
  }
  return pair.map((e) => moved(e, best.d, best.m));
}

/** Tirage de la famille de forme d'un visage (même famille et même variation pour les deux yeux) ; `null` = l'œil garde la forme de son identité. */
export function shapeFamilyForSeed(seed: number): TracedFamily | null {
  const rnd = mulberry32((seed ^ SHAPE51_SALT) >>> 0);
  if (rnd() >= SHAPE51_SHARE) return null;
  return TRACED_FAMILIES[Math.min(TRACED_FAMILIES.length - 1, Math.floor(rnd() * TRACED_FAMILIES.length))] as TracedFamily;
}
export const shapeFamilyRnd = (seed: number): (() => number) => mulberry32((seed ^ SHAPE51_SALT ^ 0x2545f491) >>> 0);
