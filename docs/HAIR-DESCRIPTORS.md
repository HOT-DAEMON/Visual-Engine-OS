# Descripteurs au lieu de calques — passe 23

Suite de `HAIR-EXTRACTION-REMAINING.md` (« nouvelles familles ») et méthode `TODO-HAIR-REFERENCE-EXTRACTION.md`. Trous et famille livrée : `HAIR-FAMILY-GAPS.md`. Reste à faire : `HAIR-DESCRIPTORS-REMAINING.md`.
Code : `src/hair-grammar/descriptors/` ; tests : `tests/hair-descriptors.test.ts` (21, ≈ 12 s) ; preuves : `artefacts/hair-descriptors-pass23/`.

## Ce que c'est (et ce que ce n'est pas)
Une référence (ou une coiffure générée) devient un **vecteur de 30 axes**, chacun un `Prop<number>` **observé / déduit / inconnu** (type `structure/state.ts`, avec la raison quand c'est inconnu).
Ce n'est pas un calque : aucun pixel, aucun tracé ne sert à la vérification, seulement des nombres mesurés dans le repère de tête. L'ancienne couche (`faithfulRepresentation`, rubans extraits) garde son rôle de **rejeu fidèle** et n'a pas été modifiée.
Rien de ce qui existait n'a été réécrit : `HairProfile`/`FamilySpec` (plages `R` des mèches), `structureOf`/`verifyStructure`, `verifyRibbon{Geometry,Anatomy,Style}`, `fitYaw`, `registerRepresentation` sont réutilisés tels quels.
Ajouté : ce qui manquait (une plage **mesurée** par axe, une mesure de silhouette commune aux références et aux coiffures générées, l'ancrage indépendant de la pose).

## Repère de tête (indépendant de la pose)
`(s, t)` : `s` = abscisse depuis l'axe du visage, `t` = 0 au sommet du crâne, 1 au menton ; unité = hauteur de tête H. Grille `s ∈ [-1,6 ; 1,6]`, `t ∈ [-0,9 ; 1,9]`, cellule 0,02 H (`mask.ts`).
- Références : `anchorOfProfile(P, axisU)` convertit (u, v) en (s, t) avec les repères `crownV` / `chinV` du profil. Sans repère de visage : **pas d'ancre**, les axes qui en dépendent sont inconnus.
- Coiffures générées : `anchorOfHead(ry, chinY)` (tête du moteur, `DEFAULT_HEAD`).
- Masque d'encre : références = anneaux de ton niveau 1 + masses pleines + rubans (remplissage pair-impair, `addRings`) ; mèches du moteur = union des lames, la couche `back` **moins la silhouette de la tête** (`maskOfLocks`). Un puff n'est donc pas mesuré à travers le crâne.

## Règles « inconnu » (propagées, jamais extrapolées)
| Condition | Axes passés à inconnu | Pourquoi |
|---|---|---|
| image coupée en haut (`cropTop`) | `mass.above`, `mass.peaks`, `mass.peakGap` | la vraie hauteur est hors cadre |
| image coupée en bas (`cropBottom`) | `mass.below` | idem |
| lacet de la tête ≥ 10° (`YAW_MAX`) | `mass.spanW`, `mass.balance`, `mass.symmetry`, `mass.peakGap` | la pose raccourcit les largeurs |
| pas de visage ancré | `mass.above/below/balance/symmetry/lobes/lobeSize/lobeT/peaks/peakGap/fringe`, `lay.hairline` | pas de repère de tête |
| < 30 % des traits ont une extrémité racine nommée | `str.head/body/tail`, `tone.root/mid/tip` | pas de sens racine → pointe |
Les trous (`mass.holes`) comptent l'espace négatif enclos > 0,006 H² (un trou plus petit est du bruit de grille).

## Les 30 axes (`axes.ts`)
Groupes : **masses** (`mass.cover` aire, `spanW`, `above`, `below`, `balance`, `symmetry`, `lobes`, `lobeSize`, `lobeT`, `peaks`, `peakGap`, `fringe`, `holes`, `outline`), **mise en page** (`lay.hairline`),
**mèches** (`str.count`, `len`, `lenP90`, `wid`, `head`, `body`, `tail`, `curv`, `infl`, `flow`, `perGroup`), **matière** (`tone.root/mid/tip/solid`).
- Chaque axe porte `needs` (`none`/`scale`/`face`), `comparable` (`any` : mis en commun entre natures ; `same-kind` : jamais comparé entre natures) et `tol`.
- Natures : `stroke` (traits extraits d'une illustration), `gen-stroke` (rubans générés), `lock` (lames du moteur), `image`. Les statistiques de trait ne se comparent qu'à nature égale : une spirale générée entière (`str.curv` ≈ 75) n'est pas un fragment tracé (8-17).
- Mesures de silhouette vérifiées sur masques **synthétiques exacts** (`tests/hair-descriptors.test.ts`) : disque = π r² ; un disque → 1 sommet, deux disques → 2 sommets, écart horizontal mesuré ; anneau percé → trou mesuré, trou minuscule ignoré.
- Mesures réelles : `ref-h04` (chignons jumeaux) = 2 sommets ; `ref-h14` (afro de face) symétrie > 0,7 ; `ref-02` (3/4) symétrie **inconnue**.

## Modèle de famille (`family.ts`)
`plage(axe) = [min − tol, max + tol]` sur les membres qui connaissent l'axe. Un membre = une référence (`stroke`) ou une graine du générateur. `checkInFamily` rend par axe `in / out / unknown / no-data`, la part d'axes connus (`knownShare`) et :
- `pass` = connu ≥ 80 % **et** aucun axe hors plage ;
- `inconclusive` = connu < 80 % : ni validé ni refusé (BOB et PIXIE en lames : 47 % connus → non concluants, jamais « validés par défaut ») ;
- `distanceToFamily` = dépassement moyen en unités de `tol` (sert à repérer les trous, voir `HAIR-FAMILY-GAPS.md`).

## Tolérances : ce qui est fait et ce qui ne l'est pas
`tol` est un **plancher de mesure**, pas un écart-type. `scripts/hair-grammar/calibrate-tol.ts` publie tol / σ-graines (`artefacts/.../data/tol-calibration.md`) :
16 axes sur 30 ont tol ≥ 1,5 σ ; 4 sans donnée (σ = 0 sur les puffs : `mass.below`, `lobes`, `holes`, `str.infl`) ; **serrés** (0,5-1,5) : `mass.peaks` (1,49), `lay.hairline` (1,36), `mass.peakGap`, `mass.fringe`, `mass.above` (0,6-0,7) ; **trop serrés** (< 0,5) : `mass.cover`, `mass.spanW`, `mass.lobeSize`, `str.count`, `str.curv`.
Ces axes ne passent que parce que les 40 graines membres élargissent la plage. Ils ne sont pas rectifiés : voir le reste à faire.

## Couche de vérification de rendu (géométrie / anatomie / style)
Existante et réutilisée : `verifyRibbonGeometry`, `verifyRibbonAnatomy`, `verifyRibbonStyle` + `verifyStructure`. Les 40 graines de réserve passent les trois (40/40).
Ajoutée : la **vérification dans l'espace des descripteurs** (`checkInFamily`) : une variation doit rester dans la famille, pas seulement ressembler pixel à pixel.
Défaut attrapé à l'œil puis corrigé dans le générateur (pas par la vérification) : voir `HAIR-FAMILY-GAPS.md`, « Défauts trouvés ».
