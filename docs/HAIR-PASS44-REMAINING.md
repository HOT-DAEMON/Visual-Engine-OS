# Passe 44 — Reste à faire, par composant

## Occlusion du visage
- Bord exact : suivre la silhouette réelle du sourcil/pli/cils (objet œil) au lieu d'une bande ; gain surtout sur les poses ¾ extrêmes.
- Mèche devant un œil entier : le contrôle `eye-core-visible` ne fait que SIGNALER (warn) ; un arbitrage de style (frange qui cache un œil, cf. réf. 44) reste à définir.
- Nez/bouche/oreille : la même reprise `<use>` + bande peut être étendue ; non faite faute de cas mesuré.

## Cou et profondeur
- Profondeur par mèche (devant/derrière le cou individuellement) : exige un attribut de profondeur sur `Clump`/ruban.
- Calque poitrine/épaule : cheveux longs qui tombent devant le buste ; les têtes de test n'ont pas de corps.
- Base du cou plate en rendu sans corps (artefact de test, pas de moteur de corps attaché).

## Aspect des mèches (« blocs »)
- ~~Mèches effilées à largeur variable pour rideaux/frange~~ — FAIT en passe 45 (docs/HAIR-PASS45.md ; reste : dégradé longitudinal du ton le long de la mèche, reflet à lisière peignée de la réf. 60 ; voir docs/HAIR-PASS45-REMAINING.md).
- Ourlet arrière : lissage borné (essai Catmull-Rom abandonné, voir LOOK §3).
- Reflets de couronne hime : remplacer la chaîne de rectangles par une bande peignée.
- Halo : étendre aux autres familles seulement après lecture d'une référence qui le montre.

## Nouvelles coiffures (atlas `hair-reference-atlas/`)
Couverture : chignons, tresses, puff, hime, sleek, bob, ondulés = couverts. Lacunes réelles :
pixie court (réf. 32), coupe asymétrique en pointes (44), volumes lobés monumentaux (18, 34, 45), chignons hauts (08, 21, 48, 22), hybride tresse latérale (01), mèches fines éparses (23).
Décision (critique de pertinence) : NE PAS inventer de famille à partir d'une seule image — la passe 43 a déjà exclu pixie/ébouriffé faute de références mesurables. Chaque lacune demande ≥ 3 références ou une mesure avant génération.

## Vérification de rendu
- `src/verify/hair-depth.ts` couvre géométrie (occlusion) et anatomie (cou, yeux) sur scène complète ; le style artistique reste dans `repr/render-verify.ts` (tons, bord rectiligne, taches, palette).
- Limites DÉDUITES (non mesurées sur référence) : 0,03 / 0,5 / 0,6 ; à recaler avec plus de têtes (une seule tête de test, 9 familles × 3 graines).
- Hypothèse : repère hôte = translation + échelle uniforme ; poses avec rotation de l'hôte non supportées.
- Échec connu hors passe : `tests/engine.test.ts` « empreinte de référence de first-eye » échoue déjà sur HEAD (passe 43).
- Suite complète des tests cheveux (> 10 min) non rejouée en entier : seuls les fichiers touchés et de rejeu l'ont été.
