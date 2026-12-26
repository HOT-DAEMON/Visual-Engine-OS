# Moteur de bouche : statut point par point et reste à faire

> **Passe volumétrique** (`src/mouth3d/`) : le statut à jour des restes ci-dessous est dans [MOUTH3D-STATUS-REMAINING](MOUTH3D-STATUS-REMAINING.md), complété en [passe 2](MOUTH3D-V2.md). Le tableau qui suit décrit le moteur 2D, inchangé.

Suite de [MOUTH-ENGINE.md](MOUTH-ENGINE.md). **5e passe : voir [REMAINING-5](MOUTH-ENGINE-REMAINING-5.md).** **4e passe (modelé sculpté, dents par dent, lumière dans les dents, FV/TH, transitions, références mesurées) : voir [REMAINING-4](MOUTH-ENGINE-REMAINING-4.md).** Mis à jour après la 3e passe (grammaire expressive T4, lien yeux ↔ bouche, vérification 3, matrice croisée frontale : voir [REMAINING-3](MOUTH-ENGINE-REMAINING-3.md) pour le détail phrase par phrase et les liens en bas). Légende : **Fait** (implémenté + testé + planche) · **Partiel** (voir note) · **Non fait**. Les noms de sections suivent `TODO-MOUTH-RENFORCEMENT.md`.

## A. Anatomie des lèvres

| Exigence du document | Statut | Note |
|---|---|---|
| Vermillon sup./inf., arc de Cupidon, tubercule (déjà présents) | Fait | inchangés ; le tubercule gagne un volume réglable |
| Sillons des lèvres individualisés | Fait | densité, profondeur, longueur, irrégularité, visibilité + **largeur** et **orientation** (convergent / vertical / divergent) ; la tension les creuse et les raccourcit ([LIPS-2](MOUTH-ENGINE-LIPS-2.md)) |
| Bord du vermillon = structure indépendante | Fait | `LipAnatomy.vermilion`, trait + liseré clair, visibilité propre |
| Région centrale + deux latérales | Fait | la lèvre inférieure a ses paramètres : `lower.center`, `lateralLeft`, `lateralRight` (courbes lisses, jamais de pointe) |
| Volumes tuberculaires | Fait | `regions.tubercleVolume` |
| Transitions vers les commissures | Fait | `lips.transition` : région dédiée (polygone sur les 10-38 % externes), le vermillon fusionne avec la peau ; visibilité propre |
| Surface interne | Partiel | muqueuse humide (retroussement), lèvre inférieure seulement |
| Variations de relief et de **tension** | Fait | `lips.tension` ∈ [−1, 1] : vermillon, bord, sillons, commissures, mentonnier |
| Lèvres roulées / retroussées / fendues | Fait | `roll` signé, `cleft` |
| Dents de travers | Fait | voir B |
| Philtrum et colonnes philtrales | Fait (existait) | déjà dans `nose.regions.philtrum` ; **raccordé** aux pics de l'arc |
| Épaisseur sup./inf., largeur | Fait (existait) | `upperLip`, `lowerLip`, `width` ; planche 01 (25 combinaisons) |
| Rapport sup./inf., densité volumétrique | Partiel | dérivés de `upperLip/lowerLip` et de `regions/projection` ; pas de paramètre unique |
| Hauteur du vermillon | Fait | `vermilion.height` |
| Projection | Partiel | lue par le modelé de face ; le profil relève de T6. Effet encore discret (planche 02) |
| Asymétrie | Fait | régions G/D, reliefs sous-labiaux G/D, `cornerAsym`, et `lower.asym` (asymétrie locale de la lèvre inférieure) |
| Affaissement inférieur | Fait | `sag` |
| Relief sous-labial (sillon, central, 2 bosses indépendantes) | Fait | volume géométrique puis éclairage |
| Transition lèvre inf. → menton, ombres de contact | Partiel | ombre de contact via `projection` ; **contraction musculaire faite** (tension → reliefs sous-labiaux) ; pas de variation selon la projection du menton |
| « La variation doit être perceptible sur les rendus » | Fait (planches 01-03, 15) sauf projection | à renforcer |

## Commissures et fente labiale

| Exigence | Statut | Note |
|---|---|---|
| Courbure +/−, neutre, horizontale, asymétrique | Fait (existait) | `curve`, `cornerAsym` |
| Pincées / étirées / relâchées, profondeur des plis | Fait | `commissure.pinch`, `crease`, `depth`, `dimple` |
| Fente : largeur, hauteur centrale/latérale, courbure, irrégularité | Fait | `aperture.span/centerBias/edge/shape/irregularity` |
| Fente : ouverture locale, épaisseur apparente, visibilité propre | Fait | `aperture.local {at, amount, width}`, `lineWeight`, `vis` ; planche 16. Le pincement est borné à 50 % (au-delà, les arcades se croisent) |

## 3. Visibilité et intensité

| Exigence | Statut | Note |
|---|---|---|
| Trois visibilités (géométrique, graphique, lumineuse) + intensité indépendante | Fait | `MouthVis` : `geo/ink/light/intensity` (testé) |
| Un contrôle par composant | Fait | régions, bord, sillons, sous-labial, philtrum, commissures, fente, dentition, langue, palais, gencive, **contours sup./inf., brillance, pigmentation, transition, 4 étages de lumière** ; planche 20 |

## 4. Représentation graphique

**Fait** : 8 modes (minimal, minimalAsym, closureLine, partial, full, volumetric, illustrative, hybrid), géométrie identique pour tous (testé), planche 08.

## 6. Surface, textures, matériaux

| Exigence | Statut |
|---|---|
| Sillons fins/profonds/courts/longs/denses/espacés | Fait |
| Surface lisse / granuleuse, zones sèches/humides, microreliefs | Fait ([SURFACE](MOUTH-ENGINE-SURFACE.md), planche 17) ; l'humidité n'est pas encore localisée par zone (points de reflet inchangés) |
| 8 finitions | Fait |
| Pigmentation : couleurs libres, dégradés, contours, centre/périphérie, haut ≠ bas | Fait |
| Palette nommée (rose pâle … nude … fantastiques) | Fait : 22 noms (13 naturels, 9 fantaisistes), planche 18 |
| Brillance ≠ couleur de base | Fait (testé) |
| Brillance/humidité **localisées** par région | Partiel | la sécheresse ternit globalement ; sa zone (`dryZone`) ne pilote que le voile et les gerçures |

## 7. Architecture proposée

Critiquée et remplacée (voir [MOUTH-ENGINE.md](MOUTH-ENGINE.md)) : sous-objets de `FaceMouth` + couche d'extension séparée, au lieu de 8 `Spec` dupliquant l'existant.

## B. Dents

| Exigence | Statut | Note |
|---|---|---|
| Centrales, latérales, canines, prémolaires, molaires | Fait | jusqu'à 8 emplacements par côté |
| Formes et tailles indépendantes | Partiel | par type de dent, pas par dent individuelle (hors manquantes/cassées) |
| Espacement, chevauchement, inclinaison | Fait | |
| Dents manquantes | Fait | |
| Cassées, irrégulières, **déformées** | Partiel | éclat d'angle ; pas d'autres déformations |
| Teinte et transparence | Fait | jaunissement, translucidité du bord libre |
| Gencive individualisée | Fait | festons ; la gencive inférieure n'est pas visible derrière la lèvre |
| 9 familles | Fait | planche 04 ; N/C/R/continues proches à petite échelle |
| Épaisseur/profondeur de couronne, enfoncement dans la gencive, rotation 3D | Non fait | T6 |
| Densité ≠ espacement ≠ continuité visuelle | Fait | testé |
| Hiérarchie `DentalArchSpec` etc. | Remplacé | `FAMILIES` + paramètres de `dentition` |
| Dents rattachées au maxillaire/mandibule, pas de traversée | Fait | ancrage + contrôles |
| Canines qui apparaissent/disparaissent selon l'expression | Partiel | suivent la visibilité historique des bandes |

## C. Langue et cavité

| Exigence | Statut |
|---|---|
| Pointe, corps, bords, sillon médian, courbure, torsion | Fait |
| Dos de la langue | Partiel (dégradé vertical, papilles) |
| Positions contre les dents / le palais, relation langue-mandibule | Fait pour les contacts (`position` : la hauteur est RECALCULÉE pour que la pointe touche réellement) ; relation langue-mandibule : la langue suit le plancher |
| Palais dur, voile du palais | Partiel (rugosités, luette) |
| Profondeur de la cavité | Partiel (profondeur PEINTE : dégradés, vignettage, occlusion ; pas de creusement géométrique) |
| Langue sortie au-delà des lèvres | Fait (`tongue.out`, racine masquée derrière les incisives, ombres sur lèvre et menton) ; planche 19 |

## Relations bouche, mâchoire, menton, joues

| Exigence | Statut |
|---|---|
| Mâchoire qui s'ouvre sans déplacer la lèvre supérieure | Existant (squelette mandibulaire historique), non retesté ici |
| Têtes entières, plusieurs morphologies et expressions | Partiel | 8 identités (planche 09) + 8 identités avec la 2e passe (planche 21). **Pas de matrice menton court/long × mâchoire × expression** |
| Joues, plis nasogéniens, silhouette du bas du visage | Non traité |

## Rotation X/Y/Z, 3D (T6)

**Non fait.** Les extensions ne sont pas branchées au moteur head-turntable, qui continue d'utiliser `mouthGeometry()` historique et des textures peintes. Cela exige : lèvres avec épaisseur, cavité creusée, dents et langue volumétriques, matrice −90°…+90° par 10° sur 3 axes et rotations composées. À construire au niveau du moteur de bouche (et non en corrigeant le turntable), en réutilisant `LipAnatomy`, `Dentition`, `OralGeo` comme sources de forme.

## Lumière de la cavité

**Fait** ([LIGHT](MOUTH-ENGINE-LIGHT.md), planches 14 et 21). Le document parle de « 5 éclairages » mais en énumère **six** (frontal, latéral, supérieur, inférieur, contre-jour, dramatique) : les six sont produits. Le **contre-jour est simulé** (`cavityLight.backlit`) : la lumière de scène a une élévation minimale de 10° et ne peut pas passer derrière la tête. **Non fait** : lumière qui traverse réellement les dents (translucidité de l'émail à contre-jour), réflexion de la lumière rouge de la langue sur les dents.

## D. Expressions (T4) — **Fait** (poses statiques) ; temporalité non faite

Grammaire à 12 familles et 55 variantes, combinables, avec côté, asymétrie générique, exagération, tremblement et visèmes ([GRAMMAR](MOUTH-ENGINE-GRAMMAR.md), [FAMILIES](MOUTH-ENGINE-GRAMMAR-FAMILIES.md), planches 24-28). Dette `mouthFor` : **résorbée côté API** (`mouthForEmotion` traduit les 13 émotions d'yeux) mais `random-face` utilise toujours `mouthFor` (graines historiques préservées ; il plante sur `anguished`). Reste : joues et menton propres, expressions **dans le temps** (T7), 20 familles × combinaisons mesurées (55 variantes + 8 combinaisons montrées, pas de balayage de combinaisons).

## E. Liberté artistique

La variété de la bouche étendue est mesurée sur les images ([VERIFY](MOUTH-ENGINE-VERIFY.md)) : gain **modeste** (distance au plus proche voisin), pas de gain de distance moyenne. `mouth.fit`, `mouth.gums`, `mouth.tongue` restent non tirés par la variété de **base** (inchangé).

## T7 Articulation et animation — Non fait

Condyle, interpolation temporelle, visèmes, lip-sync.

## Campagnes de validation (objectifs du document)

| Campagne | Objectif | Fait |
|---|---|---|
| Anatomie | 48 morphologies | 45 + 24 (2e passe : planches 15 et 16) |
| Variété | 1 000 graines | 40 × 3 niveaux + 40 historiques (graines 1000-1039) ; la 2e passe est balayée sur 3 niveaux × 40 graines par la vérification |
| Expressions | 20 familles et combinaisons | 8 (axes existants) + 55 variantes en 12 familles + 8 combinaisons (planches 24-28, 30) |
| Dentition | 100 configurations | 100 (planche 13, graines 2000-2099) + 21 (planches 04-05) |
| Matériaux | pigments, brillances, éclairages | 21 (planche 07) + 22 palettes + 12 surfaces + 8 visibilités + 6 éclairages de cavité |
| Rotation | 0°…90° et plus | 0 |
| Intégration | plusieurs visages complets | 8 (planche 09) + 8 (planche 21) |
| Régression | toutes les anciennes morphologies | `regress.ts check` : 34 cas, verdict inchangé |
| Matrice croisée (morphologie × articulation × expression × rotation × dentition × lumière × rendu) | — | **Partielle** : morphologie × articulation × expression × dentition = 3 072 cas géométriques, 0 problème ; lumière échantillonnée (24 cas rendus). **Rotation et ¾/profil : non faits** ([MATRIX](MOUTH-ENGINE-MATRIX.md)) |

## Problèmes connus

- `tests/nose-visibility.test.ts` (hash « d'avant le pivot » du nez) échoue à l'identique à l'état initial.
- Niveau `experimental` : ~1 tirage sur 40 où les arcades se croisent de plus d'une unité (famille `irregular`, inclinaison et irrégularité ≈ 1). **Défaut de la dentition (1re passe)**, détecté par la vérification et explicitement toléré, avec son identifiant, dans `tests/mouth-ext2.test.ts` (`KNOWN`).
- **Anneau elliptique sous la lèvre inférieure** (arc avec trois points) : présent en rendu historique, donc **hors moteur de bouche** (module de mâchoire, `render/face/jaw.ts`). Non touché.
- Bouche très ouverte (`open` = 1) : la lèvre inférieure devient très longue (géométrie historique).
- Le contrôle « langue sur le plancher » comparait au point le plus bas de la cavité : faux positif corrigé (plancher local). Les traits de la représentation graphique pouvaient atteindre 8 u : plafonnés à 4,8 u (verdict visuel `regress.ts` inchangé).
- Éclairage : peu d'effet sur le modelé des lèvres de face (inchangé) ; la cavité, elle, réagit désormais.
- Contact « palais » : c'est la **pointe** qui atteint la voûte ; le dos arqué ne produit pas de second point de contact.

## 3e passe : documents

[GRAMMAR](MOUTH-ENGINE-GRAMMAR.md) · [FAMILIES](MOUTH-ENGINE-GRAMMAR-FAMILIES.md) · [VERIFY-3](MOUTH-ENGINE-VERIFY-3.md) · [MATRIX](MOUTH-ENGINE-MATRIX.md) · [REMAINING-3](MOUTH-ENGINE-REMAINING-3.md) · preuves : `artefacts/mouth-engine-3/`

## 2e passe : documents

[LIGHT](MOUTH-ENGINE-LIGHT.md) · [LIPS-2](MOUTH-ENGINE-LIPS-2.md) · [SURFACE](MOUTH-ENGINE-SURFACE.md) · [ORAL-2](MOUTH-ENGINE-ORAL-2.md) · [VERIFY-2](MOUTH-ENGINE-VERIFY-2.md) · preuves : `artefacts/mouth-engine-2/`
