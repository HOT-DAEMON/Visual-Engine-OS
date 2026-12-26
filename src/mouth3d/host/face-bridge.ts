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

/**
 * Pont `FaceParams.mouth` (moteur 2D, inchangé) → moteur volumétrique : formes, denture, langue, couleur, fente, affaissement, finitions, palettes, modes graphiques, visibilités.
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
    muscles: { smile: clamp(m.curve * 0.8, 0, 1), frown: clamp(-m.curve * 0.8, 0, 1), pucker: m.shape.pucker, lowerTuck: D.tuck, part: clamp(m.curve * m.open * 2, 0, 1), sneerL: clamp(p.deform.expression.grimace * 0.6, 0, 1) },
    teeth: { family: D.family, seed: D.seed, diastema: D.medianGap * 3, wisdom: D.count >= 16, each: Object.fromEntries(D.missing.flatMap((s) => (Math.abs(s) <= 7 ? [[`${s < 0 ? 1 : 2}${Math.abs(s)}`, { missing: true }]] : []))) },
    tongue: { out: T.out, lift: T.lift, curl: T.curl, width: T.bodyWidth, thickness: T.thickness, groove: T.groove, twist: T.twist },
    ...(skin ? { look: { skin } } : {}),
  };
}
