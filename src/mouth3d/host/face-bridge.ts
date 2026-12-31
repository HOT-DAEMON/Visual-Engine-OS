import type { FaceParams } from '../../schema';
import { hex, mix, type RGB } from '../render/color';
import { MouthDentition, MouthFinish, MouthLips, MouthOral } from '../../schema/face-mouth-ext';
import { clamp } from '../math';
import type { Mouth3DInput } from '../schema';


const hexOf = (c: RGB): string => `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
type Vis2D = { geo: number; ink: number; light: number; intensity: number };
/** Visibilité 2D → 3D : transmise seulement si elle diffère du défaut 2D ; l'encre est rapportée à son défaut (0,5 en 2D = plein ici). */
const carry = (o: Vis2D, d: Vis2D): Vis2D | null => (o.geo === d.geo && o.ink === d.ink && o.light === d.light && o.intensity === d.intensity ? null : { ...o, ink: clamp(o.ink / Math.max(0.01, d.ink), 0, 1) });
function visOf(p: FaceParams): Mouth3DInput['vis'] {
  const m = p.mouth, L = MouthLips.parse({}).vis, F = MouthFinish.parse({}).vis, O = MouthOral.parse({}).vis, D = MouthDentition.parse({}).vis;
  const all = {
    furrows: carry(m.lips.vis.furrows, L.furrows), border: carry(m.lips.vis.vermilionBorder, L.vermilionBorder), commissure: carry(m.lips.vis.commissure, L.commissure), cleft: carry(m.lips.vis.cleft, L.cleft),
    philtrum: carry(m.lips.vis.philtral, L.philtral), mentolabial: carry(m.lips.vis.sublabial, L.sublabial), gloss: carry(m.finish.vis.gloss, F.gloss), pigment: carry(m.finish.vis.pigment, F.pigment),
    tongue: carry(m.oral.vis.tongue, O.tongue), gums: carry(m.oral.vis.gums, O.gums), teeth: carry(m.dentition.vis, D),
  };
  return Object.fromEntries(Object.entries(all).filter(([, o]) => o !== null)) as Mouth3DInput['vis'];
}

/** Emplacement 2D (signé, − = gauche de l'image) → numéro FDI (la gauche de l'image est la DROITE du sujet). */
const fdi = (slot: number, lower: boolean): string => `${lower ? (slot < 0 ? 4 : 3) : slot < 0 ? 1 : 2}${Math.abs(slot)}`;
/** Réglages PAR DENT du 2D : absences, surcharges (largeur, hauteur, décalage, anomalies) et cassures. */
function teethOf(D: FaceParams['mouth']['dentition']): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {};
  const add = (key: string, o: Record<string, unknown>): void => { out[key] = { ...out[key], ...o }; };
  for (const s of D.missing) if (Math.abs(s) <= 7) add(fdi(s, false), { missing: true });
  for (const t of D.teeth) if (Math.abs(t.slot) <= 7) for (const lower of t.arch === 'both' ? [false, true] : [t.arch === 'lower']) add(fdi(t.slot, lower), { width: t.width, height: t.height, shift: t.shift, form: t.form, chipKind: t.chipKind, crack: t.crack, wear: t.wear, ...(t.stain > 0 ? { stain: t.stain } : {}), ...(t.relief > 0 ? { relief: t.relief } : {}), ...(t.translucency === null ? {} : { translucency: t.translucency }), ...(t.color ? { color: t.color } : {}), ...(t.recession > 0 ? { recession: t.recession } : {}) });
  for (const k of D.broken) if (Math.abs(k.slot) <= 7) add(fdi(k.slot, false), { chip: k.amount, chipKind: k.kind, chipSide: k.slot > 0 ? 1 : -1 });
  return out;
}

/**
 * Pont `FaceParams.mouth` (moteur 2D) → moteur volumétrique : formes, denture, langue, couleur, fente, affaissement, finitions, palettes, modes graphiques, visibilités.
 * Testé sur des visages du générateur, pas sur les variantes de la grammaire expressive. Correspondance assumée : largeur 0,30 W ↔ 50 mm ; épaisseurs 0–1 ↔ 4–14 mm (sup.) et 5–16 mm (inf.).
 */
export function fromFaceMouth(p: FaceParams, skin?: string): Mouth3DInput {
  const m = p.mouth, D = m.dentition, T = m.oral.tongue, F = m.finish, R = m.repr, L = m.lips;
  return {
    lips: {
      width: clamp((50 * m.width) / 0.3, 36, 72), upper: clamp(4 + 10 * m.upperLip, 3, 14), lower: clamp(5 + 10.5 * m.lowerLip, 4, 16),
      cupid: m.cupid.depth, cupidWidth: m.cupid.width, tubercle: m.cupid.tubercle, curve: clamp(m.curve, -1, 1), asymmetry: m.cornerAsym,
      // Sans rouge choisi, la lèvre nue dérive de la carnation (même règle que le moteur 2D) : moitié peau, moitié rouge.
      ...(m.color ? { color: m.color } : skin ? { color: hexOf(mix(hex(skin), hex('#b8323f'), 0.5)) } : {}), eversion: clamp(-m.lips.roll, -1, 1), projection: m.lips.projection, furrows: m.lips.furrows.density,
      sag: L.sag, vermilion: { height: L.vermilion.height, border: L.vermilion.border }, cleft: { ...L.cleft }, cornerDepth: clamp(0.5 + m.commissure.depth / 2, 0, 1),
    },
    finish: {
      preset: F.preset === 'off' ? 'natural' : F.preset, palette: F.palette, upperColor: F.upperColor, lowerColor: F.lowerColor, gradient: { ...F.gradient }, liner: { ...F.liner },
      luminosity: F.luminosity, saturation: F.saturation, surface: { ...F.surface },
    },
    repr: { mode: R.mode, lineWeight: R.lineWeight, lineColor: R.lineColor, coverage: R.coverage, accent: R.accent, seed: R.seed },
    vis: visOf(p),
    jaw: { open: clamp(m.open * 0.85, 0, 1) },
    muscles: {
      smile: clamp(m.curve * 0.8, 0, 1), frown: clamp(-m.curve * 0.8, 0, 1), pucker: m.shape.pucker, lowerTuck: D.tuck, part: clamp(m.curve * m.open * 2, 0, 1), sneerL: clamp(p.deform.expression.grimace * 0.6, 0, 1),
      upperRaiseL: m.muscles.raiseL, upperRaiseR: m.muscles.raiseR, lowerDepressL: m.muscles.depressL, lowerDepressR: m.muscles.depressR, buccinator: m.muscles.buccinator,
    },
    teeth: { family: D.family, seed: D.seed, diastema: D.medianGap * 3, wisdom: D.count >= 16, arch: { ...D.arch }, stain: D.stain, each: teethOf(D) },
    // Un réglage 2D au neutre (0) laisse la valeur anatomique 3D par défaut.
    gums: { melanin: D.gumline.melanin, thickness: D.gumline.thickness, ...Object.fromEntries((['recession', 'inflammation', 'stipple', 'sulcus', 'margin', 'irregularity', 'papillaAsym'] as const).filter((k) => D.gumline[k] !== 0).map((k) => [k, D.gumline[k]])), ...(D.gumline.color ? { color: D.gumline.color } : {}) },
    // La pointe 2D `tip` est une FORME ; l'élévation vient de la position de repos (« teeth » / « palate »).
    tongue: { out: T.out, lift: T.position === 'palate' ? 0.75 : T.lift, curl: T.curl, width: T.bodyWidth, thickness: T.thickness, groove: T.groove, twist: T.twist, back: T.back, ...(T.position === 'palate' ? { tip: 1 } : {}), ...(T.position === 'teeth' ? { advance: 0.9 } : {}) },
    palate: { velum: m.oral.isthmus.velum, uvula: m.oral.isthmus.uvula, ...(m.oral.isthmus.fauces > 0 ? { tonsils: m.oral.isthmus.tonsils } : {}), rugae: m.oral.palate.rugae },
    cheeks: { ...(m.muscles.masseter > 0 ? { masseter: 0.3 + 0.7 * m.muscles.masseter } : {}), ...(m.muscles.puff > 0 ? { puff: m.muscles.puff } : {}), ...(m.muscles.hollow > 0 ? { hollow: m.muscles.hollow } : {}) },
    ...(m.saliva.state === 'none' ? {} : { saliva: { ...m.saliva, state: m.saliva.state, local: { ...m.saliva.local }, glint: { ...m.saliva.glint }, dropletsAt: m.saliva.dropletsAt.map((d) => ({ ...d })) } }),
    ...(skin ? { look: { skin } } : {}),
  };
}
