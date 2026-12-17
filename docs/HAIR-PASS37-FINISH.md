# Passe 37 — finition des rideaux droits (`sleek`, `bob`)

Méthode : `TODO-HAIR-REFERENCE-EXTRACTION.md` (descripteurs observé / déduit / inconnu). Restes : `HAIR-PASS37-REMAINING.md`. Preuves : `artefacts/hair-pass37/`.

## 0. Regard critique sur la demande (ce qui a été retenu)
La demande est vaste (nouvelles familles, mesure pixel par pixel, rotation, relecture artistique). Elle a été **découpée** et seule la partie dont le défaut était visible, mesurable et localisée a été traitée : les défauts « 2 bis » de la passe 36 sur `sleek` / `bob`. Pas de nouvelle famille cette passe : ajouter une famille de plus sur un peintre dont le modelé reste en paliers aurait multiplié le défaut. Le reste est listé, non fait.

## 1. Ce qui a été fait
| Défaut (planche pass36 `04`) | Cause trouvée | Correction |
|---|---|---|
| Pointe horizontale à hauteur d'oreille | le reflet « anneau » (bande en travers, mesuré sur la réf. 60) était aussi posé sur les **rideaux** longs | rideaux : reflet en rubans qui suit la mèche (`strand/cel.ts` `along`, **déjà codé** pour les ondulés, réutilisé) ; calotte : anneau conservé |
| Nuque du carré en bloc plat (3 marches) | `napeBandsOf` n'avait la version en mèches (`strandNape`, `napeHemOffset`) que pour `wavy` | même code, activé par `finish` (rien de recodé) |
| Modelé en paliers | `step` 8 | `finish.step` 3–5 |

## 2. Le drapeau `finish` (`FinishSpec`, `sleek/spec.ts`)
`{ len, kw, step }` : demi-longueur du halo (fraction de la mèche), largeur relative, marche de postérisation. **Absent = passe 36 octet pour octet.**
- Plages : `SLEEK_RANGES.finLen [0,24 ; 0,38]`, `finKw [0,20 ; 0,32]`, `finStep [3 ; 5]` — **DÉDUITES** (jugement sur rendu, première plage 0,16–0,30 trop courte : lentille ovale), **pas mesurées par mèche**.
- Tirés **après** `cel` dans le flux séparé : la géométrie et la matière des graines existantes ne bougent pas (testé : clumps identiques avec / sans `finish`).
- `wavyToSleek` le force à `undefined` : les ondulés gardent leur chemin.

## 3. Deux défauts géométriques trouvés par la couche de vérification
La nuque en mèches, activée pour le carré droit, a fait remonter à la vérification (`selfCrossings`) un défaut **déjà présent** :
1. **Bord inversé** : pour la mèche du bord, l'onde pousse le centre `c` près de 0 ; borner séparément `max(0,01 ; c−w)` et `min(0,99 ; c+w)` les inverse (bord gauche à droite du bord droit). Corrigé en bornant le **centre** (`bob/profile.ts`). 66 graines sur 200 avant, **0** après.
2. **Sommet dupliqué** à la racine (largeur nulle) : retiré.
Les deux ne valent que pour `finish && !wavy` : voir `HAIR-PASS37-REMAINING.md` §1 pour les ondulés.

## 4. Mesures (60 à 120 graines)
| Grandeur | Passe 36 | Passe 37 |
|---|---|---|
| Rapport largeur / hauteur des reflets de rideau, carré (moyenne) | 2,36 | **0,19** |
| idem, plage par graine, carré / sleek | 1,56–4,59 / 1,52–5,01 | 0,06–0,49 / 0,05–0,70 |
| Reflets de rideau par tête (carré) | 2,8 | 3,9 |
| Amplitude verticale de l'ourlet de nuque (H) | 0,005 | **0,066** |
| Pointes de l'ourlet de nuque | 1 | 8,4 |
| Mèches de nuque | 3 marches | ≈ 15 (moyenne 15,4 sur 200 graines) |
| Bandes de nuque à contour recoupé (200 graines) | 66 graines | 0 |

## 5. Couche de vérification (géométrie / anatomie / style / famille)
- **Style** `verifyBob` : nuque en mèches ≥ 8, ton moyen sous le plafond `max(panneaux ; base + 16)` (le générateur plancher la nuque à 30 gris : sur panneaux très sombres elle ne peut pas passer sous eux — graine 45), chaque mèche sous plafond + 12. Les marches ordonnées ne valent que pour le rejeu.
- **Style** `verifySleek` : reflets de rideau de la finition plus hauts que larges (borne 1,0, entre le maximum des rubans 0,70 et le minimum des lentilles 1,52).
- **Famille** : `finish.len / kw / step` dans leurs plages.
- Tests négatifs : descripteur hors plage, lentille en travers (aplatie ×50), nuque plus claire que les panneaux.

## 6. Données restaurées
`measures-ref60.json` (mesures de la réf. 60) lu par 2 fichiers de tests avait été supprimé avec `artefacts/hair-engine-pass7/` (commit 9fa82a6). C'est une **donnée** du moteur : régénérée depuis `references/hair/60.jpg` par `scripts/hair-grammar/measure-ref60.py` vers `src/hair-grammar/measures-ref60.json` ; scripts et tests repointés.

## 7. Rejeu et tests
- `tests/hair-pass37.test.ts` (10 tests) : empreintes de rejeu mesurées **avant** modification (sleek `0fe3bf03…`, bob `8b5ca08f…`, wavybob `dfe8bad6…`, wavylong `5c60b2d1…`, 12 graines : pièces peintes + profil) ; calotte inchangée ; plages ; mesures ci-dessus ; négatifs.
- `hair-pass32` (nuque en marches) et `hair-pass36` / `hair-bob` (empreintes) portent maintenant sur le rejeu `finish: undefined`.
- Suite `tests/hair-*.test.ts` : **95 fichiers, 1776 tests passent**, 1 échec attendu historique ; 492 s.
