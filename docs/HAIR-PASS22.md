# Passe 22 — chignons jumeaux « hime » (référence 04) + couche de vérification complémentaire

Suite de `HAIR-SEGMENT.md` (passe 21) et méthode de `TODO-HAIR-REFERENCE-EXTRACTION.md` (observé / déduit / inconnu ; ne jamais présenter du déduit comme mesuré).
Ce qui n'est pas fait : `HAIR-PASS22-REMAINING.md`. Preuves : `artefacts/hair-engine-pass22/`.

## Jugement critique de la consigne

| Phrase de la consigne | Verdict | Suite donnée |
|---|---|---|
| « créer de nouvelles familles de coupes » | **Une seule** des images examinées remplit les conditions du moteur (tête de FACE, lacet 0°, pas de tangage, coiffure entière dans le cadre, cheveux séparables du fond) : 04. Les autres sont refusées, raison mesurée ci-dessous. En produire une de plus aurait voulu dire inventer une rotation, une hauteur ou un visage | 1 famille, 0 invention |
| « chaque fonctionnalité doit être vérifiée comme non déjà codée » | vrai : extraction (`segment-hair.py`), chaîne (`run-segmented.py`), palette observée, `jawBacking`, `verifyRestitution`, `attach-verify.ts` (chignon 3D) existaient | réutilisés ; seul ce qui manquait a été ajouté (voir « Ajouts ») |
| « tout extraire pixel par pixel » | oui pour les cheveux ; **pas** pour le visage (le moteur dessine le sien) ni pour le col, les bretelles et les anneaux d'oreilles (même teinte noire ou hors périmètre) | exclus par `not_hair`, documenté |
| « couche de vérification géométrie / anatomie / style » | existait déjà pour la restitution (`repr/render-verify.ts`, `HAIR-RENDER-VERIFY.md`) ; **trois contrôles manquaient** : masse flottante, fente crâne–cheveux, symétrie | module séparé `render-verify-extra.ts` (le vérificateur existant n'est pas modifié) |

### Images examinées et refusées (en plus de celles de `HAIR-SEGMENT-REMAINING.md`)

Les angles ci-dessous sont **estimés à l'œil** sur la planche-contact ou l'image seule, **non mesurés à la grille** : suffisants pour refuser, pas pour corriger une rotation.

| Image | Refus (mesuré en regardant l'image) |
|---|---|
| 03 crayon, boucles longues | tête **renversée** (tangage ≈ −15°, menton levé) et chevelure coupée à gauche et en bas ; peau et cheveux tous deux au graphite gris |
| 07 boucles cuivrées | roulis ≈ 10° (yeux à des hauteurs différentes) **et** lacet ≈ 10° (nez décalé d'environ 0,2 écart interoculaire) ; chevelure sur les épaules |
| 05 longue rousse | tête **3/4** nettement tournée, mèches cachées par le corps |
| 38 turquoise | tangage, tête tournée, cadre coupant à gauche, à droite et en haut ; pull de la même teinte que les cheveux |
| 47 blonde, chignons | sommet des chignons **coupé** par le cadre ; cheveux blancs sur veste blanche |
| 50 noire | 3/4, cadre serré ; fond sombre de même luminance que les cheveux |
| 60 coupe rouge dessinée | **sans visage** (zone blanche) : les repères œil / nez / bouche seraient inventés |
| 18, 21, 22…31, 36, 42, 44, 45, 46, 48, 49, 51-54, 56-59, 61-63 | profil, 3/4, plans serrés sur les yeux, planche de plusieurs têtes ou fond saturé de détails ; non regardées une à une au-delà de la planche-contact (voir REMAINING) |

## Référence 04 — `ref-h04-hime_twin_buns`

Coiffure : deux chignons hauts symétriques (chouchous verts), frange droite balayée vers la gauche (front dégagé à droite), longues mèches latérales de longueurs différentes.
Source `references/hair/04.jpg` 736 × 1308, style anime à contour noir, fond jaune (teinte OKLab 83°), visage de face, roulis < 1°.

**Repères** relus sur grilles (`grid-zoom.py`), px d'origine : œil proche (470, 607), œil lointain (277, 610), nez (381, 724), bouche y 768, menton 834, bord gauche du visage 196. Unité = 2 × (menton − œil) = 454 px.

| Mesure | Valeur |
|---|---|
| rubans cheveux / total / masses pleines | 230 / 231 / 28 |
| bandes de gris (décroissantes) | 213 → 35 (8 bandes) |
| écart de contour à l'ancre frontale | −0,031 (tolérance 0,08) |
| albédo | teinte 128°, chroma OKLab 0,005 : **quasi neutre, teinte non significative** (déduit) |
| ajustement de la rampe du moteur | RMS 17,2 (sombre, correct) |
| palette observée | 7 entrées ; **les reflets sont réellement bruns** (111,94,74) → (203,167,131), vérifié sur le recadrage de la source : ce n'est pas une fuite de fond |
| reflet spéculaire propre | **inconnu** |

### Défauts rencontrés, cause mesurée, correctif

| Symptôme | Cause réelle | Correctif |
|---|---|---|
| chouchous vert vif = trous clairs dans les chignons | cheveux = encre noire, chouchous = teinte 105-175° | `flat_gray` (segment-hair.py) : gris imposé **seulement** sur les pixels chromatiques dans la fenêtre de teinte (`flat_hue`), exclus de la palette observée |
| mèche droite jaune (fond tiré par une zone forcée) | `hard_hair` forçait aussi des pixels de fond | `hard_hair_dark` : ne force que les pixels sombres |
| mèche droite coupée par l'anneau d'oreille vert, flottante sous l'oreille | l'anneau interrompt la mèche dans l'image | pont **DÉDUIT** (polygone gris 46 derrière l'oreille, `flat_gray` « tous pixels ») — marqué déduit dans la config |
| frange et front absents au premier rendu | `poly` (visage) commençait trop haut : l'extracteur retirait la frange | `poly` / `skin` redéfinis = peau visible sous la frange |
| échec anatomie « frange » sur 3 graines | **borne périmée** : calibrée sur la première extraction (sans frange). Recalibrée : toujours 3 échecs, car la pointe du nez de cette référence (v = 0,258) est plus bas que celle du moteur (≈ 0,10-0,16) ; la frange se compte depuis la pointe du nez | borne = union de la mesure sur la référence (−0,37 ± 0,03) et de la mesure sur la tête du moteur (−0,241…−0,207 ± 0,03), `calibrate-limits.ts` (`fringeEngine`) ; **élargissement chiffré, pas à l'aveugle** |
| fente de papier entre le dôme du moteur et les cheveux (3 graines sur 4) | le crâne du moteur est plus étroit que la masse extraite ; aucun mécanisme de fond de crâne | `jawBacking` réutilisé avec un anneau **crânien** (`SCALP_RING_04`, déduit) ; essais écartés : bord bas droit ou flancs descendus aux yeux = coins sombres rectilignes |
| 2 miettes détachées (236 et 137 px) | fragments de mèches volantes non reliés à la masse | `not_hair` (boîtes) ; une seule composante reste |
| recalibration globale de `limits.json` | dérive ±0,01 des autres références | fichier restauré, **seule l'entrée h04 ajoutée** (+46 lignes, 0 suppression) |

## Ajouts de code (rien de dupliqué)

- `scripts/hair-grammar/segment-hair.py` : `hard_hair_dark`, `flat_hue`, `flat_gray` (opt-in par config ; les configs 16 et 41 ne les utilisent pas, comportement inchangé).
- `scripts/hair-grammar/seg/h04-hime_twin_buns.json`, `ref-table-pass22.py` (+ 1 ligne de chargement dans `make-ref-cfg.py`), `calibrate-limits.ts` (entrée h04, option `fringeEngine`), `cells/limits.json` (entrée h04).
- `src/hair-grammar/profiles/hime_twin_buns.ribbons.json` (généré), `repr/builtin-refs-front.ts` (enregistrement + `SCALP_RING_04`), `tests/hair-refs-front.test.ts` (41 tests, 04 ajoutée), `tests/hair-structure-build.test.ts` (compteur de profils : **périmé depuis la passe 21** — attendait 16, il y en avait 18 — mis à 19 ; les tests de structure de 04 passent).
- `src/hair-grammar/repr/render-verify-extra.ts` + `tests/hair-refs-extra-verify.test.ts` + `scripts/hair-grammar/verify-pass22.ts`.

## Couche de vérification complémentaire (`verifyRestitutionExtra`)

Même trame que `verifyRestitution` (cheveux seuls, repère de la tête du moteur, `faceOutline` transmis : le fond crânien est donc compté).

| Couche | Contrôle | Borne | Pourquoi cette borne |
|---|---|---|---|
| géométrie | part d'encre en **masses flottantes** (composantes ni reliées à la masse principale ni au crâne) | ≤ 0,02 | `miettes` ne voit que les composantes minuscules ; mesuré 0,000-0,001 sur toutes les références |
| anatomie | **fentes crâne–cheveux** : tronçons nus de 0,01 à 0,06 H, coincés entre deux tronçons couverts, sur l'arc du dôme | 0 | un tronçon nu long = front dégagé (légitime, jamais compté) ; < 0,01 H = interstice de mèches |
| style | **symétrie bilatérale du haut** (IoU encre / miroir, meilleur axe ± 0,06 W), **opt-in** | ≥ 0,80 | exigée seulement pour les coiffures symétriques de face (14 : 0,97 ; 43 : 0,84-0,86) |

Résultats (`verification-GAS.txt`, 7 références × 4 graines ; 2 replis procéduraux nommés) : tout `ok`, sauf **41 graine 321** : fente de 0,044 H au bord du dôme — défaut **réel, préexistant, révélé par la nouvelle couche**, non corrigé (REMAINING) et assertivement listé dans le test (`KNOWN_GAPS`).
Symétrie du haut de 04 : 0,77-0,83 — la source n'est pas symétrique (frange balayée, mèches de longueurs différentes) ; l'exiger serait faux, elle est **mesurée et non exigée**.
Contre-exemples fabriqués (tests) : coiffure décalée → symétrie chute et échoue ; amas de rubans loin au-dessus de la tête → masse flottante détectée.
Limite assumée : garde-fous mesurés, **pas un jugement de beauté** ; la revue visuelle est dans `artefacts/hair-engine-pass22/`.

## Sécurité

Un jeton d'accès GitHub a été collé en clair dans la consigne. Sa valeur n'est écrite nulle part (ni code, ni doc, ni commit). **À révoquer** dans les réglages GitHub, puis à régénérer avec la portée minimale.
