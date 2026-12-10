# Yeux — passe 37 : détecteur de fibres durci, vérification de rendu des fibres, reflet d'iris sur œil quasi fermé, `hair.highlight`

Base : `0b4e113` (passe 36). Modifie `src/verify/eye.ts` (une règle corrigée, une règle ajoutée) ; aucun changement de rendu (SVG identiques). Reste : outils de mesure et de vérification (`scripts/`), tests, artefacts.
Tests : `tests/eye-pass37.test.ts` (6), `tests/hair-highlight-consumed.test.ts` (1). Artefacts : `artefacts/eyes-pass37/` (`rapport.json`, planches 01 à 04). Outils : `scripts/artefacts-eyes-pass37.ts`, `scripts/py/compose_pass37.py`, `scripts/lib/verify-eye-fibres.ts`.

## 1. Détecteur `fibre_coherence` (EYE-04, « détecteur durci »)
Une fibre est une strie RADIALE : le passe-haut angulaire (flou de 6°) de la luminance garde le même signe sur toute sa longueur ; un ombrage ou un anneau non. Moyenne SIGNÉE le long du rayon sur des fenêtres de 0,2 ρ (reflets et pupille exclus par `exclusion`, moitié basse 15–165°) :
`radialAmp` = amplitude des stries radiales (niveaux de luminance) ; `coherence` = rapport à l'amplitude totale (0–1). Même code Python sur références et moteur (`extract_iris_atoms.py --coherence-refs` / `--png … coherence`).
| source | cohérence | amplitude |
|---|---|---|
| 10 références (`references/eyes/measures-iris-coherence.json`) | 0,673 – 0,976 (médiane 0,903) | 2,55 – 38,3 |
| 10 yeux du moteur (galerie étendue 2) | 0,82 – 0,997 | 4,9 – 16,5 |
| iris de contrôle AVEC fibres (3 graines) | 0,977 – 0,978 | 14,3 – 17,8 |
| iris de contrôle SANS fibres (plat) | 0,795 (sans objet : signal nul) | **0,205** |
La cohérence seule ne discrimine pas un signal presque nul (0,795) : c'est l'AMPLITUDE qui sépare (rapport ≥ 70 sur le contrôle).
**Ancien contre nouveau détecteur** — contrôle plat : énergie parasite / signal 2,4–3,2 % (ancien) contre 1,1–1,4 % (nouveau). Les deux séparent ce cas simple ; le gain y est d'un facteur ≈ 2.
**Cas de la passe 36** (yeux de galerie dont on retire `fibers` et `detail`, `rapport.json` › `sansFibresGalerie`, 6 yeux) : l'amplitude restante / avec fibres vaut 0,35 / **0,01** / 0,84 / **1,0** / 0,10 / 0,45 (nouveau) contre 0,49 / 0,40 / 0,78 / 1,0 / 0,51 / 0,59 (ancien). Meilleur sur 4 yeux (#0 0,49→0,35 ; #4 0,40→0,01 ; #14 0,51→0,10 ; #31 0,59→0,45), pire (#5) ou identique (#11) sur les 2 autres. Les yeux #5 et #11 gardent toute leur amplitude sans fibres déclarées : leur iris porte d'autres structures radiales (familles photo, couches). **Le détecteur n'isole donc pas les fibres de toute autre strie radiale** ; l'objectif « plus de 66 % d'énergie sans fibres » n'est atteint que sur les irises plats ou à peu de structure. ⬜ Isoler les fibres demanderait de retirer les couches une à une (non fait).

## 2. Vérification de rendu des fibres (`scripts/lib/verify-eye-fibres.ts`)
| couche | règle | seuil | sévérité |
|---|---|---|---|
| géométrie | `fibres-radial` : cohérence ≥ 0,60 | réf. min 0,673 | erreur |
| anatomie | `fibres-visible` : amplitude ≥ 1,0 | contrôle nul 0,2 ; réf. min 2,55 | erreur |
| style | `fibres-amplitude-natural` : amplitude ≤ 57,5 | 1,5 × max réf. (38,3) | avertissement |
S'applique aux irises ombrés qui déclarent des fibres (`iris.detail` ou `iris.fibers` > 0). Constantes verrouillées sur le JSON des références par test. Limite : prouve des stries radiales, pas qu'elles viennent des fibres (§ 1). Mesure ≈ 2 s par œil (rendu + Python) : outil de campagne, pas branché à `verifyEye` (qui reste sans rendu).
Moteur : 3 yeux de galerie (dont 2 à détail) passent les 3 contrôles ; têtes entières de l'artefact (graines 12, 23, 41, ombrées) : 0 échec.

## 3. `highlights-confined` : faux positif sur œil quasi fermé (corrigé) + `highlights-clipped-share` (ajouté)
**Constat** : `verifyEye` échouait (erreur) sur l'identité 447 (`eyeSource: 'extended4'`, graine 41, ouverture 0,19) : 3 reflets « étoile » ancrés à l'iris (`confine: 'iris'`, taille 0,33 de l'iris) dépassent la boîte d'une ouverture de 55 unités de haut. Préexistant (aucun changement de `src/` avant cette passe).
**Cause** : le rendu découpe tout le contenu du globe par l'ouverture (`eye.ts`, clipPath `-opening`) : un tel reflet n'est jamais dessiné hors de l'œil, il est rogné par la paupière (planche 03, graine 41). La règle de boîte (géométrie) ne s'applique qu'aux reflets du globe ; les reflets d'iris gardent le confinement de l'iris, garanti par `placeHighlights`.
**Correction** (`src/verify/eye.ts`) : les reflets `confine: 'iris'` sont exemptés de la règle de boîte ; nouveau contrôle `highlights-clipped-share` (style, avertissement) : part de la hauteur rognée par les paupières ≤ 0,5 (identité 447 : 0,655 → avertissement). ⚠ Compromis : un reflet d'iris entièrement caché par la paupière n'est plus qu'un avertissement. Les autres yeux sont inchangés (le contrôle n'existe que si quelque chose est rogné). Test : `eye-pass37` (identité 447 : boîte ok, avertissement présent, rapport ok).
Rejeu : 67 fichiers (63 `eye-*`, `random-face*`, `hair-highlight-consumed`), 928 tests verts (avant l'ajout du test 447, passé seul ensuite).

## 4. `hair.highlight` n'est pas orphelin (doute de la passe 36 levé)
La passe 36 déduisait « possible orphelin » de la taille inchangée du SVG : mauvais test (le paramètre change des couleurs de longueur fixe). Empreinte du SVG, graines 1 à 14, `highlight` 0 contre 1 : **12 rendus différents, 2 identiques** (`rapport.json` › `highlight`). Les deux graines identiques ne sont pas diagnostiquées (style sans mèches porteuses de ton, hypothèse). Garde-fou : `tests/hair-highlight-consumed.test.ts`.

## 5. Constat non corrigé : teinte de l'ombre peau / paupière
Quand `eye.appearance` est nulle (cas des visages aléatoires), les ombres de l'œil utilisent `darken(peau, 0,5)` (teinte de la peau), pas l'ombre de la peau de la tête. Écart de teinte avec l'ombre cel de la tête (`skinAppearance(...).cel().shade`), 60 graines : médiane 10,8°, p90 20,2°, max 25,3° (planche 04). Une `appearance` imposée à un œil `cel` / aplats ne change aucun pixel (la teinte `look.skin.shadow` n'y sert qu'avec ombre portée). ⬜ Pas de règle ni de correction : l'écart est modéré et la corriger sans opt-in changerait tous les rendus.

## 6. Reste à faire
Voir `EYES-REMAINING.md` § passe 37. Non traité : croissance de densité des irises « détail » (1,9 pour ≤ 1,8), isoler les fibres des autres stries radiales, décomposition du reste du biais de lumière, relief non mesuré, cohérence de teinte peau / paupière, `body-12` / `body-13`, reflet cel des mèches (cheveux), 138+ fichiers hors yeux non rejoués cette passe.
