import { ARCH_FORMS, CHIP_KINDS, type ChipKind, type ToothForm } from './anatomy';

/**
 * TRAITS CORRÉLÉS à la morphologie, tirés de la même façon pour les deux moteurs. L'ORDRE des tirages est un contrat : le déplacer
 * changerait les bouches des graines existantes. `L` : traits latents (largeur du visage, âge, santé, côté dominant) ; `dark` : carnation.
 */
export interface Latents { readonly breadth: number; readonly age: number; readonly health: number; readonly side: number }
export interface ToothTrait { form?: ToothForm; crack?: number; chipSide?: -1 | 1; chipKind?: ChipKind }
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

export function oralTraits(r: () => number, L: Latents, dark: number, chipped: readonly string[]) {
  const g = (): number => r() - 0.5;
  const arch = { form: ARCH_FORMS[[0, 1, 1, 2][clamp(Math.floor(1.6 + 2.2 * L.breadth + 2 * g()), 0, 3)]!]!, width: clamp(0.8 * L.breadth + g(), -1, 1) };
  const stain = clamp((1 - L.health) * 0.7 - 0.25 + 0.3 * g(), 0, 1);
  // Anomalies RARES et plausibles : conoïdes par paire sur les latérales, fêlure avec l'âge, hypoplasie en cas de santé fragile.
  const teeth: Record<string, ToothTrait> = {};
  const add = (fdi: string, o: ToothTrait): void => { teeth[fdi] = { ...teeth[fdi], ...o }; };
  if (r() < 0.03) { add('12', { form: 'peg' }); add('22', { form: 'peg' }); }
  if (r() < 0.25 * L.age) add(r() < 0.5 ? '11' : '21', { crack: 0.35 + 0.5 * r(), chipSide: (r() < 0.5 ? -1 : 1) as -1 | 1 });
  if (L.health < 0.2 && r() < 0.5) for (const f of ['11', '21']) add(f, { form: 'hypoplastic' });
  for (const t of chipped) add(t, { chipKind: CHIP_KINDS[[0, 0, 1, 2][Math.floor(r() * 4)]!]! });
  // Biotype large sur un visage large ; mélanine physiologique d'autant plus fréquente que la carnation est foncée.
  const gums = { thickness: clamp(0.5 + 0.35 * L.breadth + 0.6 * g(), 0, 1), melanin: r() < 0.1 + 0.8 * dark ? clamp(dark * (0.5 + r()), 0, 1) : 0 };
  const masseter = clamp(0.35 + 0.4 * L.breadth + 0.5 * g(), 0, 1);
  const palate = { uvula: clamp(0.5 + 0.8 * g(), 0, 1), tonsils: clamp(0.5 - 0.45 * L.age + 0.8 * g(), 0, 1), rugae: clamp(0.6 - 0.3 * L.age + 0.5 * g(), 0, 1) };
  const saliva = { thickness: clamp(0.5 + 0.6 * g(), 0, 1), continuity: clamp(0.95 - 0.5 * L.age ** 2 + 0.2 * g(), 0, 1) };
  return { arch, stain, teeth, gums, masseter, palate, saliva };
}
