# Passe 45 — Reste à faire, par composant

## Périmètre non converti
- **Familles ondulées (`wavybob`, `wavylong`)** : `blade45` / `panel45` forcés à `undefined` ; leur frange et leurs rideaux restent identiques à la passe 44 (octets vérifiés). La lame suppose un chemin presque droit ; sur chemin ondulé il faut décaler le bord selon la courbure.
- **`hime` / chignons (`hime/fringe-data.ts`)** : frange en pointes coniques (cônes) non convertie ; `Clump` y est réutilisable mais la grammaire (frange à mèches pointues de la réf. hime) est distincte.
- **Carré (`bob`)** : frange volontairement INCHANGÉE (coupe franche de la réf. 60) ; seuls ses rideaux deviennent des lames. Un carré « à panneaux » (réf. 04) serait un second régime à décider avec une référence de carré.
- `puff`, `twin`, `braid` : non touchés (pas de frange à mèches fuselées).

## Mesures manquantes (voir HAIR-PASS45-MEASURE.md)
- Profil de largeur LE LONG d'une mèche, longueur / divergence des sous-mèches, nombre exact de panneaux : une seule image (04), n = 8 fragments. Tous les paramètres sont déduits.
- Bord inférieur de la frange non mesuré (contact cils / sourcils) : essayer un masque de segmentation du cheveu plutôt que la luminance.
- Plages de `blade45` / `panel45` à resserrer avec une 2e référence de frange en panneaux.

## Rendu à améliorer
- Lignes d'encre fines et effilées de la 04 (commencent dans le corps du panneau, s'amincissent) : non faites ; les traits internes restent à épaisseur régulière.
- Bandes de reflet « déchirées » suivant chaque panneau (réf. 04 brun, réf. 60) : le reflet de calotte reste global ; un reflet par panneau reste à faire.
- Mèches folles fines isolées sur le front (réf. 04) : non ajoutées (`strays` existant, mais pas de brins de front à pointe d'aiguille).
- Dégradé de ton le long de la mèche (racine plus sombre → pointe plus claire) : non fait.
- Rideaux : amplitude de lame volontairement faible (0,45 / 0,7 ; plus fort → aspect « tresse »). Une lame de rideau plus expressive demande un lissage de bord (spline) avant d'augmenter l'amplitude.
- Triangles de peau parfois profonds entre deux panneaux voisins très inégaux sur quelques graines ; un plan intermédiaire de petits brins comblerait.

## Vérification
- Les planchers de `verify45` sont déduits, pas mesurés (voir MEASURE). Pas de contrôle de « lisibilité » du dessin (impression de peigne) : la comparaison reste visuelle (`artefacts/hair-pass45/`).
- Le calibrage (`scripts/hair-grammar/calibrate-pass45.ts`) ne couvre que 60-80 graines ; étendre à 200 comme en passe 38.
- `tests/pass44-regime.ts` fige les anciens tests sur le régime 44 : à l'avenir, retirer ce filtre test par test quand leur domaine passe au régime 45.

Suite : passe 46 (nuque) → `HAIR-PASS46.md`, `HAIR-PASS46-REMAINING.md`.
