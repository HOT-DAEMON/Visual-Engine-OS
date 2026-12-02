/**
 * Tête de dos (itération 11) : recalage de la tête 3D (`head_3d`, lacet libre) sur l'hôte 2D et sur le corps vu de dos.
 * Le moteur de visage est 2D, mais le pipeline possède déjà une tête 3D qui sait tourner à 180° (docs/PIPELINE-HEAD-3D.md) : la tête de dos n'a donc pas besoin d'un nouveau moteur, seulement d'un
 * recalage exact. Il a été trouvé en superposant l'hôte et la tête 3D à lacet 0 (planche artefacts/body-11/05) puis ramené à une règle : l'échelle d'une unité de tête (240 px natifs) vaut `scale × H / 240`,
 * et l'origine de la tête 3D (pivot du cou à la hauteur du sommet du crâne) est placée pour que la ligne des yeux 3D (`spec.eye.y` en unités de tête sous le sommet) tombe sur la ligne des yeux de l'hôte.
 */
export interface HostPlacement { readonly x: number; readonly y: number; readonly scale: number }
export interface Head3dPlacement { readonly x: number; readonly y: number; readonly scale: number }
/** `H` : hauteur de visage natif de l'hôte ; `eyeY` : ordonnée native de ses yeux ; `specEyeY` : ligne des yeux de la tête 3D en unités de tête depuis le sommet. */
export function head3dPlacement(t: HostPlacement, H: number, eyeY: number, specEyeY: number): Head3dPlacement {
  const s = (t.scale * H) / 240;
  return { x: t.x, y: t.y + t.scale * eyeY - 240 * s * specEyeY, scale: s };
}
/**
 * Ligne de coupe de la tête 3D de dos, en ordonnée de scène : on garde la tête jusqu'au haut du cou du corps (`chinY − 0,12 h`, voir neck.ts), car en dessous c'est le cou du corps (ombré en volume) qui
 * doit se voir, pas le « seau » plat de la tête 3D. `t` est la transformation de l'hôte (l'ordonnée native du cou y est mise à l'échelle de la scène).
 */
export function nuchalClipY(t: HostPlacement, chinY: number, h: number): number { return t.y + t.scale * (chinY - 0.12 * h); }

/**
 * Itération 16 : de combien (en hauteurs de tête) le haut du cou du corps est remonté sous la tête, selon l'angle de vue `yawDeg` (0 = face, 180 = dos).
 * Mesuré (`src/verify/neck-top.ts`, hôtes 3 et 11) : avec 0,12 h le haut PLAT du cou dépasse derrière la mâchoire aux vues 45°, 90° et 135° (suites horizontales de 11 à 27 px), mais pas
 * de face, à 20° ni à 160° ; avec 0,20 h aucune vue ne dépasse (suite ≤ 4 px). La remontée croît donc de 0,12 à 0,20 entre 20° et 40° de la face et redescend entre 150° et 165° ; la vue de dos
 * garde 0,12 (coupe nucale de l'itération 11, `nuchalClipY`).
 */
export function neckRaiseFor(yawDeg: number): number {
  const t = Math.abs((((yawDeg % 360) + 540) % 360) - 180), ang = 180 - t; // ang ∈ [0, 180] : écart angulaire à la vue de face
  const sm = (a: number, b: number, x: number): number => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  return 0.12 + 0.08 * sm(20, 40, ang) * (1 - sm(150, 165, ang));
}

/**
 * Itération 17 : alignement oreille / épaule de profil. `acromionZ` : z (px d'hôte) de l'acromion du corps (`landmarks.get('acromion.R').z`, z < 0 = vers le visage à lacet 90°) ; `porionU` : z du conduit auditif de la tête 3D en unités de tête
 * (`ENGINE_FIT.zPorion`, + = avant) ; `h` : hauteur de tête en px d'hôte (1 U = h). Retourne de combien (en h, ≥ 0, borné à `max`) la tête doit avancer pour que le porion soit à l'aplomb de l'acromion (ligne de plomb
 * oreille – acromion de la posture neutre). Mesuré sur 13 archétypes : 0,007 (baby) à 0,134 (elderMale). Un acromion déjà derrière le porion ne reculerait pas la tête : 0.
 */
export function earShoulderForward(acromionZ: number, porionU: number, h: number, max = 0.2): number { return Math.min(max, Math.max(0, -(acromionZ + porionU * h) / h)); }
/** Décalage horizontal de scène (unités de scène, + = droite de l'image) de la tête 3D pour avancer de `forward` h vers son visage au lacet `yawDeg` : l'avant est à gauche à 90°, nul de face et de dos. */
export function headForwardShiftX(yawDeg: number, forward: number, h: number, scale: number): number { return -forward * h * scale * Math.sin((yawDeg * Math.PI) / 180); }
