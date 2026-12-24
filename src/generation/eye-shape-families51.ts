import { mulberry32 } from '../core/prng';
import { inkParts, openingGeometry, type InkMix } from '../geometry/eye';
import { TRACED_FAMILIES, TRACED_SHAPES, type TracedFamily } from '../geometry/eye/opening-families';
import { TRACED_NEUTRAL } from '../geometry/eye/opening-styles';
import { eyeballRadius } from '../lighting/gaze3d';
import { EyeSpec } from '../schema';
import type { EyeInput } from './random-eye-helpers';

/**
 * FAMILLES DE FORMES D'YEUX (passe 51). Une famille = l'enveloppe RELEVÉE sur une référence (`shape.style`) : ouverture, encre des paupières / cils / pli
 * (`geometry/eye/envelope-ink.ts`), proportion de la boîte, taille, forme et position de l'iris. Ce module pose ces valeurs sur un œil ; aucune couleur n'est posée.
 */
export const SHAPE51_SALT = 0x51a9e0f5;
export const SHAPE51_SHARE = 0.45;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const r3 = (n: number): number => Math.round(n * 1000) / 1000;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const DEG = 180 / Math.PI;

/** Part des yeux tracés dont les composants sont RECOMBINÉS ; écart de proportion toléré entre l'ouverture et le relevé qui lui prête un composant. */
export const SHAPE51_MIX_SHARE = 0.6;
export const SHAPE51_MIX_ASPECT = 0.2;
/** Familles dont l'encre ne se prête pas : masse peinte indissociable de son ouverture (réf. 35). */
const NOT_A_DONOR: readonly TracedFamily[] = ['gothic-lens'];
export const donorsFor = (fam: TracedFamily): TracedFamily[] => TRACED_FAMILIES.filter((f) => !NOT_A_DONOR.includes(f) && Math.abs(TRACED_SHAPES[f].aspect - TRACED_SHAPES[fam].aspect) <= SHAPE51_MIX_ASPECT);
/** Recombinaison déterministe des composants d'encre ; `null` = l'enveloppe propre de la famille. Seuls les donneurs qui POSSÈDENT le composant sont tirés. */
function mixFor(fam: TracedFamily, rnd: () => number): InkMix | null {
  if (rnd() >= SHAPE51_MIX_SHARE || NOT_A_DONOR.includes(fam)) return null;
  const has = (part: 'upper' | 'lower' | 'crease'): TracedFamily[] => donorsFor(fam).filter((f) => inkParts(f).some((r) => r === part || (r === 'both' && part !== 'crease')));
  const pick = (list: TracedFamily[]): TracedFamily | 'none' => list[Math.floor(rnd() * list.length)] ?? 'none';
  const upper = pick(has('upper')); const lower = rnd() < 0.1 ? 'none' : pick(has('lower')); const drawn = rnd() < 0.25 ? 'none' : pick(has('crease'));
  const crease = upper !== 'none' && TRACED_SHAPES[upper].ref === '13' ? 'none' : drawn;   // réf. 13 : le pli est soudé à la paupière haute, jamais deux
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
    canthi: { ...canthi, inner: { ...obj(canthi.inner), roundness: N.innerRoundness }, outer: { ...obj(canthi.outer), roundness: N.outerRoundness } },
    iris: { ...obj(eye.iris), radius: r3(clamp((T.iris.rx * width) / (width * aspect), 0.15, 0.7)), aspect: r3(clamp(T.iris.ry / T.iris.rx, 0.7, 1.8)) },
  } as Obj;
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
  return { ...out, gaze: { ...obj(eye.gaze), yawDeg, pitchDeg: r3(pitch * DEG) } } as unknown as EyeInput;
}

/** Tirage de la famille de forme d'un visage (même famille et même variation pour les deux yeux) ; `null` = l'œil garde la forme de son identité. */
export function shapeFamilyForSeed(seed: number): TracedFamily | null {
  const rnd = mulberry32((seed ^ SHAPE51_SALT) >>> 0);
  if (rnd() >= SHAPE51_SHARE) return null;
  return TRACED_FAMILIES[Math.min(TRACED_FAMILIES.length - 1, Math.floor(rnd() * TRACED_FAMILIES.length))] as TracedFamily;
}
export const shapeFamilyRnd = (seed: number): (() => number) => mulberry32((seed ^ SHAPE51_SALT ^ 0x2545f491) >>> 0);
