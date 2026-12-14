# Passe 33 — famille « ondulés à frange rideau » (`wavybob`, `wavylong`)

Branche `feat/hair-grammar`. Reste à faire : `HAIR-PASS33-REMAINING.md`. Méthode : `TODO-HAIR-REFERENCE-EXTRACTION.md` (descripteurs, jamais de calque ; observé / déduit / inconnu).
Preuves visuelles : `artefacts/hair-pass33/` (`planche-wavy.png`, `comparaison-ref06-wavybob.png`, `heads/`, `details/`, `measure/`, `data/`).

## 1. Critique des tâches demandées (avant de les faire)
- « Raie décalée + frange en balayage » : `partOff` existait mais ne décalait que la racine (±0,12 H) ; la frange était un bord DROIT symétrique (t≈0,35-0,41). Ce n'est pas une frange en balayage.
- **La 06 n'a pas une raie « de côté »** : raie lue à +0,08-0,10 H de l'axe (presque centrale), et une frange RIDEAU (bord à t≈0,22 au centre, 0,40 aux tempes). Le libellé de `HAIR-PASS32-REMAINING.md` était inexact ; corrigé.
- « Extraire mèche par mèche » : infaisable sur une illustration (fibres superposées). Granularité retenue : le **groupe** (mèche épaisse) et les statistiques de contour.
- Pixie et ébouriffé : mesurés (contour) mais **non construits** (voir REMAINING) : un modèle de désordre contrôlé n'existe pas, le fabriquer sans vérification serait de l'hallucination.

## 2. Mesures (`scripts/hair-grammar/measure-pass33.py`, JSON `data/measure-refs-pass33.json`)
Silhouette sur fond uni, repère anisotrope tête → moteur (Hy = (menton − yeux)/0,496, Hx = largeur visage/0,78). Étiquettes : **observé** (pixels), **déduit**, **inconnu**.
| Réf. | sommet (H) | ourlet g / d | onde σ (H) | λ (H) | note |
|---|---|---|---|---|---|
| 06 carré | −0,307 | 1,04 / 1,05 | 0,024 | 0,37 | contraste racine → pointe ×1,7 (observé) |
| 53 carré | −0,245 | 1,19 / 1,23 | 0,022 | 0,39 | |
| 44 | — | 1,15 | 0,035 | 0,32 | désordre 0,10 |
| 10 | −0,325 | 1,16 | 0,025 | 0,57 | désordre 0,065, rugosité 1,37 |
| 19 long | — | 1,22 / 1,63 | 0,038 | 0,33 | tête inclinée 22° : contour seulement |
| 32 pixie | −0,449 | — | — | — | 3/4 : mesures verticales seulement |
**Lus à l'œil (±0,03 H), 06 seule** : raie, bord de frange. **Inconnus** : nuque, profondeur, racines cachées. **Biais** : visages d'anime plus larges et yeux plus bas que le moteur → ±5 % sur les descripteurs verticaux.

## 3. Ce qui a été construit
**Moteur de mèche (`strand/geometry.ts`)** : `SwingOpts` (onde le long de la mèche : amplitude, cycles, phase, début, flick de pointe). L'amplitude est plafonnée par `maxSwingAmp` (rayon de courbure ≥ 1,3 × demi-largeur) : une onde ne peut pas faire de boucle. Sans `swing`, octets identiques.
**Matière (`strand/material.ts`, `cel.ts`)** : `cgrow` (croissance du contraste racine → pointe, ×1,7 mesuré sur 06), `hlLen` (allongement du reflet le long de la mèche), `depth` (gris retiré aux plans de fond : rideaux 1, couronne 0,6, frange avant 0).
**`sleek`** : `SweepSpec` (frange rideau : racines à la raie au sommet, arcs sur le dôme, bord `open` → `edge`, pointes jusqu'aux tempes), `WaveSpec`. Raie des ondulés : trait sombre fin effilé. Sans `sweep`/`wavy` : octets identiques (empreintes figées du carré et de `sleek` vertes).
**Reflets ondulés** : plus de bande rectiligne commune (rendu : « autocollant ») ; chaque mèche porte un filet allongé (`hlLen` 3-4,5, largeur 0,3) qui suit son onde.
**Nuque (correctif demandé)** : le « drapeau » derrière la tête était la masse de nuque (`jawBacking`) : un aplat à bas rectiligne peint en 3 marches horizontales. Pour les ondulés : ourlet en 5-8 pointes irrégulières (`napeHemOffset`, jamais plus bas que l'ourlet latéral), coins du bas arrondis, 14-17 mèches verticales effilées qui suivent l'onde, du plus sombre (haut, ombre de la tête) au plus clair (ourlet). Le carré (`bob`) garde sa nuque en 3 marches (empreintes de test inchangées) : **non migré**.
**Famille `wavy/`** : `spec.ts` (`sampleWavy(seed, 'bob'|'long')`, flux PRNG `seed × 9973 + 331` séparé ; `wavyToSleek` = `bobToSleek` + sweep/wave/matière), `refs.ts` (plages sourcées, étiquetées), `verify.ts` (voir § 4). Enregistrée dans `puff/generated.ts` : ids `gen:wavybob:<graine>` et `gen:wavylong:<graine>`, provenance PROVISOIRE.

## 4. Vérification (quatre couches, sur la SORTIE)
| Couche | Contrôle |
|---|---|
| Géométrie | anneau de nuque simple ; aucune mèche ne se recoupe (polyligne ouverte, `maxSwingAmp`) ; couche rubans du moteur |
| Anatomie | la frange couvre les tempes (pointe externe ≥ 0,30 H) ; bord ≤ 0,50 aux tempes (yeux) ; règles de `verifySleek` (bord ≤ 0,44 au centre) |
| Style | bandes de ton, reflets plus clairs que le corps (`verifySleek`) ; l'alignement en bande de calotte est désactivé pour `wavy` (pas de bande commune) |
| Famille (espace des descripteurs) | bord centre / tempe, ouverture du front ≥ 0,05, onde de l'axe (écart à une parabole) ∈ [0,002 ; 0,06] H, raie, ourlet, plages de `WAVY_RANGES` |
**Couche rendu** (`scripts/hair-grammar/lib-render-verify.ts`) : seuils `wavybob` / `wavylong` fixés APRÈS mesure sur 24 graines × 2 visages (48 rendus par famille) : 1 composante, ≤ 22 px de trou, asymétrie ≤ 0,10, blanc ≤ 0,28 %, aucun défaut. Chiffres dans le commentaire du fichier.
Tests : `tests/hair-wavy.test.ts` (12 tests : plages ⊂ mesures JSON, 60 graines × 2 longueurs sans défaut, le vérificateur MORD sur 6 défauts injectés, pas de boucle au maximum d'onde, nuque sans drapeau, rendu 2 visages × 6 graines × 2 familles). Régression : `hair-sleek`, `hair-bob`, `hair-pass32` verts.

## 5. Bilan honnête (voir la planche)
Réussi : frange rideau depuis la raie, front ouvert au centre, ondes sans boucle, nuque en mèches, variété (raie à gauche ou à droite, ourlet, onde). **Pas atteint** : la richesse de la 06 (boucles qui se retournent, mèches volantes, volume, dégradé doré). Les cheveux restent des polygones à un gris (cel-shading) ; la palette hôte limite le blond. Détails dans `HAIR-PASS33-REMAINING.md`.
