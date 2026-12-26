# Statut des 9 chantiers (`TODO-MOUTH-IMPROVEMENT.md`), phrase par phrase

Retour : [MOUTH3D.md](MOUTH3D.md) · mis à jour en [passe 2](MOUTH3D-V2.md) · **F** fait · **P** partiel (voir note) · **N** non fait. Tout concerne le moteur volumétrique.

## 1. Dents individuelles
| Exigence | | Note |
|---|---|---|
| ToothSpec individuel, familles conservées | F | familles = distributions de départ |
| Largeur, hauteur, épaisseur, courbure, angles | F | |
| Inclinaison, rotation, position dans l'arcade | F | `torque`, `tip`, `turn`, `buccal`, `extrude`, `shift` |
| Irrégularité, usure, cassure, couleur | F | un seul type de fracture (angle) |
| Translucidité | P | bord incisif peint, teinte de contre-jour (`enamelLight`) ; pas de transmission physique |
| Relief | P | mamelons seulement |
| Relation avec la gencive | F | feston et récession par dent |
| Relation avec les voisines | F | espacement selon la rotation, contrôle d’interpénétration ; pas de moteur de collision |

## 2. Volume des lèvres
| Exigence | | Note |
|---|---|---|
| Épaisseur, projection, retournement | F | |
| Volumes internes | P | muqueuse en surface, pas de tissu musculaire |
| Rapports entre les lèvres, transition peau/vermillon | F | |
| Profondeur des commissures | F | `lips.cornerDepth` |
| Ombres de contact | F | ombres portées + occlusion |
| Déformation du volume aux expressions | P | loi d'épaisseur, pas de conservation exacte |
| Même anatomie face, 3/4, profil, dessus | F | |

## 3. Rotation
| Exigence | | Note |
|---|---|---|
| X, Y, Z de −90° à +90°, inverses, combinées (pas 10°) | F | 6 859 poses calculées ; images échantillonnées |
| Perspective | F | `distance` en gros plan, `view.persp` sur la tête ; hors matrice |
| Occlusion, profondeur, visibilité des dents, langue | F | |
| Commissures | F | géométrie 3D |
| Géométrie partagée | F | |

## 4. Mandibule
| Exigence | | Note |
|---|---|---|
| Rotation et translation condyliennes, trajectoire | F | modèle en deux temps simplifié |
| Propulsion, latéralité, serrage, interpolation | F | |
| Mastication | F | cycle `chew` (goutte d’eau, côté travaillant) |
| Tissus, dents inférieures, langue qui suivent | F | |

## 5. Joues et muscles
| Exigence | | Note |
|---|---|---|
| Gonflement, creusement, sillons, plis mentolabiaux | F | joues discrètes vues de face |
| Compression | P | par le creusement seulement |
| Volumes graisseux | P | paramètre `fat` et pommette, sans simulation |
| Tension péri-orale | P | pincement, moue, mentonnier |
| Asymétrie musculaire | P | G/D pour sourire, amertume, rictus |
| Sourire ↔ lèvres ↔ joues ↔ mâchoire | P | commissures, pommette, sillon liés |

## 6. Animation et phonétique
| Exigence | | Note |
|---|---|---|
| Transitions, coarticulation, interpolation temporelle | F | dominance de Cohen–Massaro |
| Déformation progressive, mâchoire, contact dents-lèvres | F | contact par paramètre |
| Synchronisation avec le son | P | horodatage + enveloppe d’un WAV ; ni phonèmes depuis l’audio ni depuis le texte |
| Déplacement de la langue | P | bombé et torsion réglables ; visèmes sans dos/pointe séparés |

## 7. Variété et corrélations
| Exigence | | Note |
|---|---|---|
| Lèvre épaisse → vermillon ; projection → ombrage | F | |
| Ouverture → langue et palais | P | palais rarement visible de face |
| Serrage → tension labiale | F | |
| Cohérence des dents ; combinaisons atomiques | F | famille, taille, Bolton |
| Asymétries propagées | P | sourire, sillon, joue ; pas la gencive |

## 8. Gencives
| Composant | | Note |
|---|---|---|
| Marginale (épaisseur, hauteur, contour, courbure) | F | visibilité par `vis.gums` |
| Attachée (largeur, relief, texture, volume) | P | volume limité |
| Papilles (hauteur, remplissage, asymétrie, forme) | F | forme via le feston |
| Sillon (profondeur, largeur, ombrage, continuité) | P | ombrage seulement |
| Jonction dent-gencive, autour de chaque dent | F | |
| Supérieure / inférieure (arcade, exposition) | P | pas de compression par les lèvres |
| Couleur, luminosité, saturation, texture, relief | F | via la couleur hexadécimale |
| Transparence apparente | N | |
| Relations dents, mâchoire, salive, lumière | F | |

## 9. Salive
| Composant | | Note |
|---|---|---|
| Film (brillance, couverture) | P | par zone ; ni épaisseur ni continuité |
| Gouttelettes | F | tirées par graine ou placées (`dropletsAt`) |
| Filaments (longueur, épaisseur, courbure, tension, rupture) | F | |
| Accumulation (volume, gravité, écoulement) | P | plancher seulement ; ballotte en animation |
| Ponts | F | lèvres, dents, langue, palais (attache fixe) |
| Humidité localisée (5 zones) | F | |
| Reflets | F | intensité, direction, taille et netteté (`glint`) |
| Transparence | P | opacité et teinte ; pas de transmission |
| États sec → écoulement, rupture | F | |
| Salive en mouvement | F | `animateSaliva` : inertie, rupture, rétraction, chute, reformation ; les gouttes n’adhèrent pas au menton |
