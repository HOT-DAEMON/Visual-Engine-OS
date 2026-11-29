# Moteur capillaire — passe 13 : carré recalé, pixie fidèle, lob à frange rideau, couverture latérale

Reste à faire : `HAIR-PASS13-REMAINING.md`. Suite de `HAIR-PASS12.md`. Preuves : `artefacts/hair-engine-pass13/` (tête entière à chaque fois).
Régénération : `npx tsx scripts/hair-grammar/artefacts-pass13.ts` (`VERIFY=1 ONLY_VERIFY=1` pour le verdict, long). Tests : `tests/hair-grammar-cuts-pass13.test.ts`.

## Ce qui a été fait (tout vérifié avant d'être codé : aucune de ces fonctions n'existait)
| Point de la passe 12 | Réponse | Fichiers |
|---|---|---|
| Carré trop petit vs réf. 06 | **recalé** (mesure refaite, voir ci-dessous) | `profiles/bob.ts`, `measure-cuts.py`, `render-masks.ts` |
| Pixie fidèle à la réf. 32 impossible (`anat.dome` compte le front) | **vérificateur modifié** (autorisé) : front dégagé opt-in `HairProfile.hairlineH` ; nouveau profil `PIXIE_CROP` | `dome.ts`, `grammar.ts`, `compose-verify.ts`, `repair.ts`, `repair-dome.ts`, `profiles/pixie-crop.ts` |
| Réf. 28 (lob à frange rideau) non mesurée / sans coupe | profil `LOB_WISPY` (ancres lues, voir limites) | `profiles/lob.ts` |
| Réf. 50 non mesurée | bas de frange mesuré (règle sombre) | `scripts/hair-grammar/measure-ref50.py` |
| Angle mort « crâne latéral nu » (passe 12) | **couche de vérification** `anat.lateral` + nappes `sideCover` | `lateral.ts`, `compose-verify.ts`, `profiles/frame.ts` |
| Production (`renderHair`) | pont grammaire → `HairLock` validé par contrat pour les 3 coupes ; branchement NON FAIT (voir REMAINING) | `tests/…pass13` |

## 1 · Carré (réf. 06) : une mesure fausse corrigée, puis recalage
- La passe 11 coupait la silhouette à 0,75 H et le col noir du pull la polluait : « retombée correcte » était FAUX (le moteur s'arrêtait à 0,42 H). Règle `bgdist_sat` (distance au fond > 14 ET saturation ≥ 0,18) et coupe à 1,0 H ; le canevas de rendu a des marges (`PAD_X/PAD_Y = 40`) : les coupes larges n'étaient plus rognées.
- Référence 06 corrigée (H, origine = ligne des yeux) : sommet 0,954 · demi-largeur G/D 0,972/0,968 · bas 0,736 · retombée latérale 0,669.
- Moteur (graines 1–3, lacet 0°, après réparation) : sommet 0,80–0,82 (avant 0,641) · demi-largeur 0,76–0,95 (avant 0,645) · bas 0,75–0,79 · retombée 0,64–0,79. **Écart restant ≈ 15 %** en hauteur et largeur (35 % / 31 % avant), retombée au niveau de la référence.
- Méthode : mèches de calotte plus nombreuses et plus larges (`mass` 30), `lift1` qui grandit vers la pointe (évasement en cloche), une cloche par côté (`hangL/R` + `flareL/R` + `frameL/R`, groupes `bellL/bellR`), calotte = masse dominante (groupe `mass`).

## 2 · Front dégagé (`anat.dome`) et pixie fidèle (réf. 32)
- `anat.dome` exigeait la couverture de la calotte à partir de −0,12 H : un front nu était inatteignable. `domeClearOf(P) = max(0,12, P.hairlineH ?? 0)` ; absent = comportement historique (toutes les coupes existantes inchangées, 97/97 tests).
- `PIXIE_CROP` (`hairlineH 0,35`, mesure réf. 32 : sommet 1,06 H, implantation 0,35 H, côtés qui s'arrêtent à −0,07 H) : nuque, murs latéraux courts (`wallL/R`), dessus relevé (`top`), crête (`crest`), bords (`edge`).

## 3 · Lob à frange rideau (réf. 28)
Cadre de la hime (dôme, tempes, dessous) + frange rideau en 2 moitiés (46 mèches chacune, pointes effilées, couvre le front comme la réf.), rideau arrière (`back`), mèches latérales longues. Premier jet : front nu en V (faux) → frange élargie et ramenée vers l'axe. Les ancres de la réf. 28 sont LUES (fond noir = cheveux noirs : aucune règle colorimétrique ne les sépare).

## 4 · Couche de vérification de rendu (nouvelle) : couverture latérale / arrière
`lateral.ts` : échantillonne la zone capillaire du crâne (élévation ≥ 18°, derrière le visage ou au-dessus de `FRONT_EL` 52°), garde les points visibles (`facing` > 0,15) et teste le recouvrement par une lame peinte AU-DESSUS du visage (calques `front`/`over`). Opt-in `VerifyOpts.lateral` (seuil `LATERAL_MIN 0,9`) → défaut `anat.lateral` (couche anatomie). G/A/S existant (géométrie, anatomie, style) inchangé ; cette couche s'y ajoute.
Avant / après `sideCover` (graine 1, `06-couverture-laterale.json`) : chignons doubles à ±90° 0,65–0,71 → 1,00 ; tresses 0,76–0,79 → 0,99 ; lob 0,93–0,97 → 1,00.
`sideCover` (`profiles/frame.ts`) : nappes courtes au calque `front`, au-dessus de l'oreille, dérivées de la `back` de la hime (une définition de la peinture) ; ajoutées aux chignons, tresses et lob.

## Changements de comportement du vérificateur (à connaître)
- `COVER_LABELS = ['nape','side']` : les nappes de couverture sont exclues de la hiérarchie de masses (`compose.ts`) — sans cela elles devenaient la 2ᵉ masse (chignons doubles : 9/12). Elles comptent pour la couverture (dôme, latéral). Effet de bord assumé : la famille `nape` du `PIXIE` (vrais cheveux de nuque) est aussi exclue de la hiérarchie.
- `coversEye` : une nappe de couverture au calque arrière ne peut pas recouvrir un œil (derrière la tête) ; avant, seule la famille `back` était exemptée.
- Essai abandonné : regrouper `nape` + `side` en un seul `group` : la réparation corrigeait la mauvaise famille (`familyOf` renvoie la première du groupe).

## Résultats (graines 1–4 × lacets 0, ±30, ±60, 90 ; après réparation ; couverture latérale ≥ 0,9 active)
`07-verification-geometrie-anatomie-style.json` : **152/168**. lob_wispy 24/24 · double_buns 24/24 · top_bun 24/24 · twin_braids 24/24 · ponytail 22/24 · bob 17/24 · pixie_crop 17/24.
Échecs, aucun seuil assoupli : bob = rapport dominante/seconde 1,01–1,15 (7, surtout de profil : les deux cloches pèsent autant que la calotte) ; pixie_crop = croisements francs par mèche 3,2–3,6 (5, au-delà du seuil de style, lacets 30°/60°), calotte 0,35 (1), axes qui se coupent (1) ; ponytail = lames dégénérées (1), trous parasites (1).
Tests : `tests/hair-grammar*` + interop : **118/118** (97 avant la passe, +21 : `hair-grammar-cuts-pass13`). `tsc` : aucune erreur dans `src/hair-grammar`.
