# Passe 51 — Fiche 05 ligne par ligne (lignes 474 à 788)

Début : `HAIR-PASS51-ATLAS.md`, `-ATLAS-2.md`. ✅ couvert · ◐ partiel · ✗ absent · ⊘ non vérifiable.

## §6 Paramètres (L476 à L569)
- L476 ✅ aucun doublon : nouveaux `cut` (coupe), `flow` (lisse / ondulé, utilise l'amplitude `wave` existante)
  et `tendril` (mèche de visage).
- §6.1 : L479 ✅ longueur · L480 ✅ volume · L481 ✅ largeur · L482 ✅ asymétrie · L483–L484 ✅ raie ·
  L485 ✅ côté balayé · L486 ✗ lissage · L487 ◐ ondulation, évasement, dérive · L488 ✗ · L489 ✗.
- §6.2 : L492–L501 ✗ sauf largeur et courbure (dans le code, non exposées par région) · L502–L504 ✗.
- §6.3 : L507 ◐ courbe de raie fixe · L508–L514 ✗.
- §6.4 : L517 ✗ · L518 ✗ (2D) · L519–L520 ✗ · L521–L523 ◐ · L524–L526 ✅ · L527–L529 ✗.
- §6.5 : L532 ✅ pigment · L533–L540 ◐ dérivés de la couleur, non réglables un à un · L541 ◐ forme tirée
  par graine · L542–L544 ✗ · L545–L546 ◐ · L547 ◐ ombre portée · L548 ◐ liseré.
- §6.6 : L551–L563 ✗. §6.7 : L567–L569 ✗ héritage et surcharge ; la palette est globale à la coiffure.

## §7 Rotation, gravité, vent, contacts (L575 à L626)
- L575–L580 ✗ aucune rotation : la famille est dessinée de face.
- L584 ✅ la graine ne change pas avec le rendu ; L585–L592 ✗ profils, arrière, dessus.
- L596–L600 ◐ gravité dans la forme dessinée ; ✗ contacts. L602 ◐ forme de repos, pas de dynamique.
- L606–L612 ✗ vent et inertie. L617–L624 ✗ contacts (oreille et joue : respect statique seulement).

## §8 Grammaire (L632 à L663)
- L634–L648 ◐ responsabilités couvertes par le code de la famille, pas par ces primitives nommées.
- L652–L654 ✅ aucun `LongHairGenerator` ni shader cuivre ; la mèche existante a été réutilisée.
- L658 ✅ nappe continue subdivisée · L659 ◐ raie comme frontière · L660 ◐ repère surfacique ·
  L661 ✗ détail adaptatif · L662 ✗ interaction corporelle · L663 ✅ le cuivre est une couleur, pas une branche.

## §9 Audit (L667 à L680)
- L669 ✅ `sheet/surface.ts`, `sweep/paint.ts` · L670 ✗ · L671 ◐ guides chaînés, non mesuré ·
  L672 ◐ · L673 ✗ · L674 ◐ ordre de peinture · L675 ✅ graine · L676 ✗ · L677 ✗ · L678 ✗ · L679 ✗.
- L680 ◐ cette confrontation donne fichiers et états, pas un test par question.

## §10 Plan de validation (L685 à L736)
- L685 ✅ couverture · L686 ◐ raie · L687 ✅ nappe · L688 ✅ flancs · L689 ✅ masses arrière ·
  L690 ✅ terminaisons irrégulières et groupées · L691 ✅ volume · L692 ✅ rien de flottant.
- L695 ◐ oreille · L696 ✅ nuque · L697 ✗ · L698 ✗ · L699 ✗ · L700 ◐ peau et cheveux seuls.
- L703 ✅ palette · L704 ◐ · L705 ✅ · L706 ✅ · L707 ✅ · L708 ✅ · L709 ✅ · L710 ◐ · L711 ✗.
- L714–L721 ✗ (multi-vues, rotations, vent, inertie, contacts) · L722 ✅ même graine, même rendu.
- L725 ✗ erreur de silhouette par région · L726 ✗ · L727 ✗ · L728 ✗ · L729 ✗ · L730 ✗ · L731 ✗ ·
  L732 ✗ · L733 ✗ · L734 ✗. L736 ✅ les seuils de `verify.ts` sont annoncés DÉDUITS, pas calibrés.

## §11 et §12 (L740 à L788)
- L741–L751 ✅ les traits observés sont tous représentés, sauf épaules, torse, bras, bassin (L750).
- L754–L758 ⊘ déductions reprises comme telles. L761–L769 ⊘ inconnus, non inventés.
- L773 ✅ · L774 ✅ · L775 ◐ · L776 ◐ · L777 ✅ · L778 ✗ · L779 ◐ · L780 ✗ · L781 ◐ · L782 ✅.
- L786–L788 **critère de réussite NON atteint** : la face est tenue (nappes, panneaux, raie, mèche balayée,
  sous-couches, brillance) ; profil, arrière, trois-quarts et interactions avec le corps sont absents.
