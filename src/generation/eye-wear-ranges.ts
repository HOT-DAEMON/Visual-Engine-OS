/** Plages des quatre feuilles d'usure partagées entre le générateur (`eye-feature-variation*.ts`) et la vérification (`verify/eye-variation45.ts`) : une seule source, pas de copie. */
export const WEAR_RANGES = { vesselDensity: [0.1, 0.55], canthusOuter: [0.15, 0.7], skinLines: [0.15, 0.7], mottling: [0.15, 0.6] } as const;
/** Plages élargies du mode `'rich'` (passe 46) ; surensemble de `WEAR_RANGES` (même borne basse ou plus basse), voir `eye-feature-variation-rich.ts`. */
export const WEAR_RANGES_RICH = { vesselDensity: [0.08, 0.85], canthusOuter: [0.1, 0.95], skinLines: [0.1, 1], mottling: [0.1, 0.95] } as const;
/** Amplitude du jitter des feuilles pilotées par un même latent, en part de leur plage (`lerpR` de `eye-feature-variation.ts`) : source de `WEAR_SPREAD_MAX` (vérification). */
export const WEAR_JITTER = 0.1;
