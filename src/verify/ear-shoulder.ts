/**
 * Itération 17 : couche de vérification d'ANATOMIE de l'alignement oreille / épaule de profil. Référence : ligne de plomb de la posture neutre (lobe de l'oreille, acromion sur la même verticale) ; c'est une
 * convention anatomique de manuel, PAS une mesure faite sur une image du dépôt. Mesure : écart horizontal, en hauteurs de tête, du conduit auditif (porion) de la tête 3D à l'acromion du corps, de profil.
 * Négatif = l'épaule est devant l'oreille (côté visage). Avant correction : de −0,007 h (baby) à −0,134 h (elderMale) ; après `neckForward = 'auto'` : 0.
 * Le seuil de 0,02 h (≈ 7 px à 350 px de tête) est un choix de tolérance, pas une valeur d'anatomie.
 */
export const EAR_SHOULDER_MAX_H = 0.02;
/** `acromionZ` : z de l'acromion (px d'hôte, z < 0 vers le visage à lacet 90°) ; `porionU` : z du porion en unités de tête (+ avant) ; `h` : hauteur de tête (px) ; `forward` : avance de la tête (h). */
export function earShoulderOffset(acromionZ: number, porionU: number, h: number, forward = 0): number { return (acromionZ + porionU * h + forward * h) / h; }
export interface EarShoulderCheck { readonly id: string; readonly layer: 'geometry' | 'anatomy' | 'style'; readonly ok: boolean; readonly detail: string }
export function verifyEarShoulder(offsetH: number): EarShoulderCheck {
  return { id: 'ear-shoulder.ana.plumb', layer: 'anatomy', ok: Math.abs(offsetH) <= EAR_SHOULDER_MAX_H, detail: `écart oreille – acromion de profil = ${offsetH.toFixed(3)} h (|écart| ≤ ${EAR_SHOULDER_MAX_H} : lobe de l'oreille à l'aplomb de l'acromion)` };
}
