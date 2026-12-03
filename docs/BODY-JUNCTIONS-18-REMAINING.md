# Itération 18 — reste à faire

Part de `BODY-JUNCTIONS-18.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-18/`.

## Défauts mesurés non corrigés
- **Teinte à 45°** : hôte 3 ΔE76 4,52 et hôte 11 3,65 avec `skinAnchor` (seuil 3) ; le corps y est plus sombre que le visage. Cause non trouvée (ombrage du cou, occlusion, ou calibration de face qui ne se transporte pas : aucune des trois testée). Aucune retouche de fenêtre pour passer.
- **Teinte à 135°** : non mesurée (le visage n'y est presque plus visible). **Teinte de dos** : non mesurée.
- **Asymétrie des acromions** : l'acromion gauche est 0,005 à 0,014 h plus en arrière que le droit pour les 13 archétypes ; cause non cherchée (tronc, ou construction de `acromion.L`).
- **`baby`, `child`** : marche à l'arrière de la base du cou, non traitée (depuis l'itération 16).

## Limites des vérifications
- `verifyFacing` contrôle les deux matrices de rotation, **pas le nez rendu** : aucune détection du visage sur l'image. La preuve sur image est la planche `01` (repères tracés).
- `neck-top` reste aveugle à un décalage tête / cou (limite de l'itération 17, testée). Aucun critère de continuité tête → cou → épaule sur l'image n'a été écrit.
- Le recul `auto` n'a été balayé sur images qu'à 90° (26 cas) ; à 45° et 135° seuls les 78 cas sans recul sont mesurés.
- Bande oreille – acromion : 22 cm de hauteur de tête = **hypothèse non sourcée** ; borne basse −0,02 h = choix. Une seule référence lue, sur l'avance de tête de l'adulte ; aucune pour l'enfant, le nourrisson, ni l'âgé (le résultat « âgés à ≈ 4,2 cm » dépend de l'hypothèse).
- Hôtes (visages) féminins ou âgés : non testés, seuls les corps `Female` / `elder` le sont (teinte à 90° seulement). Marge de l'hôte 7 : non revue.
- Fenêtres de teinte fixes, non vérifiées hôte par hôte (barbe, joue creuse).

## API et défauts
- `neckForward` déplace le cou vers l'ARRIÈRE du corps ; le nom est trompeur et conservé (renommer casserait `body-17`). Pas de valeur négative : l'avance de tête (cyphose, posture avancée de l'âgé) ne peut pas être donnée au cou.
- `skinAnchor`, `neckForward`, `neckLean` restent des options, non activées par défaut dans `src`. Le défaut de `backFigure` change (tête orientée), pas le rendu de `renderVolumesPixel`.
- Les planches de `artefacts/body-17/` montrent l'ancienne orientation ; `scripts/artefacts-body-17.sh` regénère désormais d'autres images. Les données brutes de l'itération 17 restent celles de l'ancienne figure.
- Aucun module de `src` ne compose tête et corps : l'orientation corrigée vit dans `scripts/lib/figure-back.ts` et `headYawFor`. Un futur module de composition devra l'appeler.
- Tests `body-09`, `body-10` et les autres `body-*` sans lien d'import avec les fichiers modifiés non relancés.
