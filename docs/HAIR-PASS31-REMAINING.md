# Passe 31 — tout ce qui reste à faire, par composant

État : famille « carré à frange » livrée et vérifiée ; ombrage piloté par la géométrie livré sur `sleek` et `bob`. Rien ci-dessous n'est fait. Liens : `HAIR-BOB-FAMILY.md`, `HAIR-PASS31-CRITIQUE.md`, `HAIR-PASS30-REMAINING.md`.

## 1. Données de référence
- **Un seul exemplaire mesuré** (06) : toutes les plages du carré sont provisoires. Mesurer au moins 3 autres images de face sur fond uni.
- **02, 25, 56 non mesurées** (fond complexe ou éclairage coloré) : lues à l'œil ±0,06 Fh. **51 non utilisée.** Il faut une segmentation fond / cheveux robuste ; la couleur seule ne suffit pas (cheveux châtains et peau : mêmes teintes).
- **Mesuré mais non branché** : largeur de la bande d'ourlet (0,55), rugosité, profil de largeur 25/50/75 %, croissance du contraste vers la pointe (×1,7). À brancher dans le générateur et dans `verifyBob`.
- **Inconnu, jamais mesuré** : nuque, volume arrière, profondeur latérale (aucune vue arrière ni de profil), nombre et largeur des mèches fines.
- **Par mèche** (texture, brillance, matière, dégradé, effilage de la queue par masse reliée à la calotte) : exige une segmentation par fibre ; seules des **bandes** racine / milieu / pointe sont mesurées.
- **Masses, espaces négatifs, asymétries** extraites des références : seule l'asymétrie d'ourlet (06) l'est.

## 2. Familles non couvertes
Relevé de la passe 24 : **ébouriffé** (5 réfs), **long ondulé** (3), **pixie** (3) n'ont aucun générateur.
Dans « carré » : le **carré ondulé à raie de côté** (06 : ondulation bien plus ample que `wave` ≤ 0,05 H, raie de côté, pas de frange) et le **carré à frange sur les yeux** (56) ne sont **pas** générés ; ce dernier est refusé par la règle d'anatomie `sleek` (bord de frange ≤ 0,44 t), à réexaminer si la référence prouve la frange sur les yeux.
Aussi : mèches libres / flyaways, volumes arrière, accessoires (fleurs de la 25).

## 3. Rendu et matière
- **Reflet continu** sur l'arc du crâne : le reflet est une lentille par mèche → chapelet de pastilles au sommet, lozenges courts sur les côtés. Un aplatissement de la lentille n'a rien changé (essayé, retiré). Il faut fusionner les lentilles **entre mèches voisines** (un seul tracé le long de l'arc).
- **Nuque** : aplat sans modelé, plus clair que les panneaux ; la palette hôte plancher les gris sombres. Lui donner un dégradé et une ombre portée du cou.
- **Ourlet** : pointes régulières, trop mécaniques ; modéliser un ourlet net mais irrégulier (rupture de longueur par mèche).
- **Cheveux clairs et roux** : matériau calibré sur cheveux foncés (`PAL_FIT` ; mesuré sur `#2a1d18` et `#0d0d12`) ; blond plus plat. Étendre la calibration à d'autres palettes.
- **Hôte** : la couleur par pointe / mi-longueur vient du `look` aléatoire du visage et non de la coiffure ; les planches des visages 900 et 42 en montrent l'effet (pointes bleues, vertes).
- **Contraste vers la pointe** : mesuré (×1,7 sur 06), non appliqué.
- Rendu « trop mécanique, sans profondeur » : **amélioré, pas résolu**. Les tons sont plus nombreux et suivent la géométrie ; la sensation d'ensemble reste celle d'une illustration à plats.

## 4. Pose et rotation de tête
- La restitution fidèle n'est juste qu'à **yaw ≈ 0°** ; à ±22° la coiffure disparaît (l'hôte retombe sur le procédural). Aucune tentative n'est montrée : elle aurait été falsifiée.
- **Trois-quarts** : les références 3/4 (02, 25) ne sont pas ancrées dans le repère de tête indépendamment de la pose ; leurs parties cachées sont « inconnu » mais non modélisées.

## 5. Défauts visibles connus (non corrigés)
- Dents de scie du bord de la calotte aux tempes (atténuées : pointes de couronne rentrées de 0,8 au lieu de 0,9 ; pas supprimées).
- Reflets crénelés sur les rideaux ; encoches carrées au haut des panneaux latéraux du carré (angle de la masse de nuque / du rideau).
- Pixels « blancs » détectés par le vérificateur de rendu = pixels de **bord** anti-crénelés (seuil 3 % pour `sleek`, 1 % pour `bob`), pas des reflets.

## 6. Vérification
- Seuils de rendu du carré : **2 visages** seulement (321, 900) ; à passer sur ≥ 6 visages. `maxComps` = 4 compte des sourcils (même mesure pour `sleek`).
- `BOB_LIMITS` (limites de profil du moteur de rubans) : provisoires, **à remesurer sur 60 graines** ; pas encore resserrées sur la sortie.
- Suite complète des tests de coiffure : exécutée une fois sur l'état final ; relancer à chaque famille (≈ 10 min). Les erreurs `tsc` de `scripts/artefacts-eyes-pass26.ts`, `artefacts-figure-perf.ts`, `body-refs/hand-shot.ts`, `artefacts-pass13.ts` sont **antérieures** et non touchées.
- Pas de vérificateur d'**ordre de dessin** entre nuque, rideaux et visage (la nuque a d'abord couvert le visage : trouvé à l'œil, pas par un test).

## 7. Documentation
- `HAIR-SLEEK-FAMILY.md` décrit l'ombrage de la passe 30 ; la passe 31 (`strand/cel.ts`, `strand/shade3d.ts`, plages `cyl / fibres / diff / streaks / shadow`) y a une section courte ; une fiche dédiée à l'ombrage est à écrire si `hime` / `buns` le reprennent.
- `HAIR-PASS30-REMAINING.md` : les points 1-3 ci-dessus **s'y ajoutent**, ne le remplacent pas.
