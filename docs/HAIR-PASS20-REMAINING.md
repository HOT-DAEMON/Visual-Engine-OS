# Passe 20 — ce qui reste à faire, par composant

Rien ici n'est un oubli silencieux. Complète `HAIR-PASS20.md` ; les manques de structure et de pont extraction → génération de `HAIR-EXTRACTION-REMAINING.md` (passe 19) sont **inchangés** :
cette passe n'a touché ni `structure/`, ni `hybrid.ts`, ni le rendu principal.

## Images de `references/hair` examinées et refusées (jugement critique, pas d'exécution aveugle)

| Image | Refus | Ce qui la débloquerait |
|---|---|---|
| 15 (deux chignons, raie centrale) | tête piquée vers l'avant, front immense, **menton caché par les mains** : l'unité de profil 2 × (menton − yeux) obligerait à le deviner. Le moteur n'a ni tangage ni roulis | un tangage dans le moteur de pose, ou ne mesurer que la coiffure en lui donnant une unité indépendante du menton |
| 19 (longs ondulés, fond clair) | tête inclinée et tournée (3/4) ; ne se restitue pas à lacet 0° sans inventer la rotation | rotation 2D des masses (`ROTATION-STEP-04-HAIR-2D.md`) appliquée à une extraction 3/4 |
| 32 (pixie blond) — *passe 21 : toujours refusée (3/4), voir `HAIR-SEGMENT.md`* | cheveux **clairs sur fond rose** et visage 3/4 : l'extracteur suppose des cheveux plus sombres que le papier | extraction par différence de teinte / segmentation (voir 33, 55) |
| 16 (boucles courtes blondes) | **FAITE en passe 21** (`ref-h16-blond_curl_crown`, `HAIR-SEGMENT.md`) | — |
| 13 (afro bleu) | fond orange saturé de luminance proche des cheveux | idem |
| 33, 55 (tresses, chignons latéraux) | fond non uniforme, déjà signalé en passe 17 | vraie segmentation (matting) |
| 41 (locks longues) | **FAITE en passe 21** (`ref-h41-braided_locks_center`, bas tronqué) | — |
| 08, 03, 12 (cellules de planche) | déjà notés non extraits en passe 18 ; 03 et 12 restent à faire | recette de `HAIR-PASS18.md` |

Les images 11 à 67 restantes (planches de personnages, gros plans d'œil, profils, scènes) n'ont pas été examinées une à une : seule la planche-contact a été regardée.
Aucune d'elles n'est dite « inutilisable » ; elles sont simplement hors de cette passe.

## Par composant

| Composant | Manque | Piste |
|---|---|---|
| Extraction de face — segmentation | *passe 21 : `segment-hair.py` livré (16, 41) ; 13, 33, 55, 32 refusées pour pose / cadrage, voir `HAIR-SEGMENT.md`.* Avant : l'extracteur ne savait que « cheveux plus sombres que le papier » ; bloque 32, 16, 13, 33, 55, 41 et toute image à fond coloré | matting par différence de teinte ou modèle de segmentation open source, puis réutiliser `analyze-cell.py` sur le masque |
| 43 — bas des touffes | quelques petits fragments détachés où la coupe à la ligne de la capuche (`cut_y` 289) tronque des mèches ; la vérification les tolère (miettes < 3 %) | `hair_cut_polys` plus fin, ou fermeture morphologique ciblée sur la bande basse |
| 43 — sommet | coupé par le bord de l'image (y = 1) : la hauteur réelle des touffes est inconnue | à extrapoler explicitement et à marquer « déduit » dans `structure/`, jamais présenté comme mesuré |
| 43 — accessoires | barrettes orange gardées dans les masses en gris (la couleur n'est pas extraite) ; anneaux d'oreilles et capuche exclus | extraction de la teinte (cf. passe 19, « Teinte non extraite ») |
| 06 — anneaux d'oreilles | restent en fins cercles dans la masse latérale (non séparables par la luminance) | masque de teinte (dorés) |
| 06 — reflets | les mèches blondes sont rendues en 5 niveaux de gris puis recolorées par la couleur choisie : la teinte brun-miel dégradé de la référence n'est pas restituée | extraction de la teinte, séparation albédo / lumière |
| Repères du visage | lus à l'œil sur grille (± 5 px d'origine) | détecteur de repères adapté aux visages stylisés |
| Pose | restitution à **lacet 0° seulement** (le rendu principal ne peint rien si la tête est tournée de ≥ 1°, comportement hérité pour toutes les références de face) ; pas de tangage ni de roulis | branchement de la rotation 2D (`ROTATION-STEP-04`) sur les représentations fidèles |
| Vérification | bornes calibrées sur leur propre extraction : garde-fou contre la dérive, pas preuve de beauté | bornes universelles mesurées sur l'ensemble des 16 références |
| Tests | suite complète non rejouée (> 10 min) | cache de rendu sur disque (`HAIR-PERF-PASS19.md`) |
| Moteur principal | `renderHair` ne génère toujours pas ces coupes en procédural : seule la restitution fidèle existe (pas de « génération » à partir de la structure) | adaptateur `structure → LockSpec` (passe 19) |

## Sécurité

Un jeton GitHub a été collé en clair dans la conversation. Il n'a été écrit dans aucun fichier du dépôt. À révoquer après la session.
