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
