# Passe 38 — dissection du TODO d'extraction (`TODO-HAIR-REFERENCE-EXTRACTION.md`)

Le TODO est la **méthode de travail** de l'extraction. Ici : chaque idée, son état **vérifié dans le code** (grep des exports avant toute implémentation), et un regard critique. « Fait » = existe et testé ; « partiel » = existe mais limité ; « manquant » = pas de code.

| § | Idée du TODO | État dans le dépôt | Critique / décision passe 38 |
|---|---|---|---|
| 1 | Hiérarchie à 5 niveaux (coiffure, région, groupe, mèche, brin) | **Fait** : `structure/types.ts` (`HairStyle`, `Region` : fringe/crown/temple/ear-nape/halo/fall, `Group`, `Strand`, `Surface`) | Rien à refaire. Les familles de **génération** (sleek/bob/wavy) ne passent pas encore par ce graphe : elles ont leurs propres `LockSpec`. Écart d'architecture, pas de bug |
| 1 | « une mèche appartient à un groupe, une région, une coiffure » | **Fait** : `Strand.parents: [groupe, région, coiffure]` | Les mèches enfants de la passe 38 (`fall.ts`) sont des `Lock` du moteur de rendu, **pas** des `Strand` : non branchées au graphe (REMAINING §3) |
| 2 | Visible / structure explicative / paramètres régénérables | **Partiel** : extraction → `structure/`, régénération → `LockSpec`/`SleekSpec` | Le pont est `repr/hybrid.ts`, qui dit lui-même racine et profondeur **inconnues** (`rootKnown:false`) |
| 3A | Identité, parent direct, racine, pointe, longueur réelle/projetée | **Fait** (`Strand.id…length`) | — |
| 3B | Courbe centrale, contours, largeur **locale**, courbure, torsion, section, volume | **Fait** (`width: Prop<number[]>`, `taper`, `curvature`, `torsion`, `volume`) | Largeur jamais scalaire : respecté aussi par les mèches enfants (profil `uPeak:0.22, rootK:0.5`) |
| 3C | Matière, couleur racine/milieu/pointe, reflets, séparer intrinsèque / éclairage | **Partiel** : `descriptors/` (`color`, `material`, `measure-strands`) ; `strand/material.ts` (`tonal`) | **Critique appliquée** : le « creux derrière le reflet » était une propriété de l'éclairage d'une référence (reflet transversal, réf. 60) transformée en règle de matière. Confusion exacte que le TODO met en garde. Corrigé (`withTrough`) |
| 3D | Graphe de relations typées (parent, voisin, occlusion, continuité, bilatéral…) | **Fait** : `structure/relations.ts` (`EdgeKind`) | Voisin ≠ parent : respecté par les types |
| 4 | 3 repères (tête / mèche / caméra), translations + rotations, −360..+360 | **Fait** : `structure/quat.ts` (`poseOf`, `turnsOf` conserve l'angle demandé, `xChain`, `projectPose`) ; `docs/ROTATION-*.md` | **Non testé sur les familles sleek/bob** à yaw ≠ 0 : les rideaux de génération sont 2D de face. Non fait (REMAINING §3) |
| 4 | « une rotation ne doit pas tourner une image » | **Partiel** : `structure/volume.ts` (`projectVolume`) projette des échantillons 3D déduits | Vaut pour les mèches **extraites**, pas pour les familles générées |
| 5 | Observé / déduit / inconnu | **Fait** : `structure/state.ts` (`Prop<T> = Known<T> | Unknown`) | Les descripteurs de la passe 38 (`glide`, `split`, `spread`, `drop`, `childW`, `two`) sont tous **DÉDUITS** (plages posées par critique de l'image), **aucun observé** : dit dans `spec.ts` et ici. Honnêteté > apparence de mesure |
| 6.1 | Moteur d'extraction | **Fait/partiel** : `observe*.ts`, `descriptors/measure-*.ts` | Une seule réf. (60) a des mesures chiffrées complètes (`measures-ref60.json`) ; 06 lue à l'œil cette passe |
| 6.2 | Reconstruction hiérarchie + racines + 3D avec confiance | **Partiel** : `structure/build.ts`, `volume.ts` | Racines **déduites** (coque) ; direction racine→pointe non lisible dans une silhouette |
| 6.3 | Génération paramétrique | **Fait** : sleek, bob, wavy, hime, buns, puff, braid | **Manquants** : pixie, ébouriffé ; hime/buns/puff n'ont pas migré vers `finish`/`smooth` |
| 6.4 | Rendu (masses, rubans, mèches, fibres, lumières, occlusions) | **Fait** : `strand/`, `paint*.ts`, `occlusion*.ts` | Le rendu cel reste « mécanique » ; progrès partiels passe 38 (modelé), pas de fibres ni de profondeur ambiante |

## Phrases de consigne utilisateur — verdict
| Consigne | Verdict |
|---|---|
| « Descripteurs au lieu de calques » | Respecté : tout est champ optionnel de spec, aucun calque figé ; l'ancien calque reste pour le rejeu fidèle |
| « Extraire pixel par pixel » | **Non fait cette passe** pour de nouvelles réfs : aucune nouvelle mesure ; seules 06 (à l'œil) et 60 (mesures existantes) servent. Pas d'invention |
| « Vérifier que ce n'est pas déjà codé » | Fait : `structure/`, `repr/`, `descriptors/`, `quat.ts` existaient ; **rien** de cela n'a été recodé |
| « Pixie, ébouriffé, nouvelles familles » | Non faits : critique — sans nouvelle mesure de référence, ces familles seraient des devinettes ; mieux vaut d'abord fermer les défauts visibles des familles existantes |
| « Couche de vérification géométrique / anatomique / style » | Faite (`verify38.ts`) ; **portée limitée** aux apports 38 + contrôles existants |
| « Rendu mécanique, manque de profondeur » | **Partiellement** traité (modelé, bords) ; profondeur (ombre portée, AO, mèches en strates) **non traitée** |
