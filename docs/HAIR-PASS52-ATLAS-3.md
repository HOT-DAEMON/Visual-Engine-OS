# Passe 52 — Fiche 05 ligne par ligne (lignes 474 à 788)

Début : `HAIR-PASS52-ATLAS.md`, `-ATLAS-2.md`. ✅ · ◐ · ✗ · ⊘ · **Δ** changé depuis la passe 51.

## §6 Paramètres (L476 à L569)
- L476 ✅ aucun paramètre en double.
- §6.1 : L479–L485 ✅ longueur, volume, largeur, **Δ** asymétrie (structurelle), raie, côté balayé ·
  L486 ✗ lissage · L487 ◐ ondulation, évasement, dérive · L488 ✗ · L489 ✗.
- §6.2 : L492–L501 ✗ sauf largeur et courbure (non exposées par région) · L502–L504 ✗.
- §6.3 : L507 ◐ courbe de raie · L508–L514 ✗.
- §6.4 : L517 ✗ · L518 ✗ (2D) · L519–L520 ✗ · L521–L523 ◐ · L524–L526 ✅ · L527–L529 ✗.
- §6.5 : L532 ✅ · L533–L540 ◐ dérivés de la couleur · L541 ◐ forme tirée par graine · L542–L544 ✗ ·
  L545–L546 ◐ · L547 ◐ ombre portée · L548 ◐ liseré.
- §6.6 : L551–L563 ✗. §6.7 : L567–L569 ✗ héritage ; palette globale à la coiffure.

## §7 Rotation, gravité, vent, contacts (L575 à L626)
- L575 ◐ **Δ** le dessin des racines suit le crâne en lacet ; aucune donnée de racine.
- L576–L577 ◐ **Δ** couronne et raie reprojetées sur la section du crâne, jusqu'à 30°.
- L578 ◐ **Δ** la nappe frontale reste continue jusqu'à 30° ; pas de volume.
- L579 ◐ **Δ** les longueurs ne tournent pas sous la mâchoire ; aucune inertie.
- L580 ✅ **Δ** ordre de peinture conservé sous lacet.
- L584 ✅ **Δ** tourner ne retire ni ne redessine la coiffure (avant : crâne nu).
- L585 ✅ face. L586 ◐ **Δ** trois-quarts ≤ 30° par reprojection. L587–L590 ✗ profils, arrière, dessus, tangage.
- L592 ✗ aucune vue arrière ni profil ; la nappe balayée reste un dessin de face.
- L596–L600 ◐ gravité dans la forme dessinée ; ✗ contacts. L602 ◐ forme de repos sans dynamique.
- L606–L612 ✗ vent et inertie. L617–L624 ✗ contacts (oreille et joue : respect statique).

## §8 Grammaire (L632 à L663)
- L634–L648 ◐ responsabilités tenues par le code de la famille, pas par ces primitives nommées ;
  `CameraInvariantGeometry` (L648) ✗.
- L652–L654 ✅ aucun `LongHairGenerator` ni shader cuivre.
- L658 ✅ **Δ** nappe continue subdivisée (dos compris) · L659 ◐ · L660 ◐ · L661 ✗ · L662 ✗ · L663 ✅.

## §9 Audit (L667 à L680)
- L668 ✅ `sweep/back.ts`, `sheet/hem.ts` · L669 ✗ · L670 ◐ guides chaînés ; cassure de lisière mesurée ·
  L671 ◐ repère de tête, axes droits · L672 ◐ **Δ** reflets déplacés avec la tête, pas avec la caméra ·
  L673 ◐ ordre de peinture · L674 ✅ graine · L675 ✗ · L676 ✗ · L677 ✗ · L678 ✗.
- L680 ◐ fichiers et états ; tests dans `tests/hair-pass52*.test.ts`, pas un test par question.

## §10 Plan de validation (L685 à L736)
- L685 ✅ · L686 ◐ raie peinte · L687 ✅ · L688 ✅ · L689 ✅ **Δ** · L690 ✅ **Δ** · L691 ✅ · L692 ✅.
- L695 ◐ oreille · L696 ✅ · L697 ✗ · L698 ✗ · L699 ✗ · L700 ◐ peau et cheveux seuls.
- L703 ✅ · L704 ◐ · L705 ✅ **Δ** · L706 ✅ · L707 ✅ · L708 ✅ · L709 ✅ · L710 ◐ · L711 ◐ **Δ** (≤ 30°).
- L714 ◐ face et trois-quarts léger · L715 ◐ **Δ** lacet seul · L716–L721 ✗ · L722 ✅.
- L725–L734 ✗ mesures de silhouette, raie, continuité, occlusion, reflets, longueur : non instrumentées.
- L736 ✅ seuils annoncés DÉDUITS, pas calibrés sur des annotations.

## §11 et §12 (L740 à L788)
- L741–L751 ✅ traits observés représentés, sauf épaules, torse, bras, bassin (L750).
- L754–L758 ⊘ déductions reprises comme telles. L761–L769 ⊘ inconnus, non inventés.
- L773 ✅ · L774 ✅ **Δ** · L775 ◐ · L776 ◐ · L777 ✅ · L778 ✗ · L779 ◐ · L780 ✗ · L781 ◐ · L782 ✅.
- L786–L788 **critère de réussite NON atteint** : face tenue (nappes continues, raie, mèche balayée,
  sous-couches, brillance) et lacet léger ; profil, arrière et interactions avec le corps absents.
