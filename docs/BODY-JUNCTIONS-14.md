# Itération 14 — critère jambes (fissure), empreintes `figure-layers`, col sur cou fin (corrigé), cou d'enfant

Part de `BODY-JUNCTIONS-13-REMAINING.md`. Planches : `artefacts/body-14/` (README). Reste à faire : `BODY-JUNCTIONS-14-REMAINING.md`. Règle : une fonctionnalité n'est comptée que si elle a une image ET une mesure ; ce qui n'en a pas est dans le REMAINING.

## 1. Critère jambes : le contrôle de trous est aveugle à une fissure (corrigé par un second contrôle)
`legs3d.sty.no-translucent-hole` compte les pixels partiellement couverts (0,04 < alpha < 0,9) sans pixel transparent à ±2 px. Négatif réel (`scripts/lib/leg-crack.ts` : la peau `leg.env.L` coupée en deux au genou, fente de N pixels, `adultMale`, jambes seules à 520 px) :

| fente | trous | verdict de l'ancien contrôle |
|---|---|---|
| 0,3 px | 0 | refermée par le fondu de peau |
| 1 px | 1 | passe |
| 2 px | 14 (0,072 %, seuil 0,1 %) | passe |
| 4 et 8 px | 0 | passe : la fente rejoint le fond, donc n'est plus « intérieure » |

- **Correction** : `legDip` (`src/verify/legs3d.ts`) : par jambe et par rangée, `couverture(y) / min(couverture(y−3), couverture(y+3))`, minimum sur la jambe ; contrôle `legs3d.geo.silhouette-continuity`, seuil `LEG_DIP_MIN = 0,88`. Le compteur est extrait en `interiorHoles` (logique inchangée).
- **Calibrage** : 13 archétypes sains 0,918 (`baby`) à 0,988. Fissure ≥ 3 px détectée sur 6 archétypes sur 7 testés (adultMale 2 px : 0,755 ; 4 px : 0,353). **`baby` : inchangé (0,918) de 1 à 3 px, 0,870 à 4 px** (marge ≈ 0,01) ; cause probable (muscles qui recouvrent la fissure) non vérifiée. Une fissure de 1 px n'est pas détectée.
- **Tests** : `tests/body-14.test.ts` (adultMale et child : sain sans échec, fissure de 4 px → `silhouette-continuity` ; et la limite documentée : le contrôle de trous ne voit pas la fissure). `body-legs3d` 21/21 avec le nouveau contrôle. Planche `02`.

## 2. Empreintes `figure-layers` comparées à un état antérieur
`figure-golden.json` a été régénéré trois fois depuis `3a0bcf4` ; les hash `svg` et `body` des 7 cas ont changé, `lit` et `cast` non. Un golden qui passe ne prouve donc que « couches ≡ rendu monolithique ». Comparaison en pixels (`scripts/body-14/fingerprint-dump.ts`, ancien état en worktree) :

| cas | pixels modifiés | modifiés fortement (> 24/255) | rangées fortes (sur 420) |
|---|---|---|---|
| c1 très musclé | 4,50 % | 0,09 % | 16–93 |
| c2 femme | 1,07 % | 0,09 % | 16–131 |
| c3 corpulent | 7,25 % | 0,07 % | 16–165 |
| c4 enfant | 0,59 % | 0,06 % | 19–30 |
| c5 mince | 4,99 % | 0,09 % | 15–108 |
| c6 muscle | 4,45 % | 0,07 % | 17–93 |
| c7 corps seul | 3,49 % | 0,08 % | 16–125 |

Les écarts forts sont sur la pente des trapèzes (planche `03`), cohérent avec la seule modification du profil de coque du haut du tronc ; le reste est un écart d'ombrage faible. Limites : 7 cas, un hôte ; l'écart faible (jusqu'à 7 %) n'est pas attribué ligne à ligne.

## 3. Col sur cou fin (hôte 7) : défaut réel, corrigé
**Diagnostic** (`TRUNKDBG` temporaire, retiré) : hôte 7 demi-largeur de cou 59 contre 103 (hôte 11) ; entre `yt` et `base` le bord monte de 18,8° sous l'horizontale (hôte 11 : 28,7°), entre `base` et `yk` 29,4° dans les deux. La clé `base` (0,38 × x.acr) a été calibrée sur ref-02/04 ; elle n'est pas touchée. Le critère de marche (divisé par la largeur du cou) exagère le défaut sur un cou fin, mais le défaut existe : angle minimal du bord 16,8° (hôte 7) contre 21,0–21,9° (hôtes normaux).

**Correction** (`src/body/volume/trunk.ts`, paramètre `torso.neckFlare`, défaut 1) : les clés `yt0`/`yt` suivent la droite d'épaule déjà calibrée prolongée vers le haut du cou (comme les fibres du trapèze). Coefficient `thin` = 0 dès `baseHalf / x.acr ≥ 0,215`, 1 à `≤ 0,205` (seuils empiriques). **Hôtes 3, 11, 42 : les 13 archétypes ont un coefficient 0, géométrie identique** (test par hash des volumes). Un premier seuil plus large (0,25/0,20) modifiait `veryMuscular` et `muscular` sur des hôtes normaux et faisait passer `teenFemale` de 8,6 à 9,9 % : rejeté.

**Hôte 7, marche en % (seuil 8,5 %), `neckFlare` 0 → 1** : adultMale 13,1 → **8,3** · thin 11,1 → **7,4** · muscular 11,9 → **8,3** · veryMuscular 14,1 → **8,2** · elderMale 9,9 → **7,4** · teenMale 13,4 → 9,8 (échoue) · obese 11,0 → 8,5 (échoue de peu). Non touchés : baby 10,0 (échoue) · child 13,8 (échoue) · teenFemale 8,6 (échoue de peu) · toddler 7,4 · adultFemale 8,4 · elderFemale 6,2. **Avant : 10 archétypes sur 13 échouent ; après : 5.** Pincement inchangé.
- Test : `body-13` convertit le `it.fails` de l'hôte 7 en `it` (**marge de 0,2 point, moins d'un pixel : 1 px = 1,2 % de la largeur du cou**). Négatif réel par paramètre dans `body-14` : `neckFlare = 0` (ancien profil) échoue `neck.sty.no-collar-step`, `neckFlare = 1` passe. Le cou-crayon × 0,6 échoue encore (9,1 %) avec la correction : c'est la normalisation du critère, l'angle minimal du bord y est de 21,4° (15,8° avant).
- **Critères essayés et rejetés** : angle minimal absolu (sains jusqu'à 18,3° : `teenMale`, `veryMuscular` ; ancien hôte 7 : 16,8°, marge nulle) ; creux relatif de l'angle (teenMale sain 8,0 contre 8,7 pour l'ancien hôte 7). Aucun n'est dans le code ; `scripts/body-14/collar-angle.ts` reste comme outil d'investigation.
- Visuel (planches `01a`, `01b`) : amélioration réelle mais modeste, comme pour l'itération 13.

## 4. Cou d'enfant : mécanisme posé, valeurs non mesurées
`src/body/age-neck.ts` : `ageNeckScale(âge)` (nœuds 0,5 an → 0,55 · 3 → 0,7 · 8 → 0,85 · 15 → 0,95 · 18 → 1) et `withAgeNeck(face, âge)` sur `face.neck.length`. Mesuré : `neck.length × s` raccourcit menton → base proportionnellement, `baseHalf` ne bouge pas. **Facteurs = canon artistique, aucune référence mesurée de cou d'enfant dans le dépôt.** Adulte = facteur 1, objet inchangé.
- Menton → base (hôte 11, en h) : adulte 0,156 · baby 0,073 · toddler 0,100 · child 0,128 (`age-shot.ts`).
- Effet visible de dos (distance du minimum du cou à la rangée où la largeur double, px à 900 px de large) : baby 161 → 131 (−19 %), toddler 158 → 138 (−13 %), child 154 → 145 (−6 %) : bien moins que les −53/−36/−18 % de l'ancre (la coupe de nuque cache le haut). Planche `04`.
- Branchement : `bodyHost(seed, âge?)` et `backFigure(…, { ageNeck })` en option ; **rien n'est appliqué par défaut** (le banc continue de poser le cou adulte).
- Tests : monotonie, adulte identique, ordre baby < toddler < child < adulte (`body-14`).

## 5. Vues de face, profil, trois quarts arrière du col : constat, pas de correction
`backFigure` accepte maintenant `noClip` et `viewClip` (coupe de la tête en h sous `chinY`). Sans coupe, la tête 3D apporte son bloc de cou à base plate, qui recouvre le trapèze (planche `06a`). Coupée à `chinY + 0,01 h` le corps réapparaît mais le cou de la tête est plus sombre que celui du corps : couture de teinte nette (`06b`) ; en profil le décalage tête/corps n'est pas résolu (`05`). **Aucune mesure du col dans ces vues n'est posée.**

## 6. Tests exécutés
`body-14` (15), `body-13` (4), `figure-layers` (9, golden inchangé), `body-back` (11), `body-legs-ref02` (3), `body-pixel` (6), `body-profile` (10), `body-shoulder`, `body-legs3d` (21) : 9 fichiers, 91 tests verts. `tsc --noEmit` : 7 erreurs avant le rebase sur `origin/feat/hair-grammar`, 6 après (un commit distant en a corrigé une), toutes dans des fichiers étrangers à l'itération ; après le rebase, `body-14` et `figure-layers` relancés : 24 tests verts. **Non exécuté** : le reste de la suite.
