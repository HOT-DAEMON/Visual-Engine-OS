# Passe 21 — extracteur par segmentation de teinte (références 16 et 41)

Suite de `HAIR-PASS20-REMAINING.md` (« Extraction de face — segmentation : bloque 32, 16, 13, 33, 55, 41 ») et méthode de `TODO-HAIR-REFERENCE-EXTRACTION.md`.
Ce qui n'est pas fait : `HAIR-SEGMENT-REMAINING.md`. Preuves : `artefacts/hair-engine-pass21/`.

## Jugement critique de la consigne « débloque d'un coup 32, 16, 13, 33, 55 et 41 »

La phrase est **fausse pour trois des six** : un extracteur de teinte règle le *fond*, pas la *pose* ni le *cadrage*.

| Image | Verdict mesuré en regardant l'image | Décision |
|---|---|---|
| 16 boucles blondes, fond noir | de face, cheveux clairs ≠ peau sombre ≠ fond noir : exactement le cas visé | **faite** |
| 41 locks, fond ornemental | de face, tête entière, cheveux sombres sur arche crème / gris-violet | **faite** (bas des tresses tronqué, voir REMAINING) |
| 32 pixie blond | visage **3/4** : à lacet 0° il faudrait inventer la rotation (déjà refusé en passe 20 pour 19) | refusée |
| 33 | **3/4**, chevelure coupée par le cadre | refusée |
| 13 afro bleu | cheveux **coupés** à gauche et en haut, peau bleue de teinte proche des cheveux | refusée (recadrage inconnu = hauteur inventée) |
| 55 | cheveux **coupés** par le cadre (haut, côtés), longues mèches sur le buste | refusée |

Le moteur ne restitue qu'à lacet 0° : la segmentation n'y change rien. Seules 2 images sur 6 étaient réellement bloquées par le fond.

## Chaîne (nouvelle) `run-segmented.py <id>`

1. `segment-hair.py` — `seg/<id>.json` (graines polygonales cheveux / peau / fond / autre, zone, `not_hair`), lues **sur grille** (`grid-zoom.py`, jamais à l'œil).
   - espace **OKLab** ; un mélange gaussien (sklearn) par classe appris sur les graines ; a priori spatiaux durs ; auto-entraînement ;
   - nettoyage : composante principale, trous comblés si le fond+peau y est improbable (reflets clairs des mèches, `hole_max_px` 1500) ;
   - **matting** fermé (pymatting, repli guidé) pour l'alpha ; gris hard-seuillé à α > 0,5 (pas de mélange avec le papier) ;
   - tons → gris d'extraction [18, 215] par étirement de percentiles → les outils historiques (`analyze-cell.py`, `trace-bands.py`) tournent **sans changement de contrat** sur ce gris (cheveux sur papier 255).
2. `make-ref-cfg.py --only` (table `ref-table-segmented.py`, 1 ligne de chargement) → `analyze-cell.py` → `trace-bands.py` → `attach-palette.py`.
3. `calibrate-limits.ts` (cellules `h16`, `h41` ajoutées) → `cells/limits.json` : **seules** ces deux entrées ont été ajoutées (diff vérifiée, +92 lignes, 0 suppression).
4. Enregistrement dans `repr/builtin-refs-front.ts` (`faithfulRepresentation(..., FRONTAL)`).

## Mesures

| | 16 `ref-h16-blond_curl_crown` | 41 `ref-h41-braided_locks_center` |
|---|---|---|
| source | `16.jpg` 736 × 1308 | `41.jpg` 563 × 715 |
| rubans cheveux / tons / bandes | 70 / 6 / 8 | 45 / 6 / 8 |
| gris des bandes | 212 → 33 | 214 → 33 |
| albédo déduit (teinte, chroma OKLab) | 64,9° / 0,049 (blond) | 333° / 0,017 (quasi noir) |
| reflet spéculaire | **inconnu** (jamais inventé) | inconnu |
| ajustement de la rampe du moteur | RMS 34,6 (saturé : noir → blanc) | RMS 9,9 |
| palette observée (`colors: 'observed'`) | oui : ombre (114,90,66), lumière (254,249,185) | oui, optionnelle |
| coupe | couronne et bord gauche coupés par l'image | coupée à y = 480 (début du col noir) |

**Lecture honnête du RMS 34,6** : la rampe du moteur (`resolveAppearance`, ombre/lumière autour d'une teinte de base) est *structurellement* incapable de
représenter une coiffure bi-tonale ombre brune / lumière jaune citron. L'ajustement le prouve (ombre et lumière saturent) ; il est gardé comme mesure,
pas comme palette. Pour 41 (cheveux sombres, ton unique) la rampe du moteur suffit.

## Couleur : états observé / déduit / inconnu

- **observé** : bandes de gris → couleurs de remplissage plat (variance locale < 60, LUT gris → couleur, 9 entrées par profil) ;
- **déduit** : teinte d'albédo (invariance sur les tons moyens, reflets et encre écartés) ;
- **inconnu** : couleur propre d'un reflet (non séparable de l'éclairage de la référence).

Nouveau : `HairReference.colors: 'engine' | 'observed'` (schéma, **optionnel**), `RibbonProfile.observedPalette`, `observedPalette(P)` (`restitute.ts`, interpolation
en lumière linéaire, constante hors bornes). Défaut = `engine` : chemin de rendu inchangé (le test vérifie que le rendu par défaut est stable et diffère du rendu `observed` ; la comparaison octet à octet avec l'état d'avant la passe n'a **pas** été faite).
La palette observée **n'est pas recolorable** : choisir `observed` revient à renoncer à la couleur du paramètre `hair.color`.

## Défauts trouvés en route (tous traités, aucun maquillé)

| Symptôme | Cause réelle (mesurée) | Correctif |
|---|---|---|
| liseré crème autour de toute la chevelure 16 | pas la matting, pas le flou : l'arête dure 77 → 255 est étalée par `INTER_AREA` puis Lanczos (lobes négatifs) dans `trace-bands.py` ; couches 0-5 en escalier sur ~1,7 px | option `masked_blur` : rééchantillonnage **normalisé par le masque** (réduction + suréchantillonnage), flou normalisé, niveau « dehors » = t + 0,5 |
| escalier de pixels sur le bord (41) | masque binaire à la résolution de cellule | `edge_sigma` : couverture gaussienne lissée, arête à demi-couverture |
| bord rectiligne en bas des locks (41) | coupe horizontale à `cut_y` | `hair_cut_polys` en dents de scie (pointes de mèches) — **et** `make-ref-cfg.py` ne transmettait pas `hair_cut_polys` (corrigé) |
| polygone du visage retaillant la silhouette (41) | le gris est déjà papier hors cheveux | option `trace_ignore_face` |
| anneau `jawBacking` (41) | bande noire dure qui cache les oreilles | **essayé puis retiré** |
| 3 graines sur 4 : bord rectiligne 0,22–0,25 H (41) | vraie mèche pendante verticale à < 1 px près (source : x = 480-482 sur 50 px) | tolérance **par représentation** `straightEdgeMax` = 0,27 (défaut global 0,22 inchangé) |
| blond rendu saumon par le moteur | dérive de teinte des ombres (`deriveShadow`), propre au moteur, présente aussi pour 43 | **non touchée** (moteur partagé) ; palette observée optionnelle |

## Vérification de rendu (géométrie / anatomie / style)

`scripts/hair-grammar/verify-pass21.ts` → `artefacts/hair-engine-pass21/verification-GAS.txt` : 4 graines × 2 références, tout `ok true`
(16 graine 7 : repli procédural nommé, écart de contour 0,105 > tolérance — jamais de restitution déformée).
Les tests `tests/hair-refs-front.test.ts` passent (36) ; ils couvrent les 6 références de face et la palette observée.
