# Nez volumétrique : sillon alaire et raccord aile–joue

Portée : surface `nose.volume` seulement. Code : `src/head-turntable/nose-volume/sulcus.ts`, appelé par `sdf.ts` (géométrie) et `paint.ts` (trait).
Les cotes sont des choix de canon artistique, non mesurés sur des sujets.

## Défaut corrigé

Sur `droit` et `epate`, une étagère horizontale courait de la pointe à la joue : la paroi latérale se resserrait puis s'arrêtait à hauteur de pointe,
et l'aile ne se lisait pas comme un lobule délimité par son pli.

## Ce que fait le code

| Élément | Fonction | Rôle |
|---|---|---|
| Courbe du sillon | `sulcusPath` | une seule courbe dans le plan de profil (z, y), partagée par la géométrie et le dessin |
| Creux et dôme | `sulcusField` | creuse le long de la courbe, bombe le corps de l'aile |
| Couronne | `alarCrown` | borne haute du lobule, qui redescend vers la joue |
| Pied de paroi | `sidewallFoot` | derrière l'aile, la pyramide garde sa section de supra-pointe |
| Trait | `alarGroove` | encre chaude au fond du pli |

`SKIRT_REACH` passe de 0,42 à 0,68 (pied de la paroi plus large).

## Paramètres consommés

- `groove.depth` : force du creux et du trait ; 0 efface le sillon.
- `groove.length` : jusqu'où le pli remonte vers la pointe.

## Régressions trouvées et corrigées pendant le travail

- Puits pointe–aile (`vol.nose.tip-ala`, `fin/31` et `retrousse/31`) : la couronne coupait vers la pointe.
- `volume.depthSkew` sous 1 % de pixels : la paroi prolongée couvrait la zone des narines. Elle est limitée à l'arrière de l'aile.

## Preuves

`artefacts/nez-sillon-alaire/` : tête entière, gros plan et argile, avant et après, familles `droit` (haut) et `epate` (bas).

## Limites connues

- De face, le gain est faible ; les coins externes des ailes restent anguleux.
- Les taches d'ombre à la base du nez persistent.
- `epate` en argile : petit cran à mi-flanc.
- Jugé sur deux familles seulement.

## Reste à faire

- Ombres : voir `docs/NOSE-CEL-SHADOW.md`.
- Corrigé ensuite : `vol.nose.front-width` sur `extreme/19` (la paroi prolongée ne fait plus qu’ajouter de la matière).

- Vérifications non terminées : `nose-anatomy`, `nose-volume-light`, `nose-volume-lights`, `nose-volume-views`, tests « effet visible » complets.
- Aucune règle de vérification dédiée au sillon (continuité, forme, présence de profil) ni test unitaire.
- P2 : pointe–columelle, columelle–septum, coutures, contacts et occultations ; finir pointe–ailes et lobule–aile.
- P3, P4 : non traitées par ce lot.
- P5 : matrice de couverture ligne par ligne de `NOSE-UNIVERSAL-COVERAGE-SPEC.md`, campagnes, rotations, extrêmes non traités par ce lot.
