# Méthode d'extraction des cheveux à partir des références

> **Statut : méthode de travail permanente.** Elle découle de `docs/TODO-HAIR-REFERENCE-EXTRACTION.md` (le protocole, non modifié) après
> examen critique phrase par phrase (`HAIR-EXTRACTION-VERDICTS.md`). Toute nouvelle coiffure tirée de `references/hair` suit ces règles.
> Code : `src/hair-grammar/structure/`. Tests : `tests/hair-structure-*.test.ts`. Preuves visuelles : `artefacts/hair-engine-pass19/structure/`.

## Les neuf règles

1. **Hiérarchie à cinq niveaux, jamais de mèche isolée.** Coiffure › région › groupe › mèche › brins/fibres. Chaque mèche porte `parents = [groupe, région, coiffure]` ;
   le vérificateur refuse un groupe orphelin, une mèche dans deux groupes, une chaîne de parents incohérente, un cycle de parents.
2. **Trois choses sont conservées, séparées.** (a) le visible : le `RibbonProfile` extrait n'est jamais copié ni modifié, une mèche pointe vers son trait source
   (`source.ribbon`) ; (b) la structure qui l'explique : hiérarchie, relations, états ; (c) les paramètres modifiables : une `Xform` (translation, quaternion, pivot) par niveau,
   **identité par défaut** — l'extraction ne l'écrit jamais, c'est une commande de génération.
3. **Trois états de certitude sur chaque propriété** (`structure/state.ts`), définis pour être vérifiables par machine :
   `observed` = fonction déterministe des mesures visibles, sans hypothèse sur le caché (confiance 1) ; `deduced` = repose sur **au moins une hypothèse nommée**,
   confiance plafonnée à 0,95 ; `unknown` = aucune valeur, seulement la **raison**. Chaque valeur dit son `space` : `image` ou `volume`.
   **Une référence est une vue unique : rien dans `volume` n'est observable** (code `observed-volume`).
4. **La 3D se déduit, avec ses hypothèses, ou reste inconnue.** Pose de la référence : lacet ajusté sur la distance œil proche → contour lointain avec la tête par défaut ; tangage et roulis
   inconnus (assumés nuls, dit dans la propriété). Profondeur d'un trait : rayon caméra → coque du crâne gonflée du **décollement inconnu, borné** à [0,01 ; 0,12] H ; on garde l'incertitude
   (`spread`), on ne choisit pas une valeur. Un trait dont moins de 80 % des points touchent la coque (retombée libre) n'a **pas** de profondeur : `unknown`.
5. **Trois repères, rotations par quaternions.** Repère de tête (3D, x droite, y bas, z avant, unité = hauteur de tête) ; repère local de mèche ; repère caméra (`projectPose`, orthographique).
   Une pose conserve l'**angle demandé** (`requested`, `wrapped`, `turns`) à côté du quaternion : −360° et +360° restent distincts, mais donnent la même rotation, sans singularité d'Euler.
   Une séquence multi-tours interpole l'angle déroulé, jamais `slerp(q(0°), q(360°))` (identité).
6. **Quatre systèmes séparés, vérifié par un test d'imports.** Extraction (profils `cells/*.json`) · Reconstruction (`structure/`) · Génération (`lock.ts`, `LockSpec`) · Rendu (`paint.ts`, `render-fast.ts`…).
   `structure/` n'importe ni rendu, ni peinture, ni moteur de visage, ni représentations chargées ; `src/index.ts` n'embarque pas `structure/`.
7. **Les relations forment un graphe typé**, pas une liste de voisins. Voisin ≠ parent : un parent direct n'est déduit que si la **racine** d'une mèche touche le **corps** d'une plus longue.
   Un croisement enregistre `overlap` (observé) et `occlusion-order` (**toujours inconnu** : aucun ordre de recouvrement n'est lisible dans une vue unique).
8. **Chaque extraction est vérifiée** (`structure/verify.ts`) : honnêteté (codes `observed-volume`, `deduced-no-assumption`, `confidence-cap`, `unknown-no-reason`, `root-without-direction`,
   `volume-hit`, `array-length`, `non-finite`), hiérarchie, arêtes, conservation (mèches + écartés = rubans ; parts d'encre des régions = 1) **et** cohérence géométrique / anatomique / style du
   profil source par `verifyRibbonGeometry / Anatomy / Style` (réutilisés, aucun seuil dupliqué).
9. **Mémoïsation.** `buildStructure(id, profil, ancre)` est mémoïsée (`WeakMap` sur le profil, clé secondaire = ancre) : construction mesurée ≤ 46 ms par profil, une seule fois par processus.

## Procédure pour une nouvelle référence

1. Extraire le profil (`scripts/hair-grammar/cells/*.json`, repère de tête : origine = iris proche, unité = hauteur de tête) — **vérifier d'abord** ce que `restitute`, `observe*.ts` et les profils font déjà.
2. Déclarer la représentation (`repr/builtin*.ts`) avec son ancre (`eye`, `pose`) ; `ensureBuiltinRepresentations()` (voir `HAIR-REPR-INIT.md`) la charge de façon explicite.
3. `structureOf(rep)` puis `verifyStructure(S, profil)` : **zéro** incident ; les trois couches G/A/S vertes (exception documentée : `HAIR-EXTRACTION-REMAINING.md`).
4. Lire `artefacts-pass19.ts` sur la référence : régions plausibles ? sens racine → pointe plausible ? silhouette déduite cohérente avec le visage ? Sinon corriger **la méthode**, pas la valeur.
5. Une propriété qu'on ne sait pas obtenir reste `unknown` **avec sa raison**, et entre dans `HAIR-EXTRACTION-REMAINING.md`.

## Calibrations mesurées (jamais supposées)

| Constat | Mesure | Conséquence |
|---|---|---|
| L'ordre des points d'un ruban n'est pas racine → pointe | gris croissant / décroissant : 42 / 33 (ref-02), 160 / 155 (h14) | le sens se **déduit**, il n'est pas lu dans l'ordre |
| Effilement et gradient de gris concordent | 85 % sur 1 314 traits avec gris ; 97 % sur 782 à effilement net | confiance 0,9 si concordance, 0,65 / 0,55 si un seul indice, inconnu si contradiction |
| Traits effilés d'un côté (rapport ≥ 1,4) | 47 % des traits (ref 19) | seuil `TH.taperRatio` |
| Tolérance de bout partagé | p25 des écarts 0,002–0,003 H | `TH.endpoint` = 0,008 H (1 px de cellule) |
| Structure des 14 profils | 2 010 mèches, 460 traits écartés (visage / œil), 62 254 propriétés : 23 295 observées, 15 641 déduites, 23 318 inconnues | l'inconnu pèse autant que l'observé : c'est la réalité d'une vue unique |
