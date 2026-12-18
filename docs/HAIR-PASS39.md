# Passe 39 — rugosité mesurée (sleek, carré) : ce qui a été fait

Branche `feat/hair-grammar`. Continue la passe 38 (`HAIR-PASS38-*.md`). Mesure : `HAIR-PASS39-MEASURE.md` ; reste à faire : `HAIR-PASS39-REMAINING.md`. Preuves : `artefacts/hair-pass39/`.

## Principe (conforme à `TODO-HAIR-REFERENCE-EXTRACTION.md`)
Des **descripteurs**, pas des calques. Un bloc `p39: RoughSpec` OPTIONNEL dans `SleekSpec`, tiré d'un flux de PRNG NEUF (`seed × 6007 + 2999`) : sans `p39`, les graines rejouent octet pour octet (vérifié par les empreintes de la passe 37, qui retirent `p39`). Les ondulés n'en ont pas (`wavy/spec.ts` le retire).
Chaque plage de `ROUGH_RANGES` (`sleek/rough.ts`) porte sa provenance : **observé** (valeur mesurée × facteur déclaré) ou **déduit**.

## Lacunes de la passe 38 → état

| Lacune | Ce qui a été fait | Statut |
|---|---|---|
| Reflet de calotte = arc trop régulier | `cap` : 3 à 6 paquets (`groupEnvelope`), largeur modulée (cv obs. 0,69), gain par mèche (cv obs. 0,40), ondulation de la bande (`wobble`), couverture 0,5-0,78. Mesuré sur la sortie : 20-55 morceaux, cv de gain 0,04-0,21 | amélioré, visible sur `01`, `03`, `04` ; la plage de gain est plus étroite que l'observée |
| Frange en dents de scie | `fringe` : profondeur de fente à queue lourde (`slitTail`), `SLIT_CAL = 0,6`, écart entre paquets réduit (`GAP39 = 0,75`, calibré). Profondeur max hors raie : médiane 0,041 H (réf. 60 : 0,049), contre 0,079 H avant | amélioré ; **reste une denture régulière de petites pointes rouges** (cf. REMAINING §1) |
| Haut des rideaux longs à bords droits | `edge` : `swayOuter` déplace le bord EXTÉRIEUR (bord intérieur = dégagement du visage inchangé), amplitude 0,35-0,7 × A06 (déduite). Valide par construction : anneau simple à 1,0 et 1,04, sinon amplitude réduite (×0,55, ×0,25), sinon mèche d'origine | **faible** : peu visible sur les rendus (`02`, `04`) ; non démontré sur « carré 7 vertical 60 % » |
| Pas d'ombre portée ni de strates | `depth` : `castOnto` (déjà codé pour les ondulés) activé pour sleek/carré via `p39.depth.cast` ; plan (`plane`) du modelé ; ombre de la frange SUR LA PEAU (`skin-cast.ts`, 2 couches découpées à l'ouverture du visage, profil observé sur 35/06) | peau : visible sur cheveux clairs ; **strates entre mèches : quasi invisibles** sur cheveux sombres |
| Descripteurs déduits, non mesurés | Nouvelle extraction pixel par pixel (`scripts/hair-grammar/measure-pass39.py` → `measures-pass39.json`) sur 60 et 06 ; deux méthodes ÉCARTÉES et documentées | partiel : n = 9 fentes sur UNE image |
| Pixie, ébouriffé, hime/chignons/puff, rotation de tête | **non faits** : deux nouvelles familles seraient des inventions sans références mesurées | voir REMAINING |

## Découverte critique (contredit un choix ancien)
Sur la réf. 60, la frange est un **bord franc presque plat** avec quelques fentes étroites à profondeur à queue lourde (médiane ~0,016 H, max 0,049, cv ~0,9). Le moteur y transférait la pointe effilée de mèches fines isolées (queue 0,07-0,22 H) : dents de 0,06-0,18 H, toutes semblables. La passe 39 corrige la profondeur ; la FORME (pointe vs bout franc) demande une géométrie de bout franc (REMAINING §1).

## Couche de vérification (`sleek/verify39.ts`, branchée dans `verifySleek`)
Sur la SORTIE, en espace de descripteurs : plages de `p39` ; fentes (`slitStats`, même méthode que la mesure : n ≥ 4, profondeur max ≤ 0,1 H hors raie, cv ≥ 0,18, espacement non équidistant) ; reflet (≥ 4 morceaux, cv de gain ≥ 0,03) ; ombre sur la peau découpée à l'ouverture et simple. Bornes = extrêmes mesurés sur 120-200 graines (`scripts/hair-grammar/measure-pass39-bounds.ts`) ± marge.
Assouplissements assumés : la borne d'alignement du reflet passe à 0,34 avec `p39` (max mesuré 0,273 ; l'ondulation est voulue), et la borne de queue porte sur la valeur NOMINALE `bangTail` (la queue de chaque mèche est volontairement à queue lourde).
Défaut connu inchangé : graine 86 (reflet désaligné, déjà présent avant).

## Tests
`tests/hair-pass39.test.ts` (10 tests : plages, rejeu, fentes, reflet, bord valide, ombre, vérificateur qui mord, 60 graines sleek + carré sans défaut). Helpers de rejeu des passes 32, 36, 37, 38 et `hair-cast`/`hair-bob` : ils retirent `p39` (nouveau champ par défaut). 19 fichiers de test liés au sleek passent (320 tests) ; la suite `tests/hair-*` complète (99 fichiers) n'a pas été menée à terme en un seul passage (> 10 min) ; 35 fichiers ont été vus verts avant interruption.
