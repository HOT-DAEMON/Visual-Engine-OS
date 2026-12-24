# Nez volumétrique : état de `TODO-NOSE-RENFORCEMENT-2.md`, point par point

« Fait » = présent et vérifié sur le nez volumétrique (opt-in). L'ancien nez par défaut n'a pas changé.
Mis à jour le 21 déc. (cassure sous la pointe et seuil narinaire : `NOSE-VOLUME-BREAK.md` ; plis sous deux éclairages : `NOSE-VOLUME-LIGHTS.md` ; cœur d'ombre : `NOSE-VOLUME-SHADOW.md`, vérification des vues : `NOSE-VOLUME-VIEWS.md` ; rebord alaire : `NOSE-VOLUME-RIM-DIAG.md`, plafond de la remontée : `NOSE-VOLUME-RIM-CAP.md` ; défauts de rendu et contour : `NOSE-VOLUME-RENDER.md` ; lumière et matière : `NOSE-VOLUME-LIGHT.md` ; vérification : `NOSE-VOLUME-LIGHT-VERIFY.md`).

## §2.1 Cavités : fait
Profondeur, paroi interne, ouverture géométrique, transition de lèvre, séparation, cloison, relation à la columelle.
Passe du 16 déc. : profondeur par narine réglable (`volume.depthSkew`, elle n'approfondit qu'une narine ; 1,6 % de pixels en gros plan, voir `NOSE-VOLUME-ANATOMY.md`).
Passe du 22 déc. : la profondeur de narine plafonne désormais à 1,6 demi-hauteur d'aile (gain 1,2), sinon le crus latéral la rendait illisible (`NOSE-ANATOMY.md` §4).
Reste : la cloison est la matière entre les cavités, sans relief propre ; la cloison membraneuse (sillon entre les deux crus médiaux) est seulement suggérée par `columella.crura`.

## §2.2 Columelle : partiel
Fait : largeur (géométrie 2D), projection (`columella.drop`, `hang`), courbe, pieds, raccord aux ailes, déviation, vues de dessous et de profil.
Passe du 16 déc. : épaisseur de profil **réglable** (`volume.columella.thickness`, 4 à 5 % en gros plan). Courbure de profil = `morph.columella.drop` (une courbure séparée a été essayée et retirée : doublon).
Passe du 22 déc. : la columelle est faite de **deux crus médiaux** (`columella.crura`, 1,5 % en vue de dessous) qui pendent sous le plancher (`columella.relief`, 3,1 %) ; leur contour de profil sert à mesurer le creux sous la pointe. Dans le rendu stylisé de dessous la columelle se lit à peine (l'aplat d'ombre la noie).
Reste : asymétrie propre hors `septum`. Des pieds de columelle inégaux ont été essayés le 18 déc. puis **retirés** : 2 % de pixels en gros plan, indiscernable à l'œil.

## §2.3 Cartilages et tissus : partiel
Fait : lobule et dômes, ailes, pyramide, jonction os-cartilage (ressaut), peau comme épaisseur.
Passe du 18 déc. : la largeur des **os propres** et celle des **cartilages latéraux supérieurs** se règlent séparément (`volume.vault.bone` 0,34 %, `.cartilage` 1,19 % en gros plan : l'os est faible).
Passe du 22 déc. : **crus latéral** individualisé (`lateralCrus` : largeur, position céphalique, asymétrie), **septum dorsal** avec levier propre (`volume.septalDorsum`, 1,5 %, discret), **tissus fibro-graisseux** (`fat.supratip`, `fat.alarLobule`), **épaisseur de peau par région** (`skinRegions`), dômes inégaux (`domeSkew`) : voir `NOSE-ANATOMY.md`.
Reste : os, cartilages et septum dorsal restent un seul champ de distance (seuls des morceaux de cartilage sont individualisés) ; cartilages accessoires absents (aucun effet visible possible : non faits) ;
pas de champs de tissus séparés (anatomie → os → cartilage → tissu → peau) : seuls le crus, la columelle et la graisse ont leur pièce.

## §2.4 Asymétrie : partiel
Fait : hauteur, projection, largeur des ailes ; taille et angle de chaque narine.
Passe du 16 déc. : l'arc alaire suit l'asymétrie par côté ; règles vérifiées sur 14 familles (294 combinaisons asymétriques, `NOSE-VOLUME-CAMPAIGN.md`).
Passe du 18 déc. : rétraction d'**un seul rebord alaire**, indépendante de l'asymétrie (`volume.alarRim`, 2,1 % en gros plan, prouvée sur fin).
Passe du 18 déc. (2) : **preuve visuelle sur plusieurs familles faite** pour `alarRim` (14 familles, 2,4 à 3,5 % en gros plan, discret) et `morph.alae.asymmetry` (11 familles, 9 à 10,7 %, net) ; **invisibles en tête entière** (0,21 à 0,26 %). Voir `NOSE-VOLUME-ASYMMETRY.md`.
Passe du 18 déc. (3) : le contour en dents de scie de `alarRim` est **diagnostiqué, non corrigé** (`NOSE-VOLUME-RIM-DIAG.md`) : paroi alaire trop mince à ±1, présente sur plusieurs familles ; trois essais de correction négatifs ou partiels ; la colonne « silhouette 0,00 % » des preuves ci-dessus **ne prouvait rien** (elle compare le fond blanc de la tête entière).
Passe du 19 déc. : **mesure de contour propre au nez faite** (`scripts/nose-volume/contour-nez.ts`, masque du nez) : `alarRim` ne change **pas** le contour de face (0,0 % sur 14 familles), le change à 30° à −1 (jusqu'à 15,1 %) et de dessous (jusqu'à 25,8 %) ; epate : 0,0 % partout ; `alae.asymmetry` change le contour de façon nette, de face aussi. Voir `NOSE-VOLUME-RENDER.md` §4.
Passe du 19 déc. (2) : **plafond de la remontée du rebord** (`RIM_LIFT_MAX` = 0,68 demi-hauteur d'aile depuis le 22 déc. (0,8 avant : le crus latéral épaississait le toit de la narine) , part de rétraction seulement ; `alarRim = 0` inchangé) : couronne du bifide, encoche du tombant et tache du charnu nettoyées, aucune règle en échec sur 14 familles × (−1, 0, +1), mais levier plus faible (effet en gros plan 1,2 à 3,0 % au lieu de 2,4 à 3,5 % ; contour de dessous à +1 nul sur tombant et charnu). **Arbitrage à toi** ; aucun critère d'épaisseur de paroi n'a séparé le défaut (voir `NOSE-VOLUME-RIM-CAP.md`).
Reste : forme du contour alaire par côté hors rebord ; contour de dessous de `alarRim` à rejouer avec la forme finale du plafond ; `morph.alae.asymmetry` sur charnu, epate, fin et `depthSkew` sur 13 familles non rendus.

## §2.5 Petites morphologies : partiel
Fait : loi d'adaptation (contour renforcé et trait sur les petites pointes, relief et dômes sur les grandes).
Passe du 18 déc. : le **reflet** de pointe suit `tip.point` (losange / rectangle) et `tip.cleft` (un reflet par dôme) : 1,5 à 2,2 % de pixels en gros plan.
Reste : `tip.point` et `tip.cleft` restent invisibles à la taille d'une tête entière (0,03 à 0,04 %).

## §2.6 et Lot 5 Rotation : partiel
Fait : lacet × tangage × roulis sur 14 familles.
Reste : autres graines, balayage fin, mesure de l'asymétrie en rotation, occultation mesurée, plusieurs morphologies de crâne.

## §3 et Lot 1 Défauts connus : partiel
| Défaut | État |
|---|---|
| 9 cas extrêmes hors règles 3D | **fermés** sur les deux nez `sculpted` (`NOSE-AILES.md`) ; **fermés aussi sur le volume** (18 déc.) |
| 7 % de cas extrêmes rejetés par `verifyFace` | non traité |
| Projection qui dépasse le canon du crâne | à arbitrer par toi |
| `dorsum.deviation` et `nostrils.visibility` non tirés par la grammaire | non traité (le volume déduit la visibilité de `tip.rotation`) |
| Familles proches de face (droit, grec, aquilin, busqué, tombant) | non traité, non mesuré |
| Croisements de la silhouette `veil` | à arbitrer : toute correction change les anciens rendus |
| `dorsum.curvature` n'agit que sur le profil ; plancher de longueur 0,17 | non traité |
| `nostrils.opening` discret | creusé dans le volume (1,1 %) ; inchangé ailleurs |
| Limites du volume à l'amplitude `extreme` (pointe, profil, contour) | **fermées** (18 déc.) : 70 têtes `extreme` (graines 15 à 19) sans échec ; les graines 14, 20 et 21 ne sont pas relancées |
| Pied de la pyramide plus large que la silhouette 2D (wide/9 epate : 1,1757 pour 1,15) | **fermé** (18 déc.) : chaque flanc s'arrête au bord externe de l'aile ; ferme aussi devie/5 (1,162) |
| Morceau détaché avec `skin` faible (extreme/16 ensellure, `skin` 0,33) | **fermé** (18 déc.) : fragment enfoui retiré (`dropBuried`) |

## Passe du 19 déc. (3) : transitions, ombres, vues
| Consigne | État |
|---|---|
| Transition ailes / pointe / cloison plus précise | **partielle** (21 déc., opt-in, `NOSE-VOLUME-BREAK.md`) : cassure sous la pointe `volume.infratip` (nette en profil, 4 à 5 % de pixels en gros plan, 0,0 % en tête entière) et seuil narinaire `volume.sill` (discret, 1 à 3 %) ; leviers à 0 par défaut (conflit avec `vol.nose.shards`, §6 du doc). Cloison et pli lobule-aile **non faits**. Avant : **non résolue** : pli alaire creusé essayé et **retiré** (1 à 3 % de pixels, point noir à forte profondeur) ; la **lecture** du sillon progresse : dans l'ombre (plis lus 0,00 → 0,72 à 1,00) et, le 20 déc., **sous toute lumière** (`volume.material.crease`, `NOSE-VOLUME-LIGHTS.md`). Reste : cassure sous la pointe, seuil narinaire, pli lobule-aile (`NOSE-VOLUME-SHADOW.md` §5) |
| Ombres trop uniformes | **fait en gros plan, modeste** : `volume.material.core` (2 à 9 % de pixels, 0 % au-delà de 40 niveaux, 0,04 à 0,09 % en tête entière) |
| Cohérence des volumes entre vues | **fait** : règle `vol.nose.view-coherence`, 13 familles sur 14 la ratent sans cœur, toutes la passent avec |
| Anatomie contre simples effets de lumière | **fait en gros plan** (20 déc.) : plis lus sous deux éclairages (14 familles : plis éclairés lus 0,08 à 0,31 → 1,00), l'ombre bouge toujours ; 4 règles et test de défaut injecté ; **imperceptible en tête entière** (0,0 à 0,1 %). Voir `NOSE-VOLUME-LIGHTS.md` |
Non fait : seconde moitié du banc sur graines autres que 102, `soft` et `cel3` calibrés (`crease` en `soft` jamais regardé), campagne 14 × graines des nouvelles règles (dont les quatre de `NOSE-VOLUME-LIGHTS.md`), suite complète du dépôt, `epate` (3 tons).

## §4 et Lot 4 Matières
| Point demandé | État |
|---|---|
| Ombre structurée (cœur) | **fait** (`volume.material.core`, voir `NOSE-VOLUME-SHADOW.md`) |
| Rugosité par région | **partiel** : pointe et ailes (`volume.material.roughness`), visibles en gros plan seulement (0,06 % et 0,10 %) ; arête retirée (0 %) |
| Textures différentes, microreliefs | non fait (la règle « pas de points aléatoires » est maintenue) |
| Brillance, reflets suivant la courbure | **fait** : pointe (forme suivant `tip.point`, fendue = deux reflets), ailes |
| Rebond de lumière dans l'ombre | **fait** (`volume.material.bounce`, 3,2 %) |
| Transitions peau-cartilage | partiel (congés liés à `skin`) |
| Translucidité | **essayée et retirée** : aucune paroi assez mince pour changer de ton |
| Ombres de contact et de cavité | fait |
| Matières selon le style graphique | partiel : bords élargis en style `soft`, **non évalué visuellement** ; style cel seul vérifié |

## Lot 3 Richesse : partiel
Passe du 22 déc. : asymétrie indépendante du crus (`lateralCrus.asymmetry`, 3,2 %), des dômes (`domeSkew`, 11,0 %) et de la peau par région ; pas de nouvelle courbure dorsale ni de nouvelle famille de pointe.
Reste : courbures dorsales plus riches, combinaisons complexes, configuration indépendante plus poussée de la pointe, des ailes et de la base.
`alae.thickness` était orphelin dans le volume (0 % d'effet) : câblé, avec `alae.attachment`, prouvé en gros plan (2 à 3 %, `NOSE-VOLUME-ANATOMY.md`). `alae.flare` agit par la crête (2,9 à 3,7 % des voxels de surface).
Reste : ces leviers sont imperceptibles à l'échelle de la tête entière (< 0,15 %).

## §7 et Lot 6 Validation : en grande partie à faire
| Campagne demandée | Réalisé |
|---|---|
| 14 familles | 14 |
| 1 000 graines par amplitude, 3 amplitudes | 7 graines × 14 familles par amplitude (98), 3 amplitudes ; **18 déc. : 168 têtes relancées** (natural 70, extreme 70, wide asym 28), 0 échec |
| 300 combinaisons asymétriques | 294 (0 échec en `natural`, 1 en `wide`, 9 en `extreme`) |
| 48 identités de tête | non fait |
| 7 vues et angles intermédiaires | faits au pas de 15° |
| Régression de tous les nez existants | tests du nez volumétrique et 8 fichiers voisins (95 tests) ; suite complète non lancée |
| Trous du rendu (têtes vues à travers le nez) | **règle `vol.nose.render-holes` + test de défaut injecté** (19 déc.) ; 14 familles × 5 graines × 5 vues : 1 trou ; amplitudes `wide` / `extreme` non rejouées |
| Comparaison aux planches de référence | non fait |
| Jugement esthétique | **le tien** |

## Limites visuelles connues
- **Peaux foncées** : le nez est presque noir (ton d'ombre du modèle de lumière partagé, déjà ainsi avant). Non traité, à arbitrer. Mesuré le 18 déc. : ombre ÷ peau = 0,52 (claire) → 0,15 (graine 4) → 0,10 ; la joue dans l'ombre l'est aussi ; ce n'est pas un artefact du banc (`shadowTint` nul). Voir `NOSE-VOLUME-ASYMMETRY.md`.
- À l'échelle de la tête entière les gains de cette passe sont discrets (nez plus net, ombre portée plus compacte) ; l'essentiel se lit en gros plan.
- Une miette sombre résiduelle subsiste à la racine de certains nez vus de dessous (sliver du flanc).
- Les éclats de ton vus de dessous n'ont pas diminué (0,069 pour droit, comme avant) ; la propreté des aplats est seulement maintenue.
- `cast-whole` a une borne 2× plus lâche que la première (voir `NOSE-VOLUME-LIGHT-VERIFY.md`).
- Le reflet d'aile est à peine perceptible (0,10 %).
- Le style `soft` n'a pas été regardé.
- Défauts du rendu éclairé relevés sans levier, **relus le 19 déc.** (`NOSE-VOLUME-RENDER.md`) : la « tache blanche » du tombant n'est **pas** du fond visible (peau éclairée du flanc de la columelle, jugement de style à toi) ; la pointe sombre du retroussé est une forme d'ombrage, pas une ombre portée (origine de la découpe non isolée). Un seul vrai trou de rendu sur 350 vues (devie, graine 200, 30°/25°, 3 px en ombre).
- Les leviers d'anatomie ne se lisent qu'en gros plan (`crease` : 0,0 à 0,1 % en tête entière).
- `crease` 0,6 : filets du raccord nez-joue presque invisibles ; fin sans planche gros plan ; autres éclairages que droite / gauche non testés.
- Le volume n'est pas le rendu par défaut, et il est ignoré avec `finish: 'veil'`.

## Passe du 22 déc. : charpente anatomique (`NOSE-ANATOMY.md`, preuves `artefacts/nez-anatomie/`)
| Consigne de la passe | État |
|---|---|
| P1 : os et cartilages individualisés, septum dorsal, columelle indépendante, tissus fibro-graisseux, peau par région, continuité | **fait pour** crus latéral et médiaux, septum dorsal (discret), graisse, peau par région ; **pas fait** : champs de tissus séparés, os individualisé |
| P2 : transitions pointe–aile, pointe–columelle, coutures, contacts | **pointe–aile faite** (puits 46,7 → 9,4 ; marche 1,13 → 0,23 sur 14 familles) ; lobule–aile : le pli reste une ligne sombre de face ; ailes–joues, columelle–septum, contacts et occultations : non traités |
| P3 : richesse morphologique | partiel : asymétries indépendantes ; **non fait** : courbures dorsales diversifiées, petites/moyennes/grandes pointes, différenciation frontale des familles proches |
| P4 : lumière et matière | **non fait** : rugosité régionale, carnations foncées, `soft` / `cel3`, conflit `shards` / `infratip` / `sill` (éclats de ton : `droit` 0,108 ≤ 0,12 mais `tombant` 0,14, 0,161 avant ; un nettoyage de régions supprimerait aussi les traits de pli) |
| P5 : génération et validation | **fait** : campagne par leviers (14 familles × 26 réglages, graines 102 et 7), couche de vérification de charpente, rendu argile. **Non fait** : audit exhaustif de consommation des paramètres ligne par ligne de la spec, graphe des relations, campagnes de grande échelle, rotation et perspective combinées avec les nouveaux leviers, régression visuelle automatique |
| Compatibilité `veil` et anciens rendus | **vérifiée** : empreintes de six rendus (`veil` et `sculpted` × droit, charnu, epate) identiques avant/après |

## Sillon alaire (24 déc. 2026)

État, limites et tâches restantes : `docs/NOSE-ALAR-SULCUS.md`.
