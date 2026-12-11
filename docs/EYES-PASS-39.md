# Yeux — passe 39

Cinq points du « reste à faire » de la passe 38. Chaque conclusion est **mesurée** (script, test, artefact) ; ce qui n'est pas résolu est dit en § 7.
Artefacts : `artefacts/eyes-pass39/` (planches + `rapport.json`) ; script `scripts/artefacts-eyes-pass39.ts <a|b|c>` ; tests `tests/eye-pass39.test.ts`.

## 1. Œil #23 : la cause n'était pas l'aplatissement, mais l'estimateur

Constat de la passe 38 : #23 (famille `slit-sunburst`, densité 0,95) passe de 1,68 à 1,96 quand `fibreFlatten` passe de 0 à 1.

| Hypothèse | Test | Résultat |
|---|---|---|
| Trop de fibres à ρ = 0,5 (saturation) | œil de contrôle (fibres seules) × densité 0,3 → 1,0 × aplatissement 0 / 1 | **Rejetée** : l'aplatissement baisse la croissance à toutes les densités (1,68 → 0,95 à 1,0) |
| Un composant masque le comptage à ρ = 0,5 | ablation un à un sur #23 | **Partielle** : retirer cryptes + paillettes fait passer la densité de 0,286 à 0,353 pics/° |
| Le rapport de DEUX anneaux est trop bruité | ajustement d'une droite sur 7 anneaux (0,50 → 0,90) | **Confirmée** : #23 1,84 sans, **1,70 avec** aplatissement (le sens correct) |

À l'image (`03-yeux-23-et-71.png`) l'aplatissement rapproche bien les fibres de la pupille. Le défaut était la mesure : deux anneaux extrêmes portent tout le bruit de comptage de leurs extrémités.

Changement (`scripts/eye-refs/extract_iris_atoms.py`, `fibre_rings`) : 7 anneaux, `growth` = rapport des valeurs **ajustées** ; l'ancien rapport reste exporté (`growthEnds`). Références recalculées (`measures-iris-fibres.json`) :

| | médiane | max |
|---|---|---|
| ajusté (`growth`) | 1,03 | **2,04** |
| deux anneaux (`growthEnds`) | 0,98 | 1,80 |

**Conséquence assumée :** le seuil du contrôle de rendu `fibres-density-growth` passe de 1,8 à 2,04 (`FIBRE_GROWTH_FIT_MAX`). Ce relèvement vient du changement d'estimateur, pas de #23. `FIBRE_GROWTH_MAX` = 1,8 reste le seuil de la **fourche** (multiplicateur géométrique `1 + rate`, comparé au rapport des extrémités) : la garde n'est pas assouplie.
Galerie 2 (76 yeux mesurables) : médiane ajustée 1,21, max 1,76, **0 au-dessus de 2,04** ; avec l'ancien estimateur seul #23 (1,96) dépasse 1,8.

## 2. Œil #71 : famille `teal-gem` sans aplatissement

#71 (hors familles photo) : 2,20 ajusté / 1,95 deux anneaux. `fibreFlatten: 1` ajouté au détail de `teal-gem` (`eye-iris-families.ts`) → **1,19 / 1,11**. `prism` et `frost` sont sous la borne sans lui : non modifiées.

## 3. `eyeShade` : défaut, fini `cel`, fini `flat`

- **Adopté par défaut** : `eyeShade` absent = `'head'` ; `null` = comportement d'avant (octet pour octet, test).
- **Fini `cel`** : la teinte n'avait **aucun effet** (0 visage sur 8) car `flattenEye` vidait l'apparence ; or c'est le fini où l'ombre est un aplat visible. Désormais seule `light.shadow` survit à `flattenEye` (`flat-finish.ts`).
- **Défaut de la passe 38 corrigé** : l'apparence minimale `{ light: { shadow } }` dessinait un **liseré translucide** de bord inférieur (`rimStrength` par défaut 0,35 → trait d'opacité 0,19), contrairement à « aucun effet ». Les yeux reçoivent `rimStrength: 0`, et le liseré est interdit en fini plat / cel (`globe-inner.ts`).
- **Fini `flat`** : l'encre de paupière est **conservée**, c'est conforme aux références : encre neutre mesurée (`measures-ink.json` : 12 `#020202`, 13 `#000000`, 17 `#3f363b`), aucune ombre de peau à teinter. Test : SVG identique avec ou sans `eyeShade`.
- Mesure (12 graines × 2 finis, rendu compilé) : écart entre la teinte des ombres rendues et l'ombre de la tête : **médiane 0,57°, max 2,13°** (tolérance de contrôle 8°).
- Les **lumières** (bombé de la paupière inférieure) restent teintées par la peau : le contrôle ne porte que sur les tons d'ombre (luminosité ≤ 0,5).

Couche de vérification (`scripts/lib/verify-eye-shade.ts`, fonction pure + preuve rendue) : `geometry/eye-shade-structure-kept` (SVG identique hors couleurs), `style/eye-shade-flat-kept` (aucun dégradé ni filtre en plus), `anatomy/eye-shade-consumed` (paramètre lu, pas orphelin), `anatomy/eye-shade-hue-matches`. Contrôles négatifs dans les tests.

**Régression visuelle :** avec `eyeShade: null` les 34 cas reproduisent leurs références (34/34) ; avec le défaut, les différences sont dans la bande des yeux. Références régénérées (`npm run regress:update`), 34 `exact` ensuite.

## 4. #14 et #31 : l'énergie radiale hors fibres, ce sont les facettes

Famille `frost` (facettes de gemme, référence 07). `removedShare` était trompeur (négatif : les facettes **masquent** les fibres). Nouveau : **résidu après retrait** (`fibreAttribution(eye, light, true, true)` → `residuel`, `explique`).

| œil | part hors fibres | sans facettes | sans `layers` | sans bulles |
|---|---|---|---|---|
| #14 | 0,399 | **0,117** | 0,444 | 0,386 |
| #31 | 0,231 | **0,039** | 0,318 | 0,253 |

Les arêtes radiales des facettes sont voulues (gemme) : **aucun correctif moteur**. `layers` ne contribue pas (le résidu monte).

## 5. Relief 04K mesuré sur les références

Détecteur `relief_coherence` (même code pour références et moteur) : un biseau éclairé rend **asymétrique** la dérivée tangentielle du passe-haut ; l'asymétrie par secteurs de 15° suit `A·cos(φ − ψ)` quand la lumière est cohérente. Signature : `r² ≥ 0,2` **et** `ψ − azimut du reflet = 90° ± 40°`.

| | résultat |
|---|---|
| références mesurables (n = 7) | **0 détectée** ; r² max 0,064, médiane 0,045 |
| moteur, force 0 / 0,05 / 0,1 | 0 détecté sur 4 graines |
| moteur, 0,2 / 0,3 | 2 / 4 et 3 / 4 |
| moteur, ≥ 0,5 | 4 / 4 (largeur 0,7) |

`RELIEF_STRENGTH_NATURAL_MAX` : 0,8 (« réglé à l'œil ») → **0,2** (mesuré). Le contrôle de style `relief-strength-natural` reste un avertissement.
Limites : le détecteur exige un reflet dans l'iris (3 références sur 10 écartées : rayon < 60 px ou pas de reflet) ; la signature est calibrée sur le biseau du moteur : un relief d'une autre nature (dégradé doux) dans une référence ne serait pas vu. 0,2 est donc un plafond prudent.

## 6. Vérifications

- `tests/eye-pass39.test.ts` (10 tests) ; `eye-pass36` / `eye-pass38` mis à jour (constantes, défaut `head`, `rimStrength`, graine 11 de l'œil historique : 2,4 > 2,04 ; la graine 33, 1,85, n'est plus signalée).
- Rejeu final (après la dernière modification) : **198 fichiers** (tout ce qui génère un visage ou des yeux, plus head, pupil, iris, verify, svg, figure, skull, ear) : **196 verts, 2 avec échecs attendus** (`it.fails` des cheveux), 0 échec réel ; `npm run regress` : 34 `exact` ; typecheck : aucune erreur dans les fichiers touchés. `tests/face-variety.test.ts` (arrivé avec la grammaire du nez) : ses 9 empreintes « sans option » changeaient à cause du défaut `eyeShade` ; elles sont retrouvées avec `eyeShade: null` (le test l'isole désormais : il prouve que `variety` ne change rien, indépendamment de la teinte d'ombre). `hair-pass28` (17) et `nose-grammar` (64) verts. **125 fichiers non rejoués** (cheveux 53, corps 25, nez 16…), qui ne génèrent ni visage ni yeux : attendus inchangés, non vérifiés.

## 7. Non résolu

- Le rapport de deux anneaux garde son rôle pour la fourche ; l'ajustement ne dit rien des yeux sans fibres peintes.
- Les cryptes et paillettes abaissent encore le comptage de pics à ρ = 0,5 (§ 1) : l'ajustement l'atténue, ne le supprime pas.
- Reflet cel des mèches (`hair-lock.ts:114`) : **non touché**, à l'auteur des cheveux (`tests/hair-cel-band-fragments.test.ts`, `it.fails`).
- Relief : aucune référence ne porte de biseau ; la force utile reste un choix de style, sous 0,2 pour rester cohérent avec elles.
