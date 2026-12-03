# Moteur capillaire — reste à faire après la passe 17, par composant

Bilan chiffré de la vitesse : `HAIR-PERF-PASS17.md`. Complète `HAIR-PASS16-REMAINING.md` et `HAIR-REPR-REMAINING.md`. Statuts : FAIT · PARTIEL · NON FAIT (raison). Rien n'est « fait » sans preuve (`artefacts/hair-pass17/`).

## h09 (chignon tressé, crayon)
- Texture écrasée sur couleurs sombres : FAIT. `hairPalette` étire les tons moyens des cheveux sombres (`restitute.ts`, `DARK_FROM` 90, `DARK_RANGE` 55, `DARK_MIN_SPREAD` 80, `DARK_GAMMA` 0,85). Palette IDENTIQUE au bit près dès la luminance de base 90 (`#8a5a2b` et plus clair, 8 couleurs testées) ; modifiée seulement pour noirs et bruns foncés. Effet de bord : le noir pur `#0a0a0a` prend un reflet bleu-nuit (la « lumière » dérivée du noir est bleutée). Acceptable en anime, NON ajusté.
- Pointe de tresse sculptée : FAIT. Le cadre d'extraction va jusqu'au bord de l'image (`crop` 120,0,736,952) ; les deux pans obliques sont supprimés. La tresse mesure maintenant ≈ 1,4 H sous l'œil. NON FAIT : la référence est elle-même coupée par le bas de l'image, donc la tresse finit par une coupe plate (bord d'image), pas par une vraie pointe. Une pointe naturelle demande une continuation procédurale (hybride).
- Exclusion `hair_cut_polys` : t-shirt, tresses avant sur l'épaule, pendants. Ces pièces (tresses avant gauche et centrale, médaille) sont HORS périmètre : le moteur n'a ni épaule ni buste. Polygones appliqués aux rubans (`analyze-cell.py`) ET aux bandes (`trace-bands.py`), pour que les deux restent cohérents.
- Côté gauche de la mèche lointaine, bord intérieur rectiligne (coupe au polygone de visage) : NON corrigé. Essai d'un flanc « mou » (seul le clair est retiré) : la mèche se désagrège (ses gris moyens sont pris pour du clair) ; annulé. Piste : segmenter peau/cheveux par teinte et position, pas par seuil de gris.
- Espace entre le visage du moteur et la masse sombre derrière l'oreille : NON corrigé (le moteur ne dessine ni oreille ni cou à cet endroit).
- Rendu par défaut (rubans) médiocre pour ce crayon : il faut `layers: 'bands'`. NON FAIT : choix automatique selon le profil.

## Vérification de rendu
- Cadre de contrôle ADAPTATIF (`render-verify.ts`) : l'ancien cadre tant que tout y tient (autres références inchangées, vérifié), élargi aux points qui dépassent, borne de sanité ±4 W × ±4 H. Sans cela, la tresse longue sortait du cadre (3 points).
- h09 : contrôles verts sur 4 graines (321, 7, 42, 1000) après exclusion des pendants.
- Manque (inchangé) : style artistique comparé à la référence (texture), densité d'encre, symétrie anatomique de l'oreille.

## Extraction
- 08, 03, 14 (de face, pas de contour lointain pour `fitYaw`), 12 (croquis non mesuré), 33 et 55 (tresses sur fond sombre, segmentation) : NON extraites cette passe. 33 et 55 ne sont pas sur fond noir uniforme (tons moyens peau/cheveux proches) : un simple seuil ne suffit pas.
- Familles procédurales nouvelles : NON FAIT, pour la même raison qu'en passe 16 (le peintre `HairGeometry` est plus grossier que la restitution fidèle).

## Tons / moteur principal (inchangés)
- Liseré gris clair cellule 09 (tousled_top_knot) : NON retouché cette passe. `renderHair` incomplet, 2D plat sans rotation, ref-02 à −75° : NON FAIT.

## Sécurité
Le jeton GitHub collé dans la conversation est exposé : à RÉVOQUER. Utilisé seulement comme identifiant temporaire ; écrit dans aucun fichier, remote ou mémoire.

> Mise à jour passe 18 : 08 et 14 sont extraites ; 12 essayée puis retirée ; 03, 33, 55, h09 et le moteur principal restent : voir `HAIR-PASS18-REMAINING.md`.
