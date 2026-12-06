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
 * @deprecated Itération 18 : SIGNE FAUX. Cette formule place le porion à −porionU·h (derrière le pivot) alors que le porion est à +porionU·h, du côté du visage, et le visage est du côté z > 0 du corps
 * (repère du corps : z > 0 = avant, `build.ts` : creux sternal z = +82, sacrum z = −154). Conservée pour que `tests/body-17.test.ts` reste le témoin de l'ancienne valeur ; utiliser `earShoulderShift`.
 * Texte d'origine : alignement oreille / épaule de profil. `acromionZ` : z (px d'hôte) de l'acromion du corps (`landmarks.get('acromion.R').z`) ; `porionU` : z du conduit auditif de la tête 3D en unités de tête
 * (`ENGINE_FIT.zPorion`, + = avant) ; `h` : hauteur de tête en px d'hôte (1 U = h). Retourne de combien (en h, ≥ 0, borné à `max`) la tête doit avancer pour que le porion soit à l'aplomb de l'acromion (ligne de plomb
 * oreille – acromion de la posture neutre). Mesuré sur 13 archétypes : 0,007 (baby) à 0,134 (elderMale). Un acromion déjà derrière le porion ne reculerait pas la tête : 0.
 */
export function earShoulderForward(acromionZ: number, porionU: number, h: number, max = 0.2): number { return Math.min(max, Math.max(0, -(acromionZ + porionU * h) / h)); }
/** Décalage horizontal de scène (unités de scène, + = droite de l'image) de la tête 3D pour la DÉPLACER de `forward` h vers l'ARRIÈRE du corps (z décroissant) au lacet `yawDeg` du corps (l'avant du corps est à droite à +90°, donc l'arrière est à gauche) ; nul de face et de dos. Itération 18 : ancien libellé « vers son visage » faux, la formule était déjà la bonne pour le corps. */
export function headForwardShiftX(yawDeg: number, forward: number, h: number, scale: number): number { return -forward * h * scale * Math.sin((yawDeg * Math.PI) / 180); }

/**
 * Itération 18 : la tête 3D (`head_3d`) et la caméra du corps (`camera.ts`) tournent en SENS OPPOSÉS pour un même `yaw` : à +90° le visage de la tête 3D est à GAUCHE de l'image, l'avant du corps à DROITE (mesuré,
 * `docs/BODY-JUNCTIONS-18.md` §2). Pour que la tête regarde du même côté que le corps, la tête reçoit l'opposé du lacet du corps, ramené dans ]−180, 180] (0 et 180 inchangés).
 */
export function headYawFor(bodyYawDeg: number): number {
  const w = (((-bodyYawDeg % 360) + 540) % 360) - 180; // [−180, 180[
  const y = w === -180 ? 180 : w;
  return y === 0 ? 0 : y;
}
/** Direction de l'avant du corps dans l'image (x image, + = droite) à `bodyYawDeg` : sin(lacet), d'après `toView` (`camera.ts`). */
export const bodyFrontImageX = (bodyYawDeg: number): number => Math.sin((bodyYawDeg * Math.PI) / 180);

/**
 * Itération 18 : écart horizontal oreille – acromion de profil, en h, avec le BON signe (repère du corps, z > 0 = avant). > 0 = l'oreille (porion de la tête 3D, à +porionU·h devant le pivot) est DEVANT l'acromion ;
 * c'est le sens de l'avance de tête. `shift` : recul de la tête déjà appliqué (h, `neckForward`), qui déplace le porion vers z décroissant.
 */
export function earAcromionGapH(acromionZ: number, porionU: number, h: number, shift = 0): number { return (porionU * h - shift * h - acromionZ) / h; }
/**
 * Itération 18 : recul de la tête (h, ≥ 0, borné à `max`) qui ramène l'écart oreille – acromion à `targetH` (0 = à l'aplomb ; `EAR_SHOULDER_NORMAL_MAX_H` = bord de la bande normale). Ne fait jamais avancer la tête
 * (un écart déjà ≤ cible donne 0). Remplace `earShoulderForward` (signe faux).
 */
export function earShoulderShift(acromionZ: number, porionU: number, h: number, targetH = 0, max = 0.2): number { return Math.min(max, Math.max(0, earAcromionGapH(acromionZ, porionU, h) - targetH)); }

/**
 * Itération 19 : de quel côté est l'épaule proche de la caméra ? Repère de `camera.ts` : à +90° on voit le côté DROIT du corps (x du corps négatif vers la caméra), à −90° le gauche ; l'acromion qui borde le profil est donc `R` pour un lacet dans ]0°, 180°[ (et à 180°, par convention, `R`), `L` sinon.
 * Les deux acromions ne sont pas symétriques : la gauche est 0,005 à 0,014 h plus en arrière que la droite pour les 13 archétypes (itération 18, cause trouvée à l'itération 19 : la TORSION du contrapposto de `makeTrunk` — thorax tourné de `amount × twist × 9` degrés —
 * déplace les deux épaules en sens opposés ; avec `contrapposto.amount = 0` ou `twist = 0` l'écart est 0,0000 pour les 13, `scripts/body-19/acromion-cause.ts`). C'est une torsion de pose voulue, pas un défaut de construction : on mesure l'écart oreille – acromion sur l'épaule PROCHE.
 */
export const nearAcromionSide = (yawDeg: number): 'R' | 'L' => (Math.sin((yawDeg * Math.PI) / 180) >= -1e-9 ? 'R' : 'L');
/**
 * Itération 19 : recul SIGNÉ de la tête (h) qui amène l'écart oreille – acromion à `targetH`. Positif = reculer (écart trop grand), négatif = AVANCER (écart cible plus grand que l'actuel : avance de tête, cyphose, posture avancée de l'âgé).
 * Bornes `min` −0,3 et `max` 0,2. Contrairement à `earShoulderShift`, peut faire avancer la tête (`torso.neckAdvance`).
 */
export function earShoulderShiftTo(acromionZ: number, porionU: number, h: number, targetH: number, min = -0.3, max = 0.2): number { return Math.min(max, Math.max(min, earAcromionGapH(acromionZ, porionU, h) - targetH)); }

/** Itération 20 : angle (degrés, [0, 180]) entre la direction de vue et la vue de FACE : 0 = face, 90 = profil, 180 = dos. (Dans `neckRaiseFor`, `ang` vaut 180 moins cette valeur, soit l'écart à la vue de DOS ; son commentaire dit « à la vue de face », la formule et ses valeurs mesurées sont celles de l'écart au dos.) */
export const yawFromFront = (yawDeg: number): number => Math.abs((((yawDeg % 360) + 540) % 360) - 180);
const smooth = (a: number, b: number, x: number): number => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** Écart (degrés) de la vue de dos qui borne la coupe de nuque : au-delà (plus près de la face), la tête est entière. Choisi sur la planche de transition `artefacts/body-20/` (140° à 175°) : le menton de la tête 3D n'apparaît sous les cheveux qu'à partir de 150°. */
export const NAPE_CUT_FROM_BACK_DEG = 30;
/**
 * Itération 20 : politique de coupe de la tête 3D selon le lacet. `'none'` : tête entière, sans son bloc de cou (`neck: false`), pour 0° à 150° (de face, trois quarts, profil, trois quarts arrière : l'ancienne droite
 * horizontale passait par la bouche ou la mâchoire) ; `'nape'` : masque de nuque (`src/body/head-mask.ts`) pour les vues de dos (150° à 180° et symétriques).
 */
export function headCutFor(yawDeg: number): 'none' | 'nape' { return 180 - yawFromFront(yawDeg) <= NAPE_CUT_FROM_BACK_DEG ? 'nape' : 'none'; }
/**
 * Itération 20 : valeur automatique de `torso.neckTopFlat`. Mesuré (`scripts/body-20/interior-probe.ts`, adultMale, hôte 3) : l'intérieur du tube du cou est invisible à 90° (0 pixel avec ou sans l'option) et visible dès 92° (228 pixels sans l'option, 1088 à 100°, 4718 à 180°) ;
 * avec `neckTopFlat = 1` il vaut 0 pixel à 92°, 95°, 97°, 100°, 105°, 110°, 135°, 180°. Une première version (rampe 100° à 125°) laissait donc 371 à 1499 pixels visibles de 105° à 120° : abandonnée. Loi retenue : 0 jusqu'à 75° de la face, 1 à partir de 90°, lissé entre les deux
 * (pas de saut de géométrie quand le lacet varie ; l'intérieur est nul sur cette plage avec ou sans l'option).
 */
export const neckTopFlatFor = (yawDeg: number): number => +smooth(75, 90, yawFromFront(yawDeg)).toFixed(6);

/**
 * Itération 21 : à partir de quel lacet la couleur CIBLE du gain de couture est la PEAU DE LA NUQUE rendue de la tête (et non la couleur de base de l'hôte). Avant : 150° (|sin| < 0,5, tête découpée). À 135° la tête est entière : la peau
 * visible juste au-dessus du raccord est celle de la nuque / de la mâchoire de la tête 3D, plus sombre que la base (hôte 3 : 168, 103, 88) ; cibler la base laissait un corps plus clair que la tête dont l'écart dépendait de l'archétype
 * (ΔE76 de 1,8 à 3,6 pour les adultes, 6,0 et 8,4 pour `elderFemale` / `elderMale`, mesures de `artefacts/body-21/mesures/tint-135-before.jsonl`). Seuil choisi sur cette mesure, non revalidé sous 120°.
 */
export const NAPE_TARGET_FROM_DEG = 120;

