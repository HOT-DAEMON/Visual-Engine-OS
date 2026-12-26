# Passe 52 — Reste à faire, par composant

## Tête tournée (`repr/pose-profile.ts`)
- Saturation à 30° : au-delà, la coiffure ne correspond plus au visage.
- Aucune vue de profil, de dos, de dessus ; ni tangage ni roulis.
- Activée pour `gen:sweep` seul : les autres références et familles à profil gardent le crâne nu sous lacet.
- Reflets et ombres se déplacent avec la forme, sans recalcul d'éclairage.

## Masse arrière (`sweep/back.ts`, `sheet/hem.ts`)
- Vue de face, la nappe reste la zone la moins détaillée ; les rubans clairs se ressemblent d'une graine à l'autre.
- Deux à trois coupes peu contrastées (U, V, diagonale).
- Pointes du dos parfois plus longues que les nappes avant : à doser avec un buste.

## Nappes avant (`sweep/paint.ts`, `guides.ts`)
- Calotte encore proche d'une graine à l'autre : hauteur de raie, plongée de la mèche frontale, volume.
- Côté raie : l'oreille est toujours cachée (choix, pour éviter un liseré de peau).
- Diagonale frontale plus sage que la référence.
- Ondulation : déformation commune, pas de phase par mèche, pas de boucles.
- Mèche de visage : un seul tracé, toujours du même côté.

## Couleur, lumière, trait
- Lumière 38,5 % contre 54,7 % ; ombre profonde 31,5 % contre 23,7 % ; reflet 3,4 % contre 7,0 %.
- Bords internes 7,5 % contre 3,8 %.
- Trait de contour plus fin que sur la référence ; éclat moins déchiré.
- Axes de dégradé droits ; ombres et reflets non réglables un à un.

## Vérification
- Seuils pixels relâchés (asymétrie 0,48 ; emprise 2,0) : un côté partiellement manquant passerait plus
  facilement qu'avant. Une mesure qui connaît le côté balayé serait préférable.
- Aucun contrôle ne détecte les éclats anguleux ni les petits jours à la tempe sur pixels : ils ont été
  trouvés à l'œil.
- Aucun test de beauté ni de ressemblance (§10.5 de la fiche).
- Suite complète (388 fichiers) jamais passée d'un seul tenant : exécutée par lots sur une partie.
- Échecs antérieurs à cette passe : `hair-pass35`, et `hair-sleek` (fichier de mesure supprimé du dépôt).
- Des tests dépassent leur délai quand ils tournent en parallèle (`hair-pass36`, `37`, `hair-wavy`,
  `eye-pass46`, `47`) et passent seuls.

## Architecture, dynamique, corps
- Buste, épaules, bras, longueur jusqu'au bassin : absents.
- Vent, inertie, contacts : absents pour `sweep`.
- Hiérarchie masse → panneau → mèche, racines et occlusions comme données : absentes.

## Autres références
Cette passe ne traite que la référence 05.

## Hors moteur de cheveux (signalé, non touché)
- À ±75° le visage se dégrade (nez absent, oreille réduite à un tracé).
- `generateRandomFace` attribue des favoris sans égard au sexe ni à la coiffure.
- Oreille en pastille sans pavillon ; visage de face en losange à mâchoire anguleuse.
