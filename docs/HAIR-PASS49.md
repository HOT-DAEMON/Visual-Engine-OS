# Passe 49 — `gen:sweep` (réf. 05) : raie, calotte, lisière, geste des longueurs

Reste à faire : `HAIR-PASS49-REMAINING.md`. Preuves : `artefacts/hair-pass49/` (`planche-avant-apres.png`).
La confrontation section par section de la fiche 05 reste celle de `HAIR-PASS48-ATLAS.md` et `-ATLAS-2.md` ; seuls les écarts ci-dessous changent.

## Critique du rendu de la passe 48
1. Raie : un trait noir montant jusqu'au sommet, lu comme une fissure.
2. Calotte aplatie et anguleuse.
3. Lisière sans relief : la nappe semblait collée au front.
4. Pointes arrière en éclats ; flancs en rideaux sans geste commun.

## Limite de méthode
La référence est un 3/4, le moteur rend cette famille de face : aucun recalage pixel à pixel n'est possible. Sont comparées les populations de couleur
(`comparaison-ref05.json`) et, à l'œil, les formes par région.

## Changements (famille `sweep` seulement)
| Sujet | Changement | Fichier |
|---|---|---|
| Dôme | arcs ronds, surélévation `lift` après la raie | `guides.ts` |
| Raie | coin court ; `roots` : traits qui partent du coin et suivent le flux | `paint.ts` |
| Lisière | `roll-light` (bombé éclairé), `roll-under` (retour sombre), ombre portée élargie | `paint.ts` |
| Longueurs | taille creusée, évasement accru, dérive commune `drift` vers le côté balayé | `guides.ts`, `shape.ts` |
| Arrière | 3 ou 4 mèches selon la graine, creux moins profonds | `back.ts` |
| Lumière | reflet plus large, plans d'ombre affinés, reflet côté raie en croissant | `paint.ts` |

Les nouveaux paramètres sont tirés en dernier : les autres valeurs d'une graine ne changent pas.

## Vérification ajoutée (`sweep/verify.ts`)
- Géométrie : nappe repliée (inversion d'orientation des cellules (u, v)).
- Anatomie : volume au-dessus du crâne borné des deux côtés (0,045 à 0,22 H).
- Style : calotte carrée (≤ 0,57) ; présence de `root`, `roll-under`, `cast`.
Les seuils sont des garde-fous déduits de 300 graines, pas un jugement de beauté.

## Mesures (réf. / passe 48 / passe 49, part des pixels de cheveux)
| Palier | Référence | 48 | 49 |
|---|---|---|---|
| lumière | 54,7 % | 42,2 % | 43,9 % |
| reflet | 7,0 % | 3,3 % | 3,9 % |
| ombre | 9,1 % | 21,1 % | 20,4 % |
| ombre profonde | 23,7 % | 28,7 % | 27,9 % |

Progrès faible : l'écart de valeurs reste le principal défaut mesuré. La distance médiane à la palette ne s'améliore pas (0,0358 → 0,0359).

## Effet sur la fiche
§1.2 couronne bombée et §12.1 nappes : mieux. §0 raie et §10.1 « raie réellement séparée » : mieux à l'œil, toujours partiel (aucune racine réelle).
§4.4 taille des reflets : partiel. Profil, dos, 3/4, corps, vent : inchangés (absents).
