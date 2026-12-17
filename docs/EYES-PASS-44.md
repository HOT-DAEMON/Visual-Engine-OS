# Yeux — passe 44 (2026-12-17)

Deux chantiers, tous deux mesurés avant d'être corrigés. Aucun moteur ni fichier nouveau dans `src/` : on règle l'existant.

## 1. Cils — un seul pigment pour les deux rangées (06 × 07 × génération)

**Constat (rendu, tête de la graine 12, gros plan).** Des cils du haut gris `#909194` poussaient au-dessus de cils du bas noirs. Cause lue dans le code, puis mesurée :

- `applyEyeAxes` (`src/generation/random-axes.ts`) ne donnait `lashColor` (dérivé du sourcil) qu'aux cils du haut ; le bas gardait le noir de la paupière ou celui de la famille de cils.
- `random-eye.ts` (`lashHasOwnColor`) tirait une teinte propre pour le haut seulement : 3 yeux de galerie sur 400 (olive, vert, sarcelle) avaient un bas noir.

**Mesure (artefacts `mesure-cils-avant|apres.json`, visages 1 à 200 = 400 yeux, ΔL* CIE entre l'encre du haut et celle du bas).**

| | médiane | p90 | max | au-dessus de 20 |
|---|---|---|---|---|
| avant | 16,6 | 44,7 | 65,9 | 178 |
| après | 0 | 0 | 0 | 0 |

**Correction.** Les deux rangées portent le même matériau (`applyEyeAxes`, `random-eye.ts`). L'ordre de consommation du PRNG de `random-eye.ts` est inchangé : seuls 16 yeux de galerie sur 400 changent de spécification (ceux qui ont un pigment propre) ; l'opacité, la brillance et la variation du bas sont conservées. Diff structurel avant / après sur 8 visages : seules des couleurs hex du groupe de cils du bas changent (24 remplacements, géométrie identique) ; 8 empreintes de `tests/face-variety.test.ts` recalées.

**Vérification.** `lash-rows-same-pigment` (`src/verify/eye-lashes.ts`, couche anatomie, avertissement) : ΔL* haut / bas ≤ 20. La borne est **interprétée** : aucune référence ne sépare les deux rangées ; elle est posée sous les écarts mesurés (14 à 66) et au-dessus de la variation naturelle (bas un peu plus clair que le haut). Contrôle sur les 400 yeux de galerie et 30 visages : 0 avertissement.

**Preuves.** `tests/eye-pass44.test.ts` : égalité des couleurs dominantes, géométrie des cils inchangée (même `eyeLashSet`), défauts injectés (gris sur noir, bas hérité d'une paupière noire), pixels (la ligne médiane des cils du bas est claire si leur matériau est clair, sombre sinon), galeries. Artefacts : `cils-avant-apres.png`, `tete-*-avant-apres.png`.

**Limites.** À l'échelle de la tête entière le changement est à peine visible (cils du bas très fins) ; il se voit en gros plan. Des cils du bas gris sur peau ressortent moins qu'avant : c'est la conséquence voulue d'un pigment unique. Le trait de paupière reste noir sous des cils clairs (choix de style, non tranché).

## 2. Iris × pupille — les largeurs radiales suivent aussi (`iris.pupilFollow`)

La passe 43 déplaçait la position des bandes d'iris avec le bord de la pupille, pas leur largeur. `followScale` (`src/geometry/eye/pupil-follow.ts`) donne la pente locale de `followRho` : 1 + k · ((1 − maintenant) / (1 − repos) − 1). Elle étire `arcs.width` (bornes 0,01–0,2) et `embers.spread` (0,02–0,5). Les tailles d'objets (étoiles, braises) restent celles de l'objet. Sans suivi ou sans mouvement de pupille : même objet (octet pour octet).

**Vérifications** (`src/verify/eye-pupil-follow43.ts`) : `pupil-follow-width-stretched` (géométrie : la largeur effective vaut la largeur brute × pente, bornes comprises) et `pupil-follow-band-outside-pupil` (anatomie : une bande qui était hors de la pupille au repos n'y entre pas ; bandes plafonnées par le schéma non évaluées).

**Preuve en pixels** (`tests/eye-pass44.test.ts`, anneau d'arcs blancs sur iris noir, pupille de repos 0,3, profil radial moyen sur 24 directions, cœur du trait à 80 % du maximum). À centre d'anneau identique (suivi complet contre position seule), le rapport des largeurs mesurées vaut 0,73 pour une pente de 0,81 (pupille dilatée) et 1,31 pour 1,19 (contractée) : même sens, écart < 0,2. La mesure exagère un peu la pente (halo doux de l'anneau) ; elle prouve le sens et l'ordre de grandeur, pas la valeur exacte. Artefact : `arcs-largeur-planche.png`.

## Tests rejoués

72 fichiers d'yeux, `random-face`, `random-face-extended`, `regression-visual`, `face-variety`, `gallery-assets`, `lash-engine`, `liner-lashes` : verts. `tests/eye-pass44.test.ts` : 22 tests verts. Seul échec : `first-eye` de `engine.test.ts`, identique sur la base (attendu `0ac56029…`, reçu `4537d30a…`). Non rejoués : cheveux, corps, nez, oreilles, crâne, cou.

## Reste (voir `EYES-REMAINING.md`)

Style du trait de paupière sous cils clairs ; contraste des cils du bas gris sur peau ; cœur d'`ice-star` et bord de `fire-halo` (passe 43) ; grain de sclère par zone. Hors yeux, à leurs auteurs : `body-12` / `body-13`, reflet cel `hair-lock.ts:114`.

## Reproduire

`npx tsx scripts/artefacts-eyes-pass44.ts <avant|apres> artefacts/eyes-pass44` (« avant » depuis un `git worktree` du commit précédent) puis `python3 scripts/eye-refs/compare_pass44.py artefacts/eyes-pass44`.
