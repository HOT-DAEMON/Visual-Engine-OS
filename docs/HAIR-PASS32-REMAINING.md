# Passe 32 — tout ce qui reste à faire, par composant

> **Mis à jour en passe 33** : carré ondulé, long ondulé, raie décalée + frange rideau faits ; rotation testée (constat dans `HAIR-PASS33-REMAINING.md` § 3) ; le reste ci-dessous est repris et chiffré dans `HAIR-PASS33-REMAINING.md`.

État : bande de reflet commune (sleek, bob), nuque du carré modelée, deux règles de style + une de géométrie ajoutées. **Rien de ce qui suit n'est fait.** Liens : `HAIR-PASS32-BAND.md`, `HAIR-PASS32-CRITIQUE.md`, `HAIR-PASS31-REMAINING.md` (ses points non rappelés ici restent valables).

Soldé par la passe 32 (à ne plus lister) : reflet en chapelet de pastilles (§ 3 de la passe 31) ; nuque aplat plus clair que les panneaux (même §).

## 1. Données de référence (inchangé depuis la passe 31)
- **Aucune nouvelle mesure pixel en passe 32.** Seule la 06 est mesurée ; 02, 25, 56 lues à l'œil ; 51 non utilisée. Prérequis : segmentation fond / cheveux robuste.
- Mesuré mais non branché : largeur de la bande d'ourlet (0,55), rugosité, profil de largeur 25/50/75 %, contraste vers la pointe (×1,7 sur 06).
- **Jamais mesuré** : volume arrière, profondeur latérale, nombre et largeur des mèches fines.
- **Par mèche** : non identifiable depuis une illustration (fibres superposées). Granularité réaliste : groupe / bande de ton. À dire clairement dans toute extraction future.
- Nouveau : **longueur et espacement des groupes de reflet** — aujourd'hui `groupEnvelope` (trois sinus), **inconnu** sur les références. À mesurer sur 60 et 50 (bandes à bord en peigne) et sur toute image où l'on voit des interruptions.
- Nouveau : **hauteur de la bande par rapport à la calotte** et **couverture réelle** (`hlCover × 0,92` est une correction empirique, pas une mesure).

## 2. Familles non couvertes (aucune ajoutée en passe 32)
| Famille | Pourquoi ce n'est pas fait | Prérequis chiffré |
|---|---|---|
| ~~Carré ondulé à raie de côté (06)~~ — FAIT en passe 33 (`HAIR-PASS33-WAVY.md` ; la 06 a une raie quasi centrale à +0,09 H et une frange RIDEAU, pas une raie « de côté ») | `sleek`/`bob` n'ont ni raie décalée ni frange en balayage ; ondulation bien au-delà de `wave` ≤ 0,05 H | 1) raie décalée dans `sleek` (la coupe des masses), 2) onde de grande amplitude le long de la mèche, 3) pointes volantes |
| ~~Long ondulé~~ — FAIT en passe 33 (provisoire) | | |
| Ébouriffé (5 réfs) | pas de modèle de désordre contrôlé ; la vérification par descripteurs devrait remplacer la silhouette | descripteurs de désordre (variance d'angle, de longueur) |
| Pixie (3 réfs) | pas de bord de nuque court ni d'oreilles dégagées | profil de coupe courte |
| Carré à frange sur les yeux (56) | refusé par la règle d'anatomie (bord de frange ≤ 0,44 t) | décider si la règle est trop stricte, sur preuve |
Accessoires (fleurs de la 25), mèches libres, volumes arrière : non traités.

## 3. Rendu et matière
- **La bande a encore l'air d'un ruban** sur certaines graines (largeur et bord régulier) ; le peigne est discret à l'échelle d'une tête entière. Pistes : modulation de largeur par bruit basse fréquence propre au groupe ; dents plus marquées en gros plan ; vérifier avec les planches 03 et 60.
- **Rideaux** : un seul côté porte un reflet (le côté éclairé). Ce n'est pas validé sur référence ; certaines images montrent les deux côtés.
- **Mèches de frange** : elles occultent partiellement la bande (ordre de dessin). Vérifier si la référence fait de même.
- **Blond / clair** : toujours plus plat que le noir. Cause : `hairPalette` de l'hôte (partagée avec le rejeu fidèle) et `PAL_FIT` calibré sur `#2a1d18` et `#0d0d12`. Piste : une palette propre aux coiffures générées, calibrée sur 3 teintes claires mesurées. **Ne pas modifier** `hairPalette` en place : le rejeu des références en dépend.
- **Hime / buns / puff** n'utilisent pas la bande ; ils gardent la lentille par mèche. À migrer, en vérifiant le descripteur d'alignement sur chacun.
- **Nuque** : modelée par 3 marches (déduit). Pas d'ombre portée du cou, pas de dégradé continu ; les marches sont des plats lisibles de près.
- **Ourlet régulier, contraste vers la pointe, hôte colorant pointes / mi-longueur** : inchangés (passe 31 §§ 3).
- « Rendu mécanique, sans profondeur » : **amélioré sur le sommet de la tête et la nuque, pas résolu**. Pas de passe d'ombre portée entre mèches, pas de transmission de lumière dans les pointes.

## 4. Pose et rotation de tête
- Toujours **yaw ≈ 0°** pour le rejeu fidèle. La bande est exprimée dans le repère de tête (`s`, `t`) donc prête à tourner, mais **non testée à yaw ≠ 0**.
- Trois-quarts (02, 25) : non ancrées dans le repère de tête ; parties cachées « inconnu » non modélisées.

## 5. Vérification
- `hlContinuity` ne mesure que la **calotte** (polygones `crown | bang-back | bang`, |cx| ≤ 0,9 rD) ; les reflets de rideaux ne sont pas couverts.
- Borne `hlAlign = 0,28` posée sur 60 graines (max mesuré 0,247). **Une graine à 0,247 n'a pas été examinée** : si elle est un défaut visible, resserrer. P90 = 0,096.
- Aucun vérificateur d'**ordre de dessin** (nuque / rideaux / bande / frange / visage).
- `BOB_LIMITS` toujours provisoires. Seuils de rendu du carré sur 2 visages seulement (321, 900) ; les planches de la passe 32 ajoutent 17 et 42 à l'œil mais **pas de nouveau seuil**.
- Anatomie : aucune règle ajoutée (la nuque est une surface déduite : pas de référence pour la contraindre).
- Rendu des planches : lancé sur `sleek` et `bob` seuls.
- Erreurs `tsc` d'autres scripts (`artefacts-eyes-pass26`, `artefacts-figure-perf`, `body-refs/hand-shot`, `artefacts-pass13`) antérieures, non touchées.

## 6. Reproductibilité
- `legacyLens` rejoue passes 30-31 pour `sleek` et `bob`. `render-pass32.ts … legacy` fait de même côté planche, y compris le gris plat de la nuque. Si `bands` est retiré un jour, supprimer aussi ce drapeau et ses 3 tests.

## 7. Documentation
- `HAIR-SLEEK-FAMILY.md` et `HAIR-BOB-FAMILY.md` pointent vers la passe 32 pour le reflet et la nuque.
- Ce fichier-ci remplace les §§ 3 (reflet, nuque) de `HAIR-PASS31-REMAINING.md` ; le reste de celui-ci reste valable.
- `TODO-HAIR-REFERENCE-EXTRACTION.md` : inchangé (méthode de l'utilisateur).
