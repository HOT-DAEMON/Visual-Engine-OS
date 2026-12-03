# Vérification du rendu restitué — géométrie, anatomie, style (passe 15)

Code : `src/hair-grammar/repr/render-verify.ts` (`verifyRestitution`). Tests : `tests/hair-render-verify.test.ts` (54). Preuves : `artefacts/hair-board-rows/03-verification-rendu-11x4.png` et `.json`, zones en surimpression sur `02-...png`.
Distincte de `repr/verify.ts` (qui contrôle la référence dans SON repère) : ici on contrôle ce qui est PEINT dans la tête du moteur, au lacet ajusté (`fitYaw`), avec le même chemin que le rendu (`restituteGroup`, `layers: 'ribbons'` = défaut du schéma).

## Trois couches
| Couche | Contrôles | Seuil |
|---|---|---|
| Géométrie | tout fini ; points dans le cadre (±1,25 W, −1,6…+1,6 H) ; unité de référence posée / hauteur de tête ∈ [0,6 ; 1,4] ; cheveux sur œil proche, œil lointain (si le profil le protège), nez, bouche ; miettes flottantes | 0 ; 0 ; ; 0,05 (comme `iso-verify`) ; 0,03 |
| Anatomie | les cinq contrôles de `verifyRibbonAnatomy` (volume au-dessus du crâne, débord, largeur, frange, mèches latérales) ÉVALUÉS AVEC LES REPÈRES DE LA TÊTE DU MOTEUR (sommet du crâne, contour lointain posé, nez, menton, inverse de la similitude) ; part du bas du visage couverte | bornes du profil ± 0,10 H (`ANATOMY_TOL`) ; 0,40 |
| Style | plus long bord rectiligne (taches rectangulaires) ; trait médian / H ; niveaux de ton lisibles ; ordre de la palette encre ≤ ombre ≤ reflet ; rubans invisibles | 0,22 H ; [0,002 ; 0,06] ; ≥ 3 ; ordre ; ≤ 2 % |

Réutilisé, pas recopié : `verifyRibbonAnatomy`, `ISO_LIMITS.hairInProtect`, `rasterize`, `refMapFromFace`, `fitYaw`, `contourGap`, `restituteGroup`, `posedFace`.
Zones de traits : œil proche = boîte `protect` du profil posée telle quelle (l'origine de la similitude EST l'œil du moteur) ; œil lointain / nez / bouche = taille de la zone du profil, centrée sur le trait du MOTEUR. Nez : de mi-chemin yeux → pointe jusqu'à la base (le haut du dos du nez peut passer sous une frange).
Hors du lacet de la référence : `restituted = false`, repli procédural, rien à contrôler (et `measures.restituted = 0`, pas un vert silencieux).

## Résultats (12 références × 4 graines, aucun seuil assoupli après coup)
33 des 48 cas verts (passe 16 : h09, couche `bands`, 4/4 verts) ; les 15 cas en échec (16 contrôles) sont TOUS stables et listés dans le test (`KNOWN`) : toute apparition ou disparition casse le test.
- Frange sur le nez du moteur : ref-01 (4/4), ref-05 (4/4), ref-10 (graine 321). Cause : proportions de tête (voir `HAIR-BOARD-ROWS.md` §4).
- Bord rectiligne long : ref-04 (4/4), ref-12 (graines 7 et 42) : bords de coupe de la cellule.
- Cheveux sur l'œil lointain : ref-04 (graine 321).
- Le contrôle de bord rectiligne ne voit PAS les taches de ton à bord plat de 09 (0,09-0,14 H, sous le seuil) : limite connue, voir `HAIR-BOARD-ROWS.md` §4.

## Contrôles négatifs (dans les tests)
Masse rectangulaire injectée → bord rectiligne vu ; ruban épais sur l'œil proche → géométrie ; ruban très haut → volume au-dessus du crâne ; lacet nul → repli, pas de verdict ; palette teintée (cheveux blonds) → ordre conservé.

## Ce que ça ne prouve pas
Des garde-fous mesurés, pas un jugement de beauté : la revue visuelle humaine des `artefacts/` reste nécessaire. Seuils de style (0,22 H, [0,002 ; 0,06]) posés sur les 44 mesures, pas sur un corpus indépendant.

## Passe 18 : références de face
`verifyRestitution` sait vérifier une référence `anchor.pose === 'frontal'` (`featureBoxes(..., frontal)`) ; `tests/hair-refs-front.test.ts` fixe 4 graines × 2 réfs (08, 14) sans échec, et le repli procédural nommé de 14 (graine 7). Plage de rubans par profil : `RibbonProfile.countLimits` (défaut 40–400). Détail : `HAIR-PASS18.md`.
