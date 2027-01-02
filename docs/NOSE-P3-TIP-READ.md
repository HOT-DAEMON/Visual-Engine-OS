# Nez — Priorité 3 : la pointe lue de face

De face, le contour de la pointe ne se dessine pas. L'ombre SOUS le nez le dit désormais (avant : seule sa largeur changeait).

## Où
- `nose-volume/tip-read.ts` : signature mesurée sur le champ construit (aucun paramètre nouveau), bord sous la pointe, lobe porté.
- `nose-volume/cel.ts` : consomme la signature ; la jupe du nez sous la base suit le même bord bas que la joue.
- `nose-volume/curves.ts` : `monotoneCurve` accepte des points anguleux. `transitions.ts` : rebond de columelle à bord net.
- `nose-volume/verify-tip.ts` : règles branchées dans `verify.ts` (géométrie, anatomie, style).

## Signature
| Trait | Mesure | Dessin |
|---|---|---|
| effilée | exposant du lobule | V à angle franc |
| boulue | demi-pointe ÷ demi-largeur aux ailes | U profond |
| plate | demi-largeur aux ailes ÷ saillie | bord à plat ; le plan latéral naît plus bas |
| tombante | pointe ou columelle basse | goutte |
| relevée | pointe haute | ombre remontée, sans goutte |
| fendue | fente | deux rondeurs et une échancrure |

Les mesures sont des rapports ou des hauteurs sous la base. Seuils : choix de dessin, pas des mesures sur des sujets.

## Autres corrections
- Fil déchiqueté et pixels isolés au bout de l'ombre portée (côté éclairé) supprimés.

## Vérification
Forme relevée sur `cel.cast` : un seul morceau, reste sur la lèvre supérieure, descente / aplat / échancrure selon le trait.
Les seuils ont été ajustés sur les graines 102, 31 et 7, celles qui servent à les juger : ce n'est pas une validation
indépendante. Le dernier passage complet sur les 14 familles × 3 graines n'a pas été rejoué après les derniers réglages.

## Preuves (`artefacts/nez-p3/`)
- `06-pointe-faces-avant.png` / `-apres.png` : 14 familles, gros plan, graine 102.
- `07-pointe-tetes-avant.png` / `-apres.png` : tête entière, face et trois quarts.
- `02-face-apres.png` date d'avant ce lot.

Script : `scripts/nose-volume/artefacts-p3-tip.ts`.

## Résultat mesuré (`artefacts-p3-face.ts`, 91 paires)
Moyenne 9,57 % → 9,91 % ; `droit` / `ensellure` 1,85 % → 2,05 % ; `droit` / `bifide` 2,18 % → 2,44 %.

## Limites
- **Invisible à l'échelle de la tête entière** (image de 520 px de haut) : 7 à 74 pixels changés par tête. C'est un détail de gros plan.
- De trois quarts, le changement est faible : le contour dit déjà la pointe.
- Un personnage au nez large et peu saillant (graine 31) lit « plat » dans plusieurs familles.
- `aquilin` et `tombant` restent très proches de face.
