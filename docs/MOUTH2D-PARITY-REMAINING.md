# Parité 2D ↔ 3D : ce qui reste inégal

Retour : [MOUTH2D-PARITY.md](MOUTH2D-PARITY.md). La parité couvre la **version 3** et les fonctions listées dans sa table, pas la totalité des paramètres volumétriques.

## Qualité visuelle (constatée sur les planches)

| Écart | Cause | Piste |
|---|---|---|
| Expressions 2D moins amples (surprise, cri, rire) | la grammaire 2D ouvre moins que les actions 3D | recaler les amplitudes, à juger planche à l'appui |
| Lèvres plates et pâles face à la 3D | aplats 2D ; le modelé `finish.sculpt` et une teinte doivent être demandés | activer le modelé dans les modes enrichis |
| Lèvre inférieure très haute à grande ouverture | géométrie 2D historique (`jaw`) | revoir la loi d'ouverture, avec migration des graines |
| Détails internes peu lisibles sur une tête entière | bouche petite à cette échelle | gros plan, ou taille minimale |
| Masséter : ombre et lumière seulement | la silhouette de la mâchoire est hors du moteur de bouche | déformer le contour du visage |

## Capacités 3D sans équivalent 2D (antérieures à la version 3)

- **Salive** : humidité par zone (`local`), taille et placement des gouttes (`dropletsAt`), rayon et longueur de rupture des fils, quantité d'accumulation, chute animée.
- **Gencives** : récession, inflammation, piqueté, sillon, irrégularité, largeur de la gencive attachée, asymétrie des papilles.
- **Dents** : cuspides, inclinaison, torque, rotation, avancée et égression par dent ; récession propre.
- **Muscles et joues** : buccinateur, gonflement et creusement pilotés, coussinet de la pommette, sillon nasogénien réglable.
- **Temps et espace** : rotation de la tête en volume, animation vidéo à partir d'un son, tremblement.

## Sens unique

- Le pont va de la description **2D vers la 3D**. Il n'existe pas de pont 3D → 2D.
- La pointe de langue levée passe en 2D par `oral.tongue.position` (dents, palais), sans réglage continu : `tongue.tip` y désigne la forme de la pointe.
- Le volume des lèvres n'a pas reçu de loi de conservation en 2D : la moue n'y gonfle que de 8 % (mesuré), contre 76 % en 3D avant correction.

## Limite du test de parité

Il vérifie que chaque capacité **change** les deux rendus, pas qu'elle les change **aussi bien**. C'est ainsi qu'il a laissé passer une langue non tirée et une bouche de départ effacée par `express2D`, vues à l'œil puis couvertes par un test dédié.
