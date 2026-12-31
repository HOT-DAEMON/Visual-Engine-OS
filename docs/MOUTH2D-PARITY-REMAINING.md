# Parité 2D ↔ 3D : ce qui reste inégal

Retour : [MOUTH2D-PARITY.md](MOUTH2D-PARITY.md). La parité couvre la **version 3** et les fonctions listées dans sa table, pas la totalité des paramètres volumétriques.

## Qualité visuelle (constatée sur les planches)

| Écart | Cause | Piste |
|---|---|---|
| Expressions 2D encore plus sages que la 3D | surprise, cri et rire recalés ; les autres non | recaler au cas par cas, planche à l'appui |
| Lèvres plates et pâles face à la 3D | aplats 2D ; le modelé `finish.sculpt` et une teinte doivent être demandés | activer le modelé dans les modes enrichis |
| Lèvre inférieure très haute à grande ouverture | géométrie 2D historique (`jaw`) | revoir la loi d'ouverture, avec migration des graines |
| Détails internes peu lisibles sur une tête entière | bouche petite à cette échelle | gros plan, ou taille minimale |
| Masséter : ombre et lumière seulement | la silhouette de la mâchoire est hors du moteur de bouche | déformer le contour du visage |

## Capacités 3D sans équivalent 2D

- **Dents** : cuspides (`point`), courbure, torque, avancée vers la joue : ce sont des profondeurs, sans lecture de face.
- **Gencives** : largeur de la gencive attachée distincte de la hauteur (`gumline.height` les réunit).
- **Muscles** : moue, serrage, étirement et mentonnier passent par la grammaire et `shape`, sans réglage musculaire du même nom.
- **Temps et espace** : rotation de la tête en volume, chute animée des gouttes, animation à partir d'un son, tremblement.

## Rendu 2D à surveiller

- Joues et masséters sont du modelé : la silhouette du visage ne bouge pas.
- L'asymétrie des papilles à pleine valeur recouvre une grande part de la couronne.
- La récession se lit surtout sur l'arcade supérieure.

## Sens unique

- Le pont va de la description **2D vers la 3D**. Il n'existe pas de pont 3D → 2D.
- La pointe de langue levée passe en 2D par `oral.tongue.position` (dents, palais), sans réglage continu : `tongue.tip` y désigne la forme de la pointe.
- Le volume des lèvres n'a pas reçu de loi de conservation en 2D : la moue n'y gonfle que de 8 % (mesuré), contre 76 % en 3D avant correction.

## Limite du test de parité

Il vérifie que chaque capacité **change** les deux rendus, pas qu'elle les change **aussi bien**. C'est ainsi qu'il a laissé passer une langue non tirée et une bouche de départ effacée par `express2D`, vues à l'œil puis couvertes par un test dédié.
