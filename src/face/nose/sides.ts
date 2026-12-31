import { NoseSide, type NoseSides } from '../../schema/face-nose-sides';

/** Loi UNIQUE de l'asymétrie par côté : mêmes gains pour la face 2D, le volume et le dessin. Gains : choix de dessin, bornés pour rester anatomiques. */
export const SIDE_GAIN = {
  flare: 0.2, /** un rétrécissement pèse moins : sous la pyramide, le pli de l'aile disparaissait */ flareIn: 0.09, height: 0.36, /** fraction de la hauteur de tête */ lift: 0.018, nostrilSize: 0.3, nostrilShape: 0.35, /** degrés */ nostrilTilt: 20,
  wall: 0.45, groove: 0.45,
} as const;

/** Facteur d'évasement d'un côté : loi dissymétrique (écarter se voit, rétrécir doit garder l'aile dessinée). */
export const flareK = (flare: number): number => 1 + (flare > 0 ? SIDE_GAIN.flare : SIDE_GAIN.flareIn) * flare;
const NEUTRAL: NoseSide = NoseSide.parse({});
export const sideOf = (n: { sides?: NoseSides | undefined }, side: -1 | 1): NoseSide => n.sides?.[side === 1 ? 'right' : 'left'] ?? NEUTRAL;
/** Vrai dès qu'un côté s'écarte de l'autre ou du nez commun : la silhouette doit alors construire ses deux côtés. */
export const hasSides = (n: { sides?: NoseSides | undefined }): boolean => [-1, 1].some((s) => Object.values(sideOf(n, s as -1 | 1)).some((v) => v !== 0));
/** Plus fort rétrécissement d'aile (≤ 0) : le plafond de la pointe doit tenir sous l'aile la plus étroite. */
export const narrowestFlare = (n: { sides?: NoseSides | undefined }): number => Math.min(0, sideOf(n, -1).flare, sideOf(n, 1).flare);
