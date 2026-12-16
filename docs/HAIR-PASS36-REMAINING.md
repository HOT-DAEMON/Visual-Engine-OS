# Passe 36 — reste à faire, par composant

Fait : `HAIR-PASS36-GLOSS.md`. **Tout ce qui suit n'est PAS fait.** Les restes de `HAIR-PASS35-REMAINING.md` non repris ici sont inchangés.

## 0. Verdict honnête
Gain réel mais **étroit** : coin carré des rideaux corrigé sur `sleek` / `bob`, reflets de la famille ondulée devenus des rubans qui suivent la mèche, plus aucune tête sous 3 fils. Le rendu reste **mécanique** par endroits ; « chef-d'œuvre artistique » non atteint. Aucune mesure de cette passe ne mesure le « beau » : les contrôles de style vérifient des conditions nécessaires (reflet plus clair que le corps, cœur plus clair que le halo), pas la qualité.

## 1. Demandes de la tâche non traitées
| Demande | État | Ce qui manque |
|---|---|---|
| Corps des mèches en bandes anguleuses | **partiel** : pas de postérisation 8 → 3–5 sur les ondulés seulement | modelé continu en travers de la mèche (dégradé, pas de paliers) ; contours de mèche non polygonaux (courbes de Bézier / B-splines) ; les autres familles gardent les paliers |
| Reflets en ovales isolés | **partiel** : rubans pour `wavy` | `sleek`, `bob`, `hime`, `buns`, `puff` gardent la lentille ; reflet continu découpé par masse (réf. 06) non fait |
| Pixie, ébouriffé | non construits | mesures de désordre, nuque et côtés jamais mesurés |
| Migration `hime` / `buns` / `puff` | non faite | peintres différents |
| Rotation de tête | non faite | profondeur des rubans inconnue ; rubans de reflet non testés hors lacet 0° |
| Nouvelles références | aucune extraite | ≈ 35 images jamais lues sur grille |
| Redissection phrase par phrase du TODO | **non refaite** | le fichier reste la méthode ; cette passe n'a appliqué que deux descripteurs (reflet, fils) |

## 2. Limites des changements de cette passe
- **`gloss` est déduit** (jugement visuel sur 06 + 3 essais), pas mesuré par mèche. Mesurer : longueur et largeur des reflets sur la référence 06 puis sur d'autres.
- `rootFit` : dépassement résiduel max 0,045 / 0,049 H (sleek / bob), évasement de la mèche et non la racine ; non corrigé. Vérifié sur 40 graines seulement.
- Fils de repli : les têtes concernées ont 1 à 3 fils plus longs et plus courbés que les autres ; la distribution gauche/droite vient d'une seule image (17 fils, réf. 06).
- Les fils n'ont toujours ni matière propre, ni ombre portée, ni reflet.
- Aucune relecture artistique indépendante cette passe (la dernière : un agent sur 6 images, passe 35).
- Test de rejeu : empreinte de 12 graines par famille, pas des 400.

## 2 bis. Défauts relevés sur `artefacts/hair-pass36/04-…png` (existaient avant, non traités)
- Reflet en **pointe horizontale** à hauteur d'oreille (`sleek`, `bob`) : lentille posée sur la mèche de côté, orientée en travers.
- **Bande noire rectangulaire** le long du visage sur `bob` (masse de côté à bords droits).
- **Cran résiduel** à la tempe droite de `bob` après `rootFit`.
- Retombée de `sleek` : rectangle à pointes effilées, bords parallèles.

## 3. Vérification
- Suite `tests/hair-*.test.ts` (94 fichiers, 603 s) : **92 passent, 1714 tests ; 2 fichiers échouent** (`hair-engine-ring-measures`, `hair-engine-ring-shade`) : ils lisent `artefacts/hair-engine-pass7/measures-ref60.json`, dossier supprimé par le commit 9fa82a6, **antérieur à cette passe**. Non corrigé : régénérer la mesure ou pointer le test vers `hair-engine-pass20…22`.
- Durée > 10 min (déjà documentée).
- Pas de test sur peau claire ni sur plus de 2 visages pour les reflets.

## 4. Sécurité
Un jeton GitHub a été collé en clair **et utilisé** cette session (clonage et push). Il est visible dans la conversation : **à révoquer**, puis le remplacer par un jeton limité à ce dépôt.
