# Menton : ce qui reste à faire

Légende : ⬜ non fait · 🟡 partiel.

## Rendu de face
- 🟡 `sculpted` n'est pas le défaut du schéma ; le générateur le tire sur environ 65 % des visages (`FACE-DIVERSITY.md`).
- 🟡 `symphysisWidth`, `groove`, `dimple`, `pad` et la fronce restent discrets : lisibles en gros plan, peu en tête entière.
- ⬜ Asymétrie des formes internes (un tubercule ou une bajoue plus marqués d'un côté), graisse asymétrique.
- ⬜ Aucun test ne vérifie la DIRECTION de l'effet au pixel pour chaque réglage.
- 🟡 En `cel`, un menton carré fendu reste chargé (arêtes + fente + ombre).

## Trois quarts, profil, 3D
- 🟡 En lacet ± 30°, les formes internes suivent le nœud de pose, qui les décale un peu plus que le bas de la silhouette (modèle de pose antérieur).
- ⬜ Fente et fossette absentes du profil 2D ; aucune ombre propre au menton de profil (seul le contour change).
- ⬜ Tête 3D (`head_3d`) : le modèle de section n'exploite pas `chin.finish` ; pas de fossette ni de double menton en volume (`HEAD-TURNTABLE-JAW.md`).

## Contour et tissus
- ⬜ La fente n'entaille pas la silhouette.
- ⬜ Platysma à l'ouverture et mandibule volumique (ramus, masséter ombrés) : hors de ce lot.
- ⬜ Mastication animée, rotation autour du condyle.
- 🟡 Hauteur du menton toujours bornée par la place sous la lèvre.

## Génération
- ⬜ Pas de corrélation entre menton fendu et mâchoire carrée ; la fronce du mentonnier n'apparaît qu'avec une expression imposée.

## Trouvé en route, antérieur à ce travail
- ⬜ `resvg` plante (`geom.rs:27`) sur un visage en `renderMode: 'ink'` cadré serré sur le menton (reproduit sur la branche intacte).
- ⬜ `tsc --noEmit` signale des erreurs dans d'anciens fichiers de `tests/` (aucune dans `src/`).
