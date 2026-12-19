# Passe 41 — l'ourlet des carrés : ce qui a été fait

Branche `feat/hair-grammar`. Continue la passe 40 (`HAIR-PASS40*.md`). Mesure : `HAIR-PASS41-MEASURE.md` ; reste à faire : `HAIR-PASS41-REMAINING.md`. Preuves : `artefacts/hair-pass41/`. Tests : `tests/hair-pass41.test.ts`.

## Pourquoi ce chantier (audit critique avant de coder)
Le rendu « mécanique » vient en partie du BAS des carrés : un peigne de pointes aiguës (~12 pointes/H, 59 % aiguës) alors que le bas de la réf. 06 est une courbe lisse à quelques marches (3,5 pointes/H, 0 % aiguë). Les autres pistes du TODO n'étaient pas prioritaires : le pixie n'est qu'en partie codé, la migration hime/chignons/puff vers `SleekSpec` est un chantier à part, la rotation de tête n'a pas de référence mesurée.
Ablation (cf. MEASURE) : ce ne sont NI l'ondulation NI l'amplitude de bord qui faisaient le peigne, mais (1) les queues pointues des rideaux et (2) `forkLocks` (fourches de longs cheveux, qui se déclenchaient aussi sur un carré).

## Modèle : `HemSpec` (OPTIONNEL, `sleek/hem.ts`)
`{ cap, tail, stepAmp, offs }`. `cap` ∈ [1,9 ; 3,2] : exposant du bout (super-ellipse ⇒ bout arrondi, plus `cap` est grand plus il est carré), `tail` ∈ [0,03 ; 0,085], `stepAmp` ∈ [0,012 ; 0,035] H (marche entre paquets, observé 0,012–0,030), 6 couches regroupées en 2–3 « paquets » adjacents. PRNG neuf `seed×6007+4409` tiré APRÈS tout le reste ⇒ aucun tirage existant ne bouge.
- `hemRetreat` recentre sur la couche la plus longue : le bas visible ne descend pas plus bas qu'avant.
- `ClumpOpts.tipShape` / `LockOpts.tipShape` (`hime/clump.ts`, `strand/geometry.ts`) : bout en super-ellipse. Absent = fuseau d'avant, octets identiques.
- `outline.ts` (`curtainLocks`) : `tipT` issu du retrait par couche, `tail` et `tipShape` du `hem`.
- `bob/spec.ts` : `hem` posé APRÈS le calibrage de `sideFlare` (sinon l'évasement change et le rejeu casse). Le carré ondulé et l'ondulé long passent par `bobToSleek` : ils en profitent (voulu, la 06 est un carré ondulé).
- `fall.ts` : plus de fourches si `hem` (un carré est coupé net). Le long droit `sleek` n'a pas de `hem` : inchangé.

## Vérification (3 couches, `verify41.ts`, branchée dans `verifySleek`, active seulement si `hem`)
- **Style** : bout arrondi (largeur à u = 0,97 / largeur max ≥ 0,4 ; avec hem p05 = 0,56 carré / 0,75 ondulé, sans hem médiane 0,22–0,39).
- **Géométrie** : marche entre couches voisines ≤ 0,09 H (mesuré ≤ 0,080 avec hem) ; plages `cap`/`tail`/`stepAmp` ; contour sain, bouts sous la racine.
- **Anatomie** : bas ≥ 0,1 H sous la mâchoire.
Balayage : 0 remarque sur 600 specs avec hem ; contrôles négatifs : bouts pointus déclarés avec hem refusés 60/60 (style).

## Rejeu
Sans `hem` : octets identiques à la passe 40. Les empreintes des tests 36–40 ne sont PAS modifiées ; seuls les helpers de rejeu retirent `hem` (`hem: undefined`).
Résultat : 77 tests verts (pass 32, 35–41) ; `tsc --noEmit` : 9 erreurs, les mêmes avant et après, aucune dans `src/hair-grammar`.
