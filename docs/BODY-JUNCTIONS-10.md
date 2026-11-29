# Itération 10 — mains : losanges de tendons, MCP, métacarpien du pouce, coussinet palmaire, thénar, abduction du pouce

Branche `feat/hair-grammar`. Part de `BODY-JUNCTIONS-09-REMAINING.md`. Preuves visuelles : `artefacts/body-10/` (planches avant/après, `04-comparaison-ref05.png`, `rapport-verification.md`). Chaque ajout a un contrôle à trois couches (géométrie · anatomie · style) dans `src/verify/body-10.ts`, branché dans `verifyJunctions`. Cette itération ne traite QUE la main ; le reste de la liste 09 est dans `BODY-JUNCTIONS-10-REMAINING.md`.

## 1. Mesures de `references/anatomy/ref-05-mains.jpg`
Relevé **manuel** de repères sur agrandissements ×4 (aucune segmentation automatique), ≈ ±6 px sur 286, entrée `ref-05` de `measures.json`. Les deux panneaux ne sont pas à la même inclinaison (≈ 5 % d'écart entre vues) et la figure est un mannequin stylisé : on mesure des proportions, on ne juge pas une anatomie.
Retenu : losange de tendon dorsal 0,096 × 0,16 L (allongement 1,67), centré à 0,42 L du poignet, 4 par main ; thénar ≈ 0,40 L ; coussinet palmaire distal ≈ 0,20 L de haut ; largeur de paume ≈ 0,47 L (le moteur : 0,48, cohérent). **Non mesuré** : proportions des phalanges (segments de couleur ambigus), plis palmaires.

## 2. Ce qui change (`hand-detail.ts`, `hand3d.ts`)
- **Losanges** `diamond.{1-4}.{L,R}` : capuchon des extenseurs sur chaque doigt long, volume de la masse `hand-diamond`, palier 2 (comme l'enveloppe du deltoïde de l'itération 09). Écart assumé à la référence : dans `ref-05` ils sont décalés ENTRE les doigts ; ici ils sont dans le couloir de chaque doigt, rentrés à 0,9 de leur position pour rester dans la paume.
- **MCP** `mcp.{1-4}.{L,R}` : vraie articulation métacarpo-phalangienne (tête du métacarpien) au pied de chaque doigt.
- **Métacarpien du pouce** `thumb-metacarpal.{L,R}` : le pouce naît près du poignet (bande radiale de `ref-05`), plus au bord de la paume.
- **Coussinet palmaire distal** `palm-pad.{L,R}` : bande transversale au pied des doigts (0,085 L de demi-longueur, volontairement courte : plus longue, elle masquait les palmures).
- **Thénar** allongé (stations 0,05–0,5 → 0,04–0,68 de la paume) : 0,36 L mesuré sur le moteur (ref 0,40).
- **Pouce** : le signe de l'abduction était inversé, le pouce se repliait en travers de la paume (visible sur les planches « avant »). Corrigé : ≈ 29° d'écart à l'index, y compris au repos.
- **Noms** : `knuckle.k.1/2` étaient étiquetés MCP et IP proximale alors qu'ils sont à l'IP proximale et distale (noms seuls corrigés).

## 3. Contrôles (`hand.*`, 8 par main)
Géométrie : `diamonds-placed` (écart transversal ≤ 0,6 rayon du doigt, niveau 0,42 L ± 0,06 ; mesuré 0,05–0,55), `diamonds-inside-palm` (bord latéral ≤ 1,00 de la demi-largeur de paume ; pire cas 0,94), `thumb-metacarpal-attached`.
Anatomie : `diamond-aspect` (1,4–2,2), `thenar-length` (0,30–0,45 L), `thumb-abduction` (15–75°, bout du pouce plus loin de l'axe du majeur que sa base : il ne se replie pas).
Style (main et avant-bras L seuls, `src/verify/hand-render.ts`) : `diamonds-visible` (≥ 120 px ; observé 251–311 sur 6 archétypes) et `palm-pad-visible` (≥ 150 px ; observé 309–487 sur 13).
Négatifs dans `tests/body-10.test.ts` (33 tests) : losanges décalés, sans métacarpien, trop larges, thénar raccourci, pouce parallèle à l'index, sans coussinet, losange qui déborde de la paume.

## 4. Défauts trouvés en chemin
- **Débordement** : la 1re version des losanges dépassait de 2,4 unités de la silhouette (dents au bord de la main) et changeait le cadrage du rendu, ce qui faussait la comparaison pixel à pixel (200 000 px annoncés). Corrigé (rentrés) ; le contrôle géométrique `diamonds-inside-palm` le détecte désormais.
- **Contrôle de l'itération 09 non probant** : `junction.sty.hand-webs-visible` donnait 466 px, mais seulement parce que le pouce replié en travers de la paume ajoutait de la surface. Avec le pouce écarté : 76–159 px. Il est maintenant mesuré en **pose ouverte** (paume puis dos) : seuil ≥ 110 px, observé 229–428 sur 13 archétypes (main L seule).
- **Coût** : mes contrôles rendaient la figure entière à 900 px (≈ 5 s par rendu) et provoquaient 6 dépassements de délai de 30 s dans les tests de jonction. `hand-render.ts` rend la seule main L, deux grains invisibles fixent le cadrage (sans eux, retirer un volume décalait les bornes d'une fraction de pixel : ≈ 13 000 px de faux positif). ≈ 1,3 s par archétype au lieu de plus de 25 s. Contrepartie : la main n'est plus masquée par le corps ; les seuils sont re-mesurés avec cette procédure.

## 5. Régénérés
`tests/fixtures/figure-golden.json` : seules les empreintes `svg` et `body` changent (`lit` et `cast` identiques). Tests du corps : 8 fichiers, 159 tests réussis ; `figure-layers` 9/9. La suite complète du dépôt n'a PAS été lancée.
