# Complexion — validation

## Contrôles automatiques

- `tests/skin-chroma.test.ts` : contrat, non-régression, déterminisme, optique, identité, marques, temps, vues, vérification.
- `src/verify/skin-chroma.ts`, appliqué au champ **réellement rasterisé** (résultats : [`verification.md`](../artefacts/skin-chroma/verification.md)) :

| famille | contrôles |
|---|---|
| géométrie | aller-retour de la carte < 1 px, marques sur la surface, continuité menton-cou, relief borné |
| anatomie | muqueuses épargnées, prédilection des éphélides, tailles en mm, identité stable, sang masqué par la mélanine |
| style | pas d'écrêtage au blanc, anime simplifié, manga sans chroma, marques d'identité conservées dans chaque style |

Un contrôle réussi ne prouve pas la beauté d'un rendu : la relecture des planches reste nécessaire.

## Visibilité des paramètres

93 paramètres rendus avec puis sans, sur l'image finale : 92 visibles, 1 discret (`raisedNevus`, petit par nature), aucun sans effet.
« Visible » signifie que des pixels changent, pas que l'effet est convaincant.

## Planches

| fichier | ce qu'on y vérifie |
|---|---|
| 00 | avant / après |
| 01, 02 | carnations, sous-tons |
| 03, 04 | familles pigmentaires, vascularisation |
| 05, 06 | surface, sept cicatrices |
| 07, 08 | états, hématome et plaie dans le temps |
| 09, 10 | styles, 20 éclairages |
| 11 | gros plans |
| 12, 13 | rotation 3D, tête posée |
| 14 | sous-ton propagé au corps |

## Défauts trouvés à la relecture et corrigés

- Sous-ton global appliqué deux fois.
- Couleur de référence différente de celle réellement peinte (le dégradé d'apparence prime).
- Vitiligo violet (rapport par canal) puis lèvres roses.
- Hautes lumières écrêtées au blanc sur peau claire.
- Rayures sur les oreilles.
- Lèvres et oreilles mal détourées en tête posée.
- Couleur dépendant de l'ordre des calculs (cache trop grossier).
- Familles invisibles, cernes cachés sous l'œil, marbrures en pavage.
- Boue en camouflage, poussière en taches, gifle informe.

## Défauts connus, non corrigés

- Naevus en relief : liseré clair marqué en très gros plan, discret en portrait.
- Bandes horizontales au niveau du nez sous lumière de rebond.
- Larmes encore un peu « dessinées ».
- Effort à 60 s, froid et peur : effets subtils.
- Rougeur prune sur peau très foncée.
- Tête posée : un chevron clair près de la bouche, **présent aussi sans complexion** (moteur de bouche, non modifié).
- Manga : les yeux gardent leur couleur (utiliser `renderMode: 'ink'` pour un noir et blanc complet).

## Non-régression

- Sans `complexion`, le SVG de 15 scènes (visage, bouche ouverte, tête posée, tête 3D, corps) est identique octet pour octet à celui du commit `ce9db911`.
- Typage (`tsc --noEmit`) : 22 erreurs avant, les mêmes 22 après.

## Tests du dépôt en échec AVANT ce travail

Rejoués sur `ce9db911` : mêmes noms de tests en échec sur les deux versions.

| fichier | échecs |
|---|---:|
| `neck-engine` | 4 |
| `neck-criteria` | 3 |
| `neck-presets`, `neck-remaining` | 2 chacun |
| `neck-body-junction`, `mouth3d`, `relief-lit`, `random-face`, `random-face-extended` | 1 chacun |
| `head-turntable-neck-bell`, `-host`, `-jaw`, `-perspective` | 1 chacun |

Dont `random-face` « est déterministe et varie selon la seed » : à traiter à part, ce n'est pas la complexion.
La suite complète (412 fichiers) **n'a pas été lancée** ; seuls les tests de la peau, du cou, de la tête 3D, de la bouche, du relief,
de la génération de visage, du schéma et du SVG l'ont été.
