# Moteur capillaire — reste à faire après la passe 13, par composant

Bilan : `HAIR-PASS13.md`. Reprend `HAIR-PASS12-REMAINING.md` (inchangé pour ce qui n'est pas cité ici).
Statuts : FAIT · PARTIEL · NON FAIT (raison) · DÉCIDÉ DE NE PAS FAIRE (raison). Rien n'est « fait » sans preuve (tests, planches, JSON).

## Coupes
- Carré (`bob`) : PARTIEL. Écart à la réf. 06 passé de 35 % / 31 % à ≈ 15 % (sommet 0,80–0,82 contre 0,954 ; demi-largeur 0,76–0,95 contre 0,97). Retombée et bas conformes. Verdict 17/24 (rapport dominante/seconde 1,01–1,15, surtout de profil). Esthétique : le tourbillon du dessus se lit comme une touffe de pointes sombres, pas comme des boucles lisses (essai : frange plus large, sans éclat : sans effet visible, annulé). NON FAIT : boucles (mèches en S régulières), volume latéral manquant.
- Pixie fidèle (`PIXIE_CROP`, réf. 32) : PARTIEL. Front dégagé et dessus relevé atteints ; verdict G/A/S + latéral après réparation 17/24 (échecs : croisements francs par mèche 3,2–3,6 au-delà du seuil, calotte 0,35 à 0°, un cas d'axes qui se coupent). Non mesuré : épi en 3/4 (ancre d'axe incertaine).
- Lob à frange rideau (`LOB_WISPY`, réf. 28) : PARTIEL. 24/24 valides, frange couvre le front. Ancres LUES (fond noir : aucune règle de segmentation), pas mesurées. Les bords des nappes de couverture forment un léger escalier à la silhouette ; pas de mèches folles fines flottantes ni de lunettes (accessoire).
- Hime à frange mesurée par la réf. 50 : la frange de la réf. 50 est à −0,07 H (médiane, −0,10…−0,02) contre −0,085 pour le moteur et −0,112 pour la réf. 47 : la `HIME` couvre ce cas ; aucune nouvelle coupe. NON FAIT : la réf. 50 est un gros plan 3/4 incliné (≈ 13°), demi-largeurs non exploitables.
- Tresses, queue, chignons : inchangés en forme ; `sideCover` ajouté (couverture latérale 0,65–0,79 → ≥ 0,99 à ±90°). Tresse plaquée, 4–5 brins, queue basse/latérale, chignon bas, afro, dreads : NON FAIT (inchangé).

## Vérification
- `anat.lateral` est OPT-IN (`VerifyOpts.lateral`, seuil 0,9) : pas de défaut par défaut pour ne pas changer les verdicts existants. NON FAIT : l'activer partout et ajouter une correction `FIXES` (la réparation signale mais ne corrige pas un crâne nu ; la correction passe par la définition du profil).
- La coupe `tousled` à ±90° : couverture 0,72, non corrigée (hors des coupes de cette passe). NON FAIT.
- Échecs documentés dans `07-verification-geometrie-anatomie-style.json` (raisons par graine/lacet) ; aucun seuil assoupli. NON FAIT : corrections de réparation pour « rapport dominante/seconde » et « lames dégénérées » (carré, shag, pixie_crop).
- Hiérarchie : `COVER_LABELS` exclut `nape` et `side` — la `nape` du `PIXIE` aussi. À rendre explicite par un drapeau de famille (`cover`) plutôt que par une étiquette : NON FAIT.
- Le vérificateur de style ne mesure toujours pas la ressemblance à une référence (les descripteurs de `measure-cuts.py` ne sont pas branchés comme contrôle) : NON FAIT.

## Mesure des références
- Mesurées pixel à pixel : 06 (corrigée), 32 (partielle), 47 (frange), 50 (bas de frange, `measure-ref50.py`), 04 (chignon gauche, passe 12). NON mesurées : 28 (fond noir = cheveux noirs ; ancres lues), 04 hors chignon, tresses 09/33/55, queue 12, chignons 15/21/47/48 : NON FAIT, nécessite un modèle de segmentation cheveux (dépendance non acceptée sans accord) ou une segmentation manuelle assistée.
- Ancres (œil, menton, axe) posées à la main (±5 px) : NON FAIT, détection automatique.

## Intégration
- Flux de production (`renderHair`) : PARTIEL (passe 14 : champ de schéma `hair.reference` + branchement FAIT pour les représentations fidèles, voir `HAIR-REPR.md` ; l'assemblage de `HairGeometry` complet (`base`, calotte, limites, côtés) reste NON FAIT, voir `HAIR-REPR-REMAINING.md`). État AVANT la passe 14 : NON FAIT. Le pont `grammarToHairLocks` produit des `HairLock` valides pour `bob`, `pixie_crop`, `lob_wispy` (test contrat), mais `HairGeometry` contient aussi `base`, calotte, limites et côtés que la grammaire ne produit pas, et le schéma `HAIR_STYLES` n'a pas de champ pour choisir une coupe de grammaire. Plan : champ de schéma optionnel (absent = rendu identique octet pour octet) + module qui assemble `HairGeometry` depuis les mèches (la calotte vient du moteur principal). À faire avec l'audit des paramètres du schéma (tests d'orphelins).
- Roulis, tangage, vent non validés sur les nouvelles coupes ; seul le lacet l'est. Teintes à racine et barbe non testées.

## Passe 14
Suite : `HAIR-REPR-REMAINING.md` (mesure des réfs 28, tresses, queue, chignons : toujours NON FAIT).

## Dette préexistante (non traitée)
- Délais de 30 s dans `tests/hair-engine-part.test.ts` et `tests/hair-engine-art.test.ts` (raie) : inchangés. `scripts/artefacts-figure-perf.ts` importe `/tmp/orig/...` absent (TS2307). La dette `bob.ts` (`lift1` dupliquée) est corrigée.
