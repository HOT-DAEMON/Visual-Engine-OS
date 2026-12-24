# Passe 51 — Reste à faire, par composant

## Masse arrière (`sweep/back.ts`, `back-locks.ts`)
- Cinq mèches de construction proche d'une graine à l'autre : varier aussi leur NOMBRE et les superpositions.
- Trois coupes (U, V, diagonale) peu contrastées : la différence se voit surtout au centre.
- Pointes du dos parfois plus longues que les nappes avant : à doser avec un buste.

## Nappes avant (`sweep/paint.ts`, `guides.ts`)
- Lumière 44,1 % contre 54,7 % : élargir les plages claires des nappes et des mèches.
- Bords internes 8,2 % contre 3,8 % : lignes de force et traits de pointe encore nombreux.
- Calotte proche d'une graine à l'autre : varier la hauteur de la raie, la plongée de la mèche frontale,
  le volume (seuls miroir, ondulation, mèche de visage et reflets la distinguent).
- Mèches libres extérieures fines comme des lames ; quelques petites barbes dépassent sous les nappes.
- Ondulation : déformation commune à toute la forme ; pas de phase propre à chaque mèche, ni boucles.
- Mèche de visage : un seul tracé, toujours du côté de la raie.
- Diagonale frontale plus sage que la référence.

## Reflets
- Éclat côté raie : profondeur et dents tirées par graine, mais toujours la même famille de forme.
- Pas de reflets de panneau liés à la torsion de la surface.

## Raie et racines
- Aucune donnée de racine ni frontière racinaire : la raie reste une peinture.

## Matière et couleur
- Axes de dégradé droits, non courbés avec la surface.
- Ombres et reflets non réglables un à un.
- Noir : reflet froid marqué (convention encre / animation, non observée sur la référence) ; modelé du dos
  meilleur mais toujours discret.

## Vérification
- Marge d'asymétrie étroite (0,322 pour 0,33).
- Tests cheveux : 108 fichiers sur 109 au vert. Échec restant, antérieur à cette passe : `hair-sleek` lit
  `artefacts/hair-pass30/measure/ref60.json`, supprimé par le commit 22bca5f.
- Suite complète du dépôt (383 fichiers) : non terminée dans le temps disponible.
- Aucun test de beauté ni de ressemblance : silhouette par région, position de la raie (§10.5) non mesurées.

## Géométrie, dynamique, architecture
- Profil, dos, trois-quarts, buste, épaules, bras, longueur jusqu'au bassin : absents.
- Vent, inertie, contacts : absents pour `sweep`.
- Hiérarchie masse → panneau → mèche et occlusions comme données : absentes.

## Autres références
- Cette passe ne traite que la référence 05. Les autres fiches de l'atlas n'ont pas été reconfrontées.

## Hors moteur de cheveux (signalé, non touché)
- Oreille du moteur de visage : pastille plate sans pavillon.
- Visage de face en losange, mâchoire anguleuse : il nuit à la lecture de la coiffure.
