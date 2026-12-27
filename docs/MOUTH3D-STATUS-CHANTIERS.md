# Statut des 9 chantiers (`TODO-MOUTH-IMPROVEMENT.md`), phrase par phrase

Retour : [MOUTH3D.md](MOUTH3D.md) · mis à jour en [version 3](MOUTH3D-V3.md) · **F** fait · **P** partiel (voir note) · **N** non fait. Tout concerne le moteur volumétrique.

## 1. Dents individuelles
| Exigence | | Note |
|---|---|---|
| ToothSpec individuel, familles conservées | F | familles = distributions de départ |
| Largeur, hauteur, épaisseur, courbure, angles | F | |
| Inclinaison, rotation, position dans l'arcade | F | plus la forme et la largeur d'arcade (`teeth.arch`) |
| Irrégularité, usure, cassure, couleur | F | trois cassures, fêlure, quatre anomalies, tartre |
| Translucidité | P | transmission de ce qui est derrière près du bord ; pas de diffusion |
| Relief | F | mamelons, sillons, périkymaties (faces linguales lisses) |
| Relation avec la gencive | F | feston, récession, bosses radiculaires |
| Relation avec les voisines | F | contact des centrales contrôlé ; pas de moteur de collision |

## 2. Volume des lèvres
| Exigence | | Note |
|---|---|---|
| Épaisseur, projection, retournement | F | |
| Volumes internes | P | muqueuse en surface, pas de tissu musculaire |
| Rapports entre les lèvres, transition peau/vermillon | F | |
| Profondeur des commissures, ombres de contact | F | |
| Déformation du volume aux expressions | F | volume conservé et contrôlé |
| Même anatomie face, 3/4, profil, dessus | F | |

## 3. Rotation
| Exigence | | Note |
|---|---|---|
| X, Y, Z de −90° à +90°, inverses, combinées (pas 10°) | F | 6 859 poses calculées (passe 2) ; images échantillonnées |
| Perspective | F | `distance` en gros plan, `view.persp` sur la tête ; hors matrice |
| Occlusion, profondeur, visibilité des dents et de la langue | F | |
| Commissures, géométrie partagée | F | |

## 4. Mandibule
| Exigence | | Note |
|---|---|---|
| Rotation et translation condyliennes, trajectoire | F | modèle en deux temps simplifié |
| Propulsion, latéralité, serrage, interpolation, mastication | F | |
| Tissus, dents inférieures, langue qui suivent | F | tête entière comprise (menton solidaire) |

## 5. Joues et muscles
| Exigence | | Note |
|---|---|---|
| Gonflement, creusement, sillons, plis mentolabiaux | F | |
| Compression | F | `buccinator`, joue tendue en grande ouverture |
| Volumes graisseux | P | coussinet de la pommette déplacé, sans simulation |
| Tension péri-orale | P | pincement, moue, mentonnier |
| Asymétrie musculaire | P | sourire, amertume, rictus, élévateurs, abaisseurs ; moue et serrage symétriques |
| Sourire ↔ lèvres ↔ joues ↔ mâchoire | P | pas de couplage automatique avec la mâchoire |

## 6. Animation et phonétique
| Exigence | | Note |
|---|---|---|
| Transitions, coarticulation, interpolation temporelle | F | dominance de Cohen–Massaro |
| Déformation progressive, mâchoire, contact dents-lèvres | F | contact par paramètre |
| Synchronisation avec le son | P | horodatage, enveloppe d'un WAV, **texte français → phonèmes** ; pas de phonèmes depuis l'audio |
| Déplacement de la langue | F | bombé, torsion, pointe et dos |

## 7. Variété et corrélations
| Exigence | | Note |
|---|---|---|
| Lèvre épaisse → vermillon ; projection → ombrage | F | |
| Ouverture → langue et palais | F | isthme lisible et contrôlé |
| Serrage → tension labiale | F | |
| Cohérence des dents ; combinaisons atomiques | F | famille, taille, Bolton, arcade |
| Asymétries propagées | F | sourire, sillon, joue, papilles |

## 8. Gencives
| Composant | | Note |
|---|---|---|
| Marginale (épaisseur, hauteur, contour, courbure) | F | biotype `thickness` |
| Attachée (largeur, relief, texture, volume) | F | piqueté, bosses radiculaires |
| Papilles (hauteur, remplissage, asymétrie, forme) | F | |
| Sillon (profondeur, largeur, ombrage, continuité) | F | gorge en géométrie |
| Jonction dent-gencive, autour de chaque dent | F | |
| Supérieure / inférieure (arcade, exposition) | P | pas de compression par les lèvres |
| Couleur, luminosité, saturation, texture, relief | F | plus `melanin` |
| Transparence apparente | P | teinte du biotype seulement |
| Relations dents, mâchoire, salive, lumière | F | |

## 9. Salive
| Composant | | Note |
|---|---|---|
| Film (brillance, couverture) | F | par zone, `thickness`, `continuity` |
| Gouttelettes, filaments, ponts | F | adhérence au menton |
| Accumulation (volume, gravité, écoulement) | P | plancher et vestibule ; gravité en animation seulement |
| Humidité localisée (5 zones), reflets | F | |
| Transparence | F | réfraction en espace écran |
| États sec → écoulement, rupture, salive en mouvement | F | |
