# Passe 43 — les mèches de calotte tiennent dans le dôme

Méthode : `docs/TODO-HAIR-REFERENCE-EXTRACTION.md` (descripteurs au lieu de calques ; tout est étiqueté observé / déduit / inconnu). Mesures : `HAIR-PASS43-MEASURE.md`. Restes : `HAIR-PASS43-REMAINING.md`. Preuves : `artefacts/hair-pass43/`.

## Constat (mesuré, pas deviné)
Rendu en grand d'un carré, puis recoloration des pièces par type (`artefacts/hair-pass43/06-…png`) : le sommet de la tête est un escalier de pointes plates autour de la raie, la silhouette est crantée d'un côté et un croissant d'encre sans mèche remplit l'autre côté. Ce n'était pas un défaut de ton ou de reflet : la **géométrie** de la calotte ne suivait pas le crâne.

Mesure sur 60 graines × 4 familles (longs, carré, carré ondulé, long ondulé) : jusqu'à **11,6 %** des sommets des pièces de calotte sortent de la masse d'encre, jusqu'à **0,065 H** ; le bord de la mèche sort de l'ellipse du crâne jusqu'à 0,071 H. Rideaux et franges sont contenus ; seule la calotte (`crown`) est en cause.

## Cause
Une mèche de calotte part presque à l'horizontale (`fanTop` 62-78°) avec une largeur de 0,085-0,125 H. Son chemin central suit le dôme, mais sa demi-largeur dépasse du crâne. Aucun ajustement au crâne n'existait entre la génération de la mèche et sa peinture.

## Ce qui est fait (`sleek/contain.ts`, branché dans `build.ts`)
1. **Contenance** (`containClump`) : le chemin de chaque mèche de calotte et de frange est repoussé vers l'intérieur de l'ellipse du crâne (centre (0, tSide), demi-axes rD et tSide − domeTop) de ce qu'il faut pour que ses deux bords restent dedans (marge 0,004 H). Décalage dilaté puis lissé : toujours ≥ à la correction nécessaire, sans angle. Largeur, longueur, nombre d'échantillons : inchangés ; aucun tirage aléatoire.
2. **Calage de la mèche externe** (`snapClump`) : contenir seul a *fait chuter* la couverture du bord du dôme de 0,71 à 0,29 (sonde sans les rideaux, 12 graines × 3 familles ; le dépassement d'avant couvrait le bord par accident) ; avec le calage elle revient à 0,72. La mèche la plus externe de chaque côté a donc son bord extérieur calé sur l'ellipse, vers l'intérieur comme vers l'extérieur (rattrapage borné à 0,07 H).
3. **Vérification 43** (`sleek/verify43.ts`, branchée dans `verifySleek`) : géométrie (pièces dans la masse), anatomie (mèches dans l'ellipse du crâne ; déplacement ≤ 0,09 H, la mèche naît toujours à la raie), style (liseré du dôme couvert par des mèches, raie exclue).

Rejeu fidèle : drapeau optionnel `S.contain`. Sans lui, les 4 empreintes (12 graines chacune) sont identiques octet pour octet à celles de la passe 42, prises sur le code d'avant (`tests/hair-pass43.test.ts`). Les tests de rejeu des passes 36/37/38/40 retirent `contain` comme ils retirent déjà `crisp`.

## Pistes examinées et écartées (regard critique sur les consignes)
- **« Vrai dégradé SVG par mèche »** (restes de la passe 42) : écarté. Les arcs de ton ne se voient qu'à ×8, les références sont posterisées (cel-shading, 4-5 tons nets) et un dégradé lisse s'éloigne du style anime que la couche de vérification de style protège.
- **Découper les pièces au contour (`clip-path`)** : écarté. Il aurait laissé un croissant d'encre mort des deux côtés au lieu d'un seul ; la cause est à la source (chemin de la mèche).
- **Famille « pixie » depuis les réfs 32 / 34 / 44** : non faite. Ce sont trois styles différents : 32 = pixie court en 3/4, 34 = crête longue plaquée en arrière, coupée en haut (centaines de fils), 44 = shag à queue et pointes roses. Une « plage » ajustée sur un échantillon par sous-style serait inventée. Une seule référence (32) est un vrai pixie, en 3/4 : elle attend la rotation de tête.
- **Ébouriffé** : 5 références, presque toutes marginales ou inutilisables (bruit, perspective, visage caché) d'après le recensement de la passe 24.
