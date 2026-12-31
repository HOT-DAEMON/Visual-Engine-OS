# Complexion — reste à faire

Par ordre de priorité.

## 1. Corps (P4, D.3)

Seuls le sous-ton et la luminosité atteignent le corps. Il manque une carte anatomique du corps (épaules, poitrine, dos, coudes,
genoux, mains, pieds) sur le rendu vectoriel, puis les marques, la vascularisation, les états, ainsi que callosités et ongles.

## 2. Topologie et relations (D.2, section 5)

- Déclarer voisinages, plis, contacts et zones de tension, avec un calcul qui les consomme.
- Déclarer par nœud les dépendances, influences, compensations et incompatibilités.
- Matrice combinatoire (phase 4) et tests des interactions dans les deux sens.

## 3. Déformation

Faire suivre aux champs les volumes des expressions (joues, plis, paupières), et pas seulement les repères et la rotation.

## 4. Grammaires manquantes

- Veines visibles.
- Duvet, rides de déshydratation et de compression.
- Grappes de marques et orientation selon les lignes de tension.
- Réglage global de la mélanine (quantité, épiderme et derme).
- Champs vectoriels et gradients réutilisables.
- Diffusion sous-cutanée spatiale du champ.

## 5. Intégration

- Peau des paupières (dessinée par le moteur des yeux au-dessus du calque).
- Vérifier que les bijoux d'oreille ne sont pas teintés.
- Vêtements et cheveux : pressions, contacts, marques.

## 6. Qualité et preuves

- Planches sur plusieurs morphologies et sur les expressions.
- Corriger les défauts listés dans [validation](SKIN-CHROMA-VALIDATION.md).
- Accélérer la rastérisation (grille grossière pour les champs lents, ou calcul parallèle).
- Revérifier sur les sources la loi de phéomélanine et l'ajustement CIE.
