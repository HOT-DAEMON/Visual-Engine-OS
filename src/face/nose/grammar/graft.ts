import type { NoseAxis } from './axes';
import { NOSE_FAMILIES, type NoseFamily } from './families';

/**
 * GREFFE DE RÉGIONS (`docs/NOSE-P3-SIDES.md`) : le dos, la pointe et la base peuvent venir de familles différentes. La grammaire tire une famille entière puis
 * des facteurs COMMUNS : un dos busqué sur une pointe en bouton et une base épatée n'en sortait presque jamais. Ce n'est pas un second générateur : seule la
 * valeur centrale de chaque axe change de famille ; facteurs, écarts individuels, asymétries et relations de cohérence restent ceux de `composeNose`.
 */
export const NOSE_REGION_NAMES = ['dorsum', 'tip', 'base'] as const;
export type NoseRegionName = (typeof NOSE_REGION_NAMES)[number];
export type NoseGraft = Partial<Readonly<Record<NoseRegionName, NoseFamily>>>;

const DORSUM = /^(length$|bridge$|root\.|dorsum\.|sidewall\.|morph\.bridge\.)/, TIP = /^(tip\.|domes\.|columella\.|morph\.tip\.|morph\.columella\.)/;
export const regionOfAxis = (axis: NoseAxis): NoseRegionName => (DORSUM.test(axis) ? 'dorsum' : TIP.test(axis) ? 'tip' : 'base');
/** Famille qui fixe la valeur centrale de cet axe : la greffe de sa région, sinon la famille du nez. */
export const familyOfAxis = (axis: NoseAxis, family: NoseFamily, graft: NoseGraft | undefined): NoseFamily => graft?.[regionOfAxis(axis)] ?? family;

export function checkGraft(graft: NoseGraft): void {
  for (const [region, f] of Object.entries(graft)) {
    if (!NOSE_REGION_NAMES.includes(region as NoseRegionName)) throw new Error(`région de greffe inconnue : ${region}`);
    if (!(f in NOSE_FAMILIES)) throw new Error(`noseFamily inconnue : ${f}`);
  }
}
