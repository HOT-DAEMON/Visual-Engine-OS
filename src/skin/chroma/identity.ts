import type { SkinComplexion, UndertoneAxes, SkinZoneId } from '../../schema';
import { gamutLinear, labOfLinear, type Lab } from '../../relief/oklab';
import { BASE_COMPOSITION, melaninForLightness, type SkinComposition } from './optics';

/**
 * IDENTITÉ CHROMATIQUE : (1) composition pigmentaire déduite de la couleur de base du personnage ; (2) sous-ton = déplacement dans le plan a/b d'OKLab,
 * donc indépendant de la luminosité ; (3) les noms du cahier des charges sont des points de cet espace, composables par poids.
 * Les amplitudes (ΔOKLab) sont des choix ARTISTIQUES calibrés sur planches, pas des mesures dermatologiques.
 */
export interface Tint { da: number; db: number; kC: number }
export const NO_TINT: Tint = { da: 0, db: 0, kC: 1 };

export function tintOfAxes(u: UndertoneAxes): Tint {
  return {
    da: 0.012 * u.warmth - 0.026 * u.olive + 0.03 * u.rosy - 0.002 * u.golden + 0.014 * u.violet,
    db: 0.022 * u.warmth + 0.012 * u.olive - 0.004 * u.rosy + 0.038 * u.golden - 0.03 * u.violet,
    kC: (1 - 0.45 * u.ashy) * (1 - 0.08 * Math.max(0, u.olive)),
  };
}

/** [chaleur, olive, rosé, doré, cendré, violet] par nom. */
const D: Record<string, readonly [number, number, number, number, number, number]> = {
  yellow: [0.1, 0, -0.2, 0.9, 0, 0], red: [0.3, -0.2, 0.9, 0, -0.2, 0], rosy: [-0.2, 0, 0.8, -0.2, 0, 0.15], golden: [0.6, 0, 0, 0.7, -0.15, 0], coppery: [0.9, -0.1, 0.55, 0.3, -0.2, 0], brown: [0.45, 0.1, 0.15, 0.15, 0.1, 0],
  greyViolet: [-0.5, 0, 0, -0.2, 0.55, 0.7], peach: [0.55, 0, 0.45, 0.35, -0.1, 0], apricot: [0.75, 0, 0.35, 0.55, -0.2, 0], rosyBeige: [0, 0.1, 0.5, 0, 0.25, 0], caramel: [0.7, 0.05, 0.1, 0.5, -0.05, 0], mahogany: [0.5, -0.15, 0.75, -0.1, -0.1, 0.1],
  bronze: [0.65, 0.3, 0.2, 0.4, 0.05, 0], amber: [0.8, 0, 0.1, 0.75, -0.25, 0], ashen: [-0.35, 0, -0.1, -0.2, 0.85, 0], earthy: [0.2, 0.5, 0, 0.15, 0.4, 0], sallow: [-0.1, 0.35, -0.3, 0.6, 0.45, 0], redBrown: [0.45, -0.15, 0.6, 0, 0.05, 0],
  violet: [-0.45, 0, 0.3, -0.3, 0.15, 0.9], greyOlive: [-0.25, 0.9, -0.2, 0, 0.55, 0],
};
export const dominantAxes = (name: string): UndertoneAxes => {
  const [warmth, olive, rosy, golden, ashy, violet] = D[name]!;
  return { warmth, olive, rosy, golden, ashy, violet };
};
export const addTint = (a: Tint, b: Tint, w = 1): Tint => ({ da: a.da + b.da * w, db: a.db + b.db * w, kC: a.kC * (1 + (b.kC - 1) * w) });

/** Sous-ton global : axes + dominantes pondérées + réglages d'identité. */
export function globalTint(id: SkinComplexion['identity']): Tint {
  let t = tintOfAxes(id.undertone);
  for (const d of id.dominants) t = addTint(t, tintOfAxes(dominantAxes(d.name)), d.weight);
  return { ...t, kC: t.kC * id.chroma };
}
export interface RegionalTint { readonly zone: SkinZoneId; readonly side: 'both' | 'left' | 'right'; readonly tint: Tint }
export const regionalTints = (id: SkinComplexion['identity']): RegionalTint[] => id.regional.map((r) => ({ zone: r.zone, side: r.side, tint: tintOfAxes(r.undertone) }));

/** Applique un sous-ton (et un décalage de luminosité) à un RGB linéaire, avec gestion du gamut à teinte constante. */
export function applyTint(rgb: readonly [number, number, number], t: Tint, dL = 0): [number, number, number] {
  if (t.da === 0 && t.db === 0 && t.kC === 1 && dL === 0) return [rgb[0], rgb[1], rgb[2]];
  const c: Lab = labOfLinear(rgb[0], rgb[1], rgb[2]);
  return gamutLinear({ L: c.L + dL, a: c.a * t.kC + t.da, b: c.b * t.kC + t.db });
}

/**
 * Composition intrinsèque d'une couleur de base. La luminosité artistique (0,3 … 0,95) est CALIBRÉE sur la plage physiologique du modèle (0,36 … 0,74) :
 * sans cela une peau claire dessinée serait modélisée comme dépigmentée (les éphélides et le vitiligo n'y auraient aucun sens).
 */
export function compositionOf(rgb: readonly [number, number, number], eu: number): SkinComposition {
  const L = labOfLinear(rgb[0], rgb[1], rgb[2]).L;
  const target = 0.36 + (Math.min(0.95, Math.max(0.28, L)) - 0.28) * (0.38 / 0.67);
  return { ...BASE_COMPOSITION, eu, mel: melaninForLightness(target, eu) };
}

/**
 * Couleur d'une composition LOCALE rapportée à l'identité : identité (OKLab) + (modèle(locale) − modèle(intrinsèque)).
 * La différence est ajoutée dans l'espace perceptuel : un rapport par canal sur-amplifiait le bleu (dépigmentation violette).
 */
export function shiftedRgb(identity: Lab, ref: Lab, local: Lab, arterial = 0): [number, number, number] {
  let db = local.b - ref.b;
  // Étalonnage ARTISTIQUE : un afflux artériel (rougeur) ne doit pas virer au mauve sur un teint chaud ; la perte de jaune est limitée.
  if (db < 0 && local.a > ref.a) db *= 1 - 0.7 * arterial;
  return gamutLinear({ L: identity.L + local.L - ref.L, a: identity.a + local.a - ref.a, b: identity.b + db });
}
