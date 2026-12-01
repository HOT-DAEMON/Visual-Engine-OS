# Moteur capillaire — reste à faire après la passe 16, par composant

Bilan : `HAIR-REFS-IMAGES.md`. Complète `HAIR-REPR-REMAINING.md`. Statuts : FAIT · PARTIEL · NON FAIT (raison). Rien n'est « fait » sans preuve.

## h09 (chignon tressé, crayon)
- Restitution fidèle : FAIT (lacet −38,5°, 19/19 contrôles, 4 graines).
- Espace entre le visage du moteur et la masse sombre derrière l'oreille : NON corrigé (le moteur ne dessine ni oreille ni cou à cet endroit).
- Couleurs sombres : PARTIEL. La texture des tresses s'écrase (8 niveaux de ton compressés vers l'encre).
- Côté gauche de la tresse coupé au polygone de visage : NON corrigé.
- Pointe de la grande tresse : sculptée artificiellement (la tresse continue hors de l'image, deux pans obliques) ; fond plat en bas.
- Rendu par les rubans (couche par défaut du schéma) : médiocre pour ce crayon ; il faut demander `layers: 'bands'`. NON FAIT : choisir la couche automatiquement selon le profil.

## Extraction
- Autres images de `references/hair` : 08, 03, 14 sont de FACE (aucun contour lointain pour `fitYaw`) ; 12 est un croquis d'enfant non mesuré ; 33 et 55 (tresses sur fond noir) : segmentation nécessaire, dépendance non acceptée sans accord. NON extraites.
- Repères de h09 mesurés à la main sur zoom quadrillé : ±3 px d'image d'origine.
- Familles procédurales nouvelles : NON FAIT. Le peintre du moteur (`HairGeometry`) est plus grossier que la restitution fidèle ; une famille nouvelle serait visiblement inférieure, et aucune n'a été ajoutée plutôt que bâclée.

## Tons
- Liseré gris clair au front de 09 (et traces sur 05-07) : PARTIEL, voir `HAIR-REFS-IMAGES.md` §3. Le contrôle de bord rectiligne ne le voit pas (0,09-0,14 H < 0,22).
- Extension : tester un masque de ton fondu (alpha) plutôt qu'une bande binaire. NON FAIT.

## Restitution dans le moteur principal (inchangé)
- `renderHair` : assemblage de toute la géométrie (`base`, calotte, côtés) NON FAIT, `front` seulement.
- 2D plat sans rotation : NON FAIT (valable au lacet mesuré, `contourTolU` 0,05).
- Ref-02 à −75° (masse noire lourde, forme de boucle d'oreille) : NON corrigé ; aucun contrôle de masse d'encre n'existe (proposition : densité d'encre / H² bornée par `isoLimits`).
- Bouts de mèches coupés au bord de cellule : NON FAIT (extension de cellule) ; h09 évite le problème avec une image entière mais coupe en bas.

## Vérification
- Couche rendu : 12 × 4 = 48 cas ; 33 verts, 15 en échec connus et épinglés (`KNOWN`). Aucun seuil assoupli.
- Manque : style artistique comparé à la référence (ressemblance de texture), densité d'encre, symétrie anatomique de l'oreille.
- Tests : sous-ensemble repr/grammar/rows/reference/render-verify (285) verts ; le sous-ensemble hair complet (> 10 min) NON relancé en entier cette passe. `tsc` : une erreur préexistante dans `artefacts-pass13.ts` (TS6133), aucune dans les fichiers de cette passe.

## Sécurité
Le jeton GitHub collé dans la conversation doit être RÉVOQUÉ. Utilisé seulement comme identifiant temporaire du push ; écrit dans aucun fichier, aucune URL de remote, aucune mémoire.
