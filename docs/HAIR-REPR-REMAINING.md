# Moteur capillaire — reste à faire après la passe 14 (représentation commune), par composant

Bilan : `HAIR-REPR.md`, `HAIR-REPR-CELL04.md`. Statuts : FAIT · PARTIEL · NON FAIT (raison). Rien n'est « fait » sans preuve.

## Représentation / fusion
- Niveau fidèle : FAIT (4 références, IoU 1,0000, écart de gris 0, empreinte stable).
- Niveau hybride : PARTIEL. Les rubans deviennent des `HairLock` 2D avec liens et provenance, contrat valide. NON FAIT : racine 3D, profondeur, trajectoire (`rootKnown`/`depthKnown` restent `false` ; il faut les INFÉRER sur la coque du crâne, avec incertitude), conversion des masses pleines en mèches `mass`/`main` (0 sur ref-04), conversion progressive vers `LockSpec`.
- Niveau procédural adapté à d'autres vues depuis une référence : NON FAIT (dépend du point précédent).
- `proceduralRepresentation` : le type existe ; pas de génération automatique depuis des statistiques de rubans (`HAIR-GRAMMAR-STATS.md`).

## Restitution dans le moteur principal
- `renderHair` : champ de schéma + branchement FAIT ; l'assemblage de TOUTE la géométrie (`base`, calotte, limites, côtés de `HairGeometry`) reste NON FAIT : la restitution renvoie `front` seulement (`back`/`over` vides).
- La restitution est 2D plate : aucune rotation (lacet) des cheveux ; valable seulement dans le lacet mesuré (`contourTolU` 0,05). Hors lacet : repli procédural. Roulis, tangage, vent : NON validés.
- Ref-02 : lacet de 75° = limite du moteur (écart résiduel ≈ 0,04) ; masse noire lourde et artefact en forme de boucle d'oreille à gauche de la tête. NON corrigé.
- Bouts de mèches coupés par le bord de la cellule d'extraction (cheveux dépassant la cellule) : NON FAIT (recadrage / extension de cellule).
- Petite tache de ton près du menton sur le rendu ref-03 (04 et 06) : NON identifiée/corrigée (le masque de visage ne la couvre pas, elle vient d'un ruban ou d'un ton classé cheveux).
- Le crâne du moteur principal diffère de celui de la référence : l'ajustement repose sur `fitYaw`, pas sur un recalage du crâne.

## Extraction
- Cellule 04 : FAIT (nouvelle famille). Cellules 05–12 de la planche : NON FAIT (configs `cells/*.json` à écrire : crop, origine, polygone de visage, `protect`, repères).
- Références 28, tresses (09/33/55), queue (12), chignons (15/21/47/48) : NON mesurées pixel à pixel. Raison : fond noir ou cheveux sans contraste ; il faut une segmentation (manuelle assistée ou modèle, dépendance non acceptée sans accord).
- Bornes d'encre par profil (0,254 pour 04 ; 0,351 pour la réf. 02) : à porter DANS le profil plutôt que dans chaque test. NON FAIT.
- Régénération de `tousled` ≠ profil committé : écart préexistant (le script d'origine donne la même sortie). Non corrigé, non masqué.

## Vérification
- Couche fidélité (IoU, gris, histogrammes, chemins, empreinte) + règle `rank` du contrat : FAIT, avec tests négatifs.
- Ressemblance stylistique à une référence pour des coiffures NOUVELLES (non restituées) : NON FAIT.
- Tests : sous-ensemble hair + schema (70 fichiers) = 1333/1335 verts. Les 2 échecs sont les délais de 30 s PRÉEXISTANTS de `hair-engine-part` (couloir) et `hair-engine-art` (raie), voir `HAIR-PASS13-REMAINING.md` ; non liés à cette passe. Suite complète du dépôt (hors hair/schema) NON relancée (> 10 min). `tsc` : aucune erreur dans les fichiers modifiés.
- Dette préexistante : TS2307 `/tmp/orig/...` (`artefacts-figure-perf.ts`), TS6133 (`hand-shot.ts`, `artefacts-pass13.ts`) : non traitée (hors des fichiers modifiés).

## Sécurité
Le jeton GitHub collé en clair dans la conversation doit être RÉVOQUÉ. Utilisé seulement comme en-tête temporaire pour pousser ; écrit dans aucun fichier, config git ni mémoire.
