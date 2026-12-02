# Moteur capillaire — reste à faire après la passe 14 (représentation commune), par composant

> Mis à jour passe 16 : voir `HAIR-REFS-IMAGES.md` et `HAIR-PASS16-REMAINING.md` (trace de ton ref-03 FAITE, tons de front PARTIELS, h09 ajoutée).

Bilan : `HAIR-REPR.md`, `HAIR-REPR-CELL04.md`. Passe 15 : `HAIR-BOARD-ROWS.md` (cellules 05-12), `HAIR-RENDER-VERIFY.md`, reste à faire de cette passe : `HAIR-BOARD-ROWS-REMAINING.md`. Statuts : FAIT · PARTIEL · NON FAIT (raison). Rien n'est « fait » sans preuve.

## Représentation / fusion
- Niveau fidèle : FAIT (4 références, IoU 1,0000, écart de gris 0, empreinte stable).
- Niveau hybride : PARTIEL. Les rubans deviennent des `HairLock` 2D avec liens et provenance, contrat valide. NON FAIT : racine 3D, profondeur, trajectoire (`rootKnown`/`depthKnown` restent `false` ; il faut les INFÉRER sur la coque du crâne, avec incertitude), conversion progressive vers `LockSpec`.
- Masses pleines → mèches `mass`/`main` : FAIT (passe 15, `solidsToLocks`, liens `SolidLink`, 11 références, contrat HairLock ; ref-04 : 1 `mass`, 0 `main` seulement car ses masses sont étroites ; l'axe est de convention, le sens racine → pointe n'est pas mesuré).
- Niveau procédural adapté à d'autres vues depuis une référence : NON FAIT (dépend du point précédent).
- `proceduralRepresentation` : le type existe ; pas de génération automatique depuis des statistiques de rubans (`HAIR-GRAMMAR-STATS.md`).

## Restitution dans le moteur principal
- `renderHair` : champ de schéma + branchement FAIT ; l'assemblage de TOUTE la géométrie (`base`, calotte, limites, côtés de `HairGeometry`) reste NON FAIT : la restitution renvoie `front` seulement (`back`/`over` vides).
- La restitution est 2D plate : aucune rotation (lacet) des cheveux ; valable seulement dans le lacet mesuré (`contourTolU` 0,05). Hors lacet : repli procédural. Roulis, tangage, vent : NON validés.
- Ref-02 : lacet de 75° = limite du moteur (écart résiduel ≈ 0,04) ; masse noire lourde et artefact en forme de boucle d'oreille à gauche de la tête. NON corrigé.
- Bouts de mèches coupés par le bord de la cellule d'extraction (cheveux dépassant la cellule) : NON FAIT (recadrage / extension de cellule).
- Tache de ton près du menton sur ref-03 : FAIT (passe 16, composante de bande sans contact avec les cheveux élaguée, `tone_prune_far_px`).
- Le crâne du moteur principal diffère de celui de la référence : l'ajustement repose sur `fitYaw`, pas sur un recalage du crâne.

## Extraction
- Cellule 04 : FAIT (nouvelle famille). Cellules 05, 06, 07, 08, 09, 10, 12 : FAIT (passe 15, `HAIR-BOARD-ROWS.md`). Cellule 11 (presque de face) : NON FAIT.
- Références 28, tresses (09/33/55), queue (12), chignons (15/21/47/48) : NON mesurées pixel à pixel. Raison : fond noir ou cheveux sans contraste ; il faut une segmentation (manuelle assistée ou modèle, dépendance non acceptée sans accord).
- Bornes d'encre par profil : FAIT pour 04 et 05-12 (`isoLimits` dans le profil). NON FAIT pour la réf. 02 (0,351).
- Régénération de `tousled` ≠ profil committé : écart préexistant (le script d'origine donne la même sortie). Non corrigé, non masqué.

## Vérification
- Couche fidélité (IoU, gris, histogrammes, chemins, empreinte) + règle `rank` du contrat : FAIT, avec tests négatifs.
- Vérification du rendu dans la tête du moteur (géométrie, anatomie, style) : FAIT (passe 15, `HAIR-RENDER-VERIFY.md`) ; 15 cas sur 44 en échec, documentés.
- Ressemblance stylistique à une référence pour des coiffures NOUVELLES (non restituées) : NON FAIT.
- Tests : sous-ensemble hair + schema (70 fichiers) = 1333/1335 verts. Les 2 échecs sont les délais de 30 s PRÉEXISTANTS de `hair-engine-part` (couloir) et `hair-engine-art` (raie), voir `HAIR-PASS13-REMAINING.md` ; non liés à cette passe. Suite complète du dépôt (hors hair/schema) NON relancée (> 10 min). `tsc` : aucune erreur dans les fichiers modifiés.
- Dette préexistante : TS2307 `/tmp/orig/...` (`artefacts-figure-perf.ts`), TS6133 (`hand-shot.ts`, `artefacts-pass13.ts`) : non traitée (hors des fichiers modifiés).

## Sécurité
Le jeton GitHub collé en clair dans la conversation doit être RÉVOQUÉ. Utilisé seulement comme en-tête temporaire pour pousser ; écrit dans aucun fichier, config git ni mémoire.

Passe 17 : voir `HAIR-PASS17-REMAINING.md` (palette sombre, tresse prolongée, cadre de vérification adaptatif) et `HAIR-PERF-PASS17.md` (vitesse des tests).
