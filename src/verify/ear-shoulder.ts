/**
 * Itération 17 : couche de vérification d'ANATOMIE de l'alignement oreille / épaule de profil. Référence : ligne de plomb de la posture neutre (lobe de l'oreille, acromion sur la même verticale) ; c'est une
 * convention anatomique de manuel, PAS une mesure faite sur une image du dépôt. Mesure : écart horizontal, en hauteurs de tête, du conduit auditif (porion) de la tête 3D à l'acromion du corps, de profil.
 * [Itération 18 : SIGNE ET VALEURS FAUX, voir la fin du fichier] Ancien texte : négatif = l'épaule est devant l'oreille ; de −0,007 h (baby) à −0,134 h (elderMale).
 * Le seuil de 0,02 h (≈ 7 px à 350 px de tête) est un choix de tolérance, pas une valeur d'anatomie.
 */
export const EAR_SHOULDER_MAX_H = 0.02;
/** `acromionZ` : z de l'acromion (px d'hôte, z < 0 vers le visage à lacet 90°) ; `porionU` : z du porion en unités de tête (+ avant) ; `h` : hauteur de tête (px) ; `forward` : avance de la tête (h). */
export function earShoulderOffset(acromionZ: number, porionU: number, h: number, forward = 0): number { return (acromionZ + porionU * h + forward * h) / h; }
export interface EarShoulderCheck { readonly id: string; readonly layer: 'geometry' | 'anatomy' | 'style'; readonly ok: boolean; readonly detail: string }
export function verifyEarShoulder(offsetH: number): EarShoulderCheck {
  return { id: 'ear-shoulder.ana.plumb', layer: 'anatomy', ok: Math.abs(offsetH) <= EAR_SHOULDER_MAX_H, detail: `écart oreille – acromion de profil = ${offsetH.toFixed(3)} h (|écart| ≤ ${EAR_SHOULDER_MAX_H} : lobe de l'oreille à l'aplomb de l'acromion)` };
}

/**
 * Itération 18 — CORRECTION DU SIGNE. `earShoulderOffset` ci-dessus place le porion à −porionU·h (voir `earShoulderForward`, `@deprecated`) ; elle reste le témoin de l'ancienne valeur. Écart juste : `earAcromionGapH` (`head-back.ts`), > 0 = l'oreille est DEVANT l'acromion.
 * Référence mesurée (Korean Soc Phys Med, vol. 10 n° 3, mesure photographique sur le plan sagittal) : la distance entre la verticale de l'acromion et celle du conduit auditif externe n'est qualifiée d'avance de tête qu'au-delà de 2,5 cm (légère de 2,5 à 5 cm, modérée à sévère au-delà de 5 cm).
 * Conversion en h : 2,5 cm ÷ `ASSUMED_HEAD_HEIGHT_CM`. Cette hauteur de tête (menton–vertex) est une HYPOTHÈSE d'anthropométrie générale, non trouvée dans une source lue pendant l'itération ; le seuil en h en dépend linéairement.
 * Borne basse (oreille derrière l'acromion) : aucune référence lue ; `EAR_SHOULDER_BEHIND_MAX_H` = ancienne tolérance de 0,02 h, un choix.
 */
export const EAR_SHOULDER_NORMAL_CM = 2.5;
export const ASSUMED_HEAD_HEIGHT_CM = 22;
export const EAR_SHOULDER_NORMAL_MAX_H = EAR_SHOULDER_NORMAL_CM / ASSUMED_HEAD_HEIGHT_CM;
export const EAR_SHOULDER_BEHIND_MAX_H = 0.02;
export function verifyEarShoulderBand(gapH: number): EarShoulderCheck {
  const ok = gapH <= EAR_SHOULDER_NORMAL_MAX_H + 1e-9 && gapH >= -EAR_SHOULDER_BEHIND_MAX_H - 1e-9;
  return { id: 'ear-shoulder.ana.band', layer: 'anatomy', ok, detail: `écart oreille – acromion = ${gapH.toFixed(3)} h (≈ ${(gapH * ASSUMED_HEAD_HEIGHT_CM).toFixed(1)} cm si h = ${ASSUMED_HEAD_HEIGHT_CM} cm) ; bande normale −${EAR_SHOULDER_BEHIND_MAX_H} à +${EAR_SHOULDER_NORMAL_MAX_H.toFixed(3)} h (2,5 cm ; > 0 = oreille devant l'acromion)` };
}
