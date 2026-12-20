# Moteur de bouche : statut point par point et reste à faire

Suite de [MOUTH-ENGINE.md](MOUTH-ENGINE.md). Légende : **Fait** (implémenté + testé + planche) · **Partiel** (voir note) · **Non fait**. Les noms de sections suivent `TODO-MOUTH-RENFORCEMENT.md`.

## A. Anatomie des lèvres

| Exigence du document | Statut | Note |
|---|---|---|
| Vermillon sup./inf., arc de Cupidon, tubercule (déjà présents) | Fait | inchangés ; le tubercule gagne un volume réglable |
| Sillons des lèvres individualisés | Partiel | polylignes individuelles déterministes ; densité, profondeur, longueur, irrégularité, visibilité. **Largeur et orientation** non paramétrées |
| Bord du vermillon = structure indépendante | Fait | `LipAnatomy.vermilion`, trait + liseré clair, visibilité propre |
| Région centrale + deux latérales | Fait (sup.) / Partiel (inf.) | la lèvre inférieure a ses 3 régions géométriques mais seules les régions supérieures ont des paramètres |
| Volumes tuberculaires | Fait | `regions.tubercleVolume` |
| Transitions vers les commissures | Partiel | relief des commissures (ombre, fossette, plis) mais pas de région de transition dédiée |
| Surface interne | Partiel | muqueuse humide (retroussement), lèvre inférieure seulement |
| Variations de relief et de **tension** | Partiel | relief oui ; pas de paramètre de tension |
| Lèvres roulées / retroussées / fendues | Fait | `roll` signé, `cleft` |
| Dents de travers | Fait | voir B |
| Philtrum et colonnes philtrales | Fait (existait) | déjà dans `nose.regions.philtrum` ; **raccordé** aux pics de l'arc |
| Épaisseur sup./inf., largeur | Fait (existait) | `upperLip`, `lowerLip`, `width` ; planche 01 (25 combinaisons) |
| Rapport sup./inf., densité volumétrique | Partiel | dérivés de `upperLip/lowerLip` et de `regions/projection` ; pas de paramètre unique |
| Hauteur du vermillon | Fait | `vermilion.height` |
| Projection | Partiel | lue par le modelé de face ; le profil relève de T6. Effet encore discret (planche 02) |
| Asymétrie | Partiel | régions G/D, reliefs sous-labiaux G/D, `cornerAsym` existant ; pas d'asymétrie locale de la lèvre inférieure |
| Affaissement inférieur | Fait | `sag` |
| Relief sous-labial (sillon, central, 2 bosses indépendantes) | Fait | volume géométrique puis éclairage |
| Transition lèvre inf. → menton, ombres de contact | Partiel | ombre de contact via `projection` ; pas de variation selon projection du menton ni contraction musculaire |
| « La variation doit être perceptible sur les rendus » | Fait (planches 01-03) sauf projection | à renforcer |

## Commissures et fente labiale

| Exigence | Statut | Note |
|---|---|---|
| Courbure +/−, neutre, horizontale, asymétrique | Fait (existait) | `curve`, `cornerAsym` |
| Pincées / étirées / relâchées, profondeur des plis | Fait | `commissure.pinch`, `crease`, `depth`, `dimple` |
| Fente : largeur, hauteur centrale/latérale, courbure, irrégularité | Fait | `aperture.span/centerBias/edge/shape/irregularity` |
| Fente : ouverture locale, épaisseur apparente, visibilité propre | Non fait | l'ouverture locale n'est qu'indirecte (`irregularity`) |

## 3. Visibilité et intensité

| Exigence | Statut | Note |
|---|---|---|
| Trois visibilités (géométrique, graphique, lumineuse) + intensité indépendante | Fait | `MouthVis` : `geo/ink/light/intensity` (testé) |
| Un contrôle par composant | Partiel | régions, bord, sillons, sous-labial, philtrum, commissures, fente, dentition, langue, palais, gencive. **Contour supérieur et inférieur séparés, brillance, pigmentation : sans visibilité propre** |

## 4. Représentation graphique

**Fait** : 8 modes (minimal, minimalAsym, closureLine, partial, full, volumetric, illustrative, hybrid), géométrie identique pour tous (testé), planche 08.

## 6. Surface, textures, matériaux

| Exigence | Statut |
|---|---|
| Sillons fins/profonds/courts/longs/denses/espacés | Fait (sauf largeur/orientation) |
| Surface lisse / granuleuse, zones sèches/humides, microreliefs | **Non fait** (humidité : muqueuse et points de reflet seulement) |
| 8 finitions | Fait |
| Pigmentation : couleurs libres, dégradés, contours, centre/périphérie, haut ≠ bas | Fait |
| Palette nommée (rose pâle … nude … fantastiques) | Non fait (planche 07 montre 8 couleurs libres) |
| Brillance ≠ couleur de base | Fait (testé) |
| Brillance/humidité **localisées** par région | Partiel |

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
| Positions contre les dents / le palais, relation langue-mandibule | Partiel (`lift` ; pas de contact calculé) |
| Palais dur, voile du palais | Partiel (rugosités, luette) |
| Profondeur de la cavité | Partiel (`cavity` assombrit ; pas de creusement) |
| Langue sortie au-delà des lèvres | Non fait |

## Relations bouche, mâchoire, menton, joues

| Exigence | Statut |
|---|---|
| Mâchoire qui s'ouvre sans déplacer la lèvre supérieure | Existant (squelette mandibulaire historique), non retesté ici |
| Têtes entières, plusieurs morphologies et expressions | Partiel | 8 identités (planche 09). **Pas de matrice menton court/long × mâchoire × expression** |
| Joues, plis nasogéniens, silhouette du bas du visage | Non traité |

## Rotation X/Y/Z, 3D (T6)

**Non fait.** Les extensions ne sont pas branchées au moteur head-turntable, qui continue d'utiliser `mouthGeometry()` historique et des textures peintes. Cela exige : lèvres avec épaisseur, cavité creusée, dents et langue volumétriques, matrice −90°…+90° par 10° sur 3 axes et rotations composées. À construire au niveau du moteur de bouche (et non en corrigeant le turntable), en réutilisant `LipAnatomy`, `Dentition`, `OralGeo` comme sources de forme.

## Lumière de la cavité

Partiel : lèvres, dents, langue, reliefs réagissent à `dir`/`I`. **Non fait** : 5 éclairages sur la cavité entière (frontal, latéral, supérieur, inférieur, contre-jour, dramatique), occlusion ambiante, ombres induites sur menton/mâchoire.

## D. Expressions (T4) — Non fait

Seule l'**intégration** avec les 7 axes existants est montrée (planche 12 : sourire, grimace, colère, surprise, dégoût, dédain, « ooh »). Les 14 familles (rire, tristesse, peur, douleur, parole, défiance, caricature…) ne sont pas une grammaire. La dette `mouthFor` (ancien générateur) ↔ déformations structurées n'est pas résorbée.

## E. Liberté artistique

La variété de la bouche étendue est mesurée sur les images ([VERIFY](MOUTH-ENGINE-VERIFY.md)) : gain **modeste** (distance au plus proche voisin), pas de gain de distance moyenne. `mouth.fit`, `mouth.gums`, `mouth.tongue` restent non tirés par la variété de **base** (inchangé).

## T7 Articulation et animation — Non fait

Condyle, interpolation temporelle, visèmes, lip-sync.

## Campagnes de validation (objectifs du document)

| Campagne | Objectif | Fait |
|---|---|---|
| Anatomie | 48 morphologies | 45 (planches 01 : 25, 02 : 12, 03 : 8) |
| Variété | 1 000 graines | 40 × 3 niveaux + 40 historiques (graines 1000-1039) |
| Expressions | 20 familles et combinaisons | 8 (axes existants) |
| Dentition | 100 configurations | 100 (planche 13, graines 2000-2099) + 21 (planches 04-05) |
| Matériaux | pigments, brillances, éclairages | 21 (planche 07) |
| Rotation | 0°…90° et plus | 0 |
| Intégration | plusieurs visages complets | 8 (planche 09) |
| Régression | toutes les anciennes morphologies | `regress.ts check` : 34 cas, verdict inchangé |
| Matrice croisée (morphologie × articulation × expression × rotation × dentition × lumière × rendu) | — | Non fait |

## Problèmes connus

- `tests/nose-visibility.test.ts` (hash « d'avant le pivot » du nez) échoue à l'identique à l'état initial.
- Niveau `experimental` : ~1–2 tirages sur 40 où les arcades se croisent de plus d'une unité (détectés par la vérification).
- Éclairage : peu d'effet sur le modelé des lèvres de face.
