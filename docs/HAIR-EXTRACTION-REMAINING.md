# Moteur capillaire — ce qui reste à faire, par composant (passe 19)

Ce document dit **honnêtement** ce que la passe 19 n'a pas fait. Rien ici n'est un oubli silencieux. Méthode : `HAIR-EXTRACTION-METHOD.md` ; verdicts : `HAIR-EXTRACTION-VERDICTS*.md`.

## Fait en passe 19 (rappel court)
Registre explicite et idempotent + inventaire (`HAIR-REPR-INIT.md`) · cache de transformation vitest (`HAIR-PERF-PASS19.md`) · couche `structure/` : états de certitude, quaternions, mesures de trait,
pose et profondeur déduites, régions/groupes, graphe typé, vérificateur, mémoïsation · 53 tests (11 + 10 + 32) · artefacts `artefacts/hair-engine-pass19/`.

## Structure (`src/hair-grammar/structure/`)
| Manque | Pourquoi | Piste |
|---|---|---|
| Chignon, queue, tresses non classés en régions | exige la topologie de la silhouette (masses qui se détachent du crâne) | segmenter la masse en composantes ; une composante hors crâne reliée par un col = chignon/queue |
| Implantation (naissance des cheveux) inconnue | les traits ne dessinent pas la lisière peau/cheveu | la déduire des masses pleines et des bandes iso-ton sur le front et les tempes |
| « Tête » et « queue » d'une mèche non distinguées de racine / pointe | pas de mesure de renflement initial | profil de largeur : pic proche d'un bout = tête |
| Compression / étirement | exige un état de repos | non obtenable d'une vue ; à lier à la génération |
| Bilatéral mèche à mèche | seulement régions ↔ régions | appariement par miroir de l'axe déduit, 3/4 : côté lointain comprimé |
| Ordre d'occlusion toujours inconnu | rubans déjà fusionnés : les jonctions en T ont disparu | lire l'ordre sur le raster à l'extraction (une mèche continue, l'autre interrompue) |
| Repère local de mèche (Bishop) non construit | aucune donnée à y porter (épaisseur, torsion inconnues) | à ajouter quand une source de torsion existera (LockSpec) |
| Teinte (couleur) non extraite | on ne mesure que du gris | extraire la teinte pixel par pixel dans `references/hair/*.jpg` ; séparer albédo / lumière |
| Fibres (niveau 5) : nombre et finesse inconnus | un ruban est plus large que ses fibres | zoom sur le raster, texture locale |
| Profondeur pour 55–75 % des mèches inconnue | retombée libre hors de la coque | contraintes de continuité (mèche reliée à une mèche posée) ; coque élargie par région |
| Tangage et roulis de la référence inconnus | une vue unique | hypothèse nulle conservée et nommée |
| Lacet de ref-02 au bord de la recherche (−75°) | profil quasi pur | élargir la plage et contrôler avec la silhouette du nez |
| Perspective | tout le moteur est orthographique | hors périmètre |

## Pont extraction → génération (demande initiale : « hybrid / procédural »)
| Manque | État |
|---|---|
| `hybrid.ts` : `rootKnown: false`, `depthKnown: false` en littéraux | **inchangé**. La structure déduit maintenant racine et profondeur (avec confiance) ; l'adaptateur `structure → LockSpec` qui les transmet n'est pas écrit |
| Mèches procédurales non décrites par la structure | `LockSpec` n'a pas d'état « donné » (ni observé, ni déduit) : à ajouter pour adapter une coiffure procédurale à la même structure |
| Représentation procédurale limitée à `hairlock` dans le contrat commun | inchangé |
| Le rendu principal ne consomme pas la structure | inchangé : `structure/` est volontairement hors de `src/index.ts` (poids, frontière des systèmes) |
| Occlusion des rubans convertis (profondeur inconnue) | **mieux nommée** (`occlusion-order` toujours inconnu, profondeur par intervalle), **pas corrigée** |
| Géométrie 2D / 3D non unifiée ; deux systèmes de rotation | un système est ajouté (quaternions, équivalent à `head.project` à 1e-9) ; **aucun** moteur existant n'a été migré dessus |
| Mesures artistiques non universelles | le vérificateur réutilise les bornes G/A/S existantes ; la couche **style** échoue pour `ref-h14` (rapport longueur/largeur 2,12 < 3, profil sans `styleLimits`) — non corrigé, exception nommée dans le test |

## Nouvelles familles de coiffures (demande initiale)
> **Mise à jour passe 23** : couche de **descripteurs** (30 axes observé/déduit/inconnu, modèle de famille, vérification dans cet espace) et famille paramétrique « couronne bouclée » ; voir `HAIR-DESCRIPTORS.md`, `HAIR-FAMILY-GAPS.md`, reste : `HAIR-DESCRIPTORS-REMAINING.md`.
> **Mise à jour passe 20** : deux familles faites (43 touffes jumelles, 06 carré retroussé), voir `HAIR-PASS20.md` ; refus et restes : `HAIR-PASS20-REMAINING.md`. Le paragraphe ci-dessous décrit l'état de la passe 19.

**Non faites (en passe 19).** Cette passe a construit la méthode et la compréhension structurelle (le protocole devient la méthode permanente), pas de nouvelle coiffure. Candidates, à extraire avec la méthode,
après vérification de ce que `references/hair` contient déjà de non exploité : (1) lister les images non couvertes par `ALL_BUILTIN` ; (2) extraire les rubans pixel par pixel ; (3) `structureOf` + `verifyStructure` ;
(4) restitution et artefacts « tête entière ». Les 14 profils existants couvrent : swept, undercut, pompadour, boucles, chignons, tresses, afro, frange.

## Performance (demande initiale : « sous-ensemble en 10 min, caches ultra agressifs »)
Voir `HAIR-PERF-PASS19.md`. Reste : mémoïsation sur disque des rendus de `head-turntable` (le coût est la rastérisation, pas la transformation), partage de rendus entre fichiers de test.

## Artefacts
`artefacts/hair-engine-pass19/structure/` : régions, certitude, relations (14 références), rotations de la tête entière (4 feuilles). Manque : comparaison **moteur principal** avant / après (le rendu n'a pas changé).
