# Restes — grammaire des nez et variété du visage (8 déc. 2026)

Documents : `NOSE-GRAMMAR.md`, `FACE-VARIETY.md`. Ce fichier liste ce qui n'est **pas** fait, par composant, les limites mesurées et les défauts trouvés.

## 1. État des campagnes de `TODO-RENFORCEMENT.md`

| Campagne | État | Preuve |
|---|---|---|
| NOSE-RND-01 déterminisme | fait | `nose-grammar.test.ts` (dont le garde-fou des flux indépendants) |
| NOSE-RND-02/03 couverture | fait | tests + `rapports/couverture-des-plages.json` |
| NOSE-RND-04 diversité visuelle | fait (silhouettes) | test : 10ᵉ centile ×1,5, médiane ×1,3 |
| NOSE-RND-05 corrélations | fait | 8 tests de corrélation |
| NOSE-RND-06 familles | fait | 14 tests (moyenne d'un axe définissant, écart à la famille droite, famille dévié) |
| NOSE-RND-07 asymétries | fait | 5 tests (parts par amplitude, côté dominant, option) |
| NOSE-RND-08 combinaisons extrêmes | fait | 1 000 nez × 3 amplitudes, 0 erreur ; mais `extreme` : 7 % hors `verifyFace` |
| NOSE-GEO-01/02 | fait | silhouette simple, narine dans l'aile, nez sous la lèvre |
| cohérence anatomique (demandée dans la consigne, sans identifiant dans le document) | fait | 9 règles d'anatomie (bornes non mesurées sur sujets réels) |
| NOSE-ROT-01 rotation | **partiel** | planche `06` + `verifyProfile` ; **pas** de test automatique multi-vues |
| NOSE-VIS-01 régression visuelle | **partiel** | 6 axes testés en pixels ; pas de régression image par image des familles |
| NOSE-PERF-01 | fait (mesure) | `rapports/performance.json` ; pas de test de seuil (instable) |

Les campagnes de la section « autres composants » du document n'existaient pas ; la couverture et la visibilité sont les nôtres.

## 2. Restes par composant

| Composant | Reste |
|---|---|
| nez | `nostrils.opening` discret (128 px, plafonné par la visibilité) ; `dorsum.curvature` agit seulement de profil ; `dorsum.deviation` et `nostrils.visibility` non tirés (surcharges nulles) ; familles droit / grec / aquilin / busqué / tombant **voisines de face** (leur signature est de profil) |
| nez, moteur `structured` | plancher 0,17 sur `nose.length` conservé en `canon` (levé seulement en `free`) |
| menton | `chin.form`, `symphysisWidth`, `symphysisDepth` non tirés (visibles, absents de la table de visibilité : à mesurer) |
| bouche | `mouth.fit` visible non tiré (changerait la largeur relative à la mâchoire) ; `gums`, `tongue` invisibles ; en `classic`, 12 axes sur 18 restent sans effet |
| oreilles | couverture médiane 0,32 : ancrages (`anchors.*`), `style.*`, `surface.*` visibles mais non tirés ; 17 axes de morphologie encore sous 150 px |
| **cou** | **37 axes sur 50 figés en `wide`** : seule `neckVariety` est activée ; non traité |
| **`deform`**, `headPose` | **non traités** (12/12 et 1/1 figés) |
| cheveux, peau, lumière | hors périmètre |
| tête 3D | **fini `sculpted` : traité** (`docs/NOSE-3D-REGIONS.md`, planches `artefacts/nez-3d/`) : lobule, parois, ailes par côté, narines gauche / droite lus sur la géométrie 2D. Restes : fini `veil` inchangé (non migré) ; narines peintes et non creusées ; `tip.point` / `tip.cleft` prouvés seulement sur lobule moyen à grand ; relief 3D de la sous-face ne lit toujours pas `cleft` ; 9 cas extrêmes / 1 000 échouent encore des règles du nez 3D (liste dans `NOSE-3D-REGIONS.md` § 6-7) |
| fini `sculpted` | pas d'activation par défaut ; contraste des narines < 1,5 sur 5 peaux très sombres sur 1 000 (avertissement `nose-morph-nostril-contrast`) ; lueur bleutée du matériau de peau sur la graine 118, déjà présente avant |
| `variety` | retire des zones sans éliminer tous les cas : `extreme` 7 / 100 hors `verifyFace` (`ear-vertical-order` ×2, `structure-groove-outside-nostril`, `nose-lit-single-mass`, `neck-between-chin-and-jaw`, `nose-lit-cavity-deeper`, `nose-relief-slope` ×2, `boundary-clears-ear`) ; `wide` 1 / 100 (`boundary-clears-ear` : la lisière traverse une oreille ; cause non élucidée, elle persiste après relèvement de la taille minimale d'oreille) |

## 3. Défauts préexistants trouvés

1. **Silhouette du nez** : 997 nez sur 1 000 du générateur historique se croisent (la paroi redescend sous la jonction haute de l'aile). Corrigé **seulement** pour `sculpted` (`deloop`) ; le corriger en `veil` déplace les ombres de contact des graines existantes — décision à prendre.
2. **`tests/nose-visibility.test.ts`, « garde-fou du pivot »** : échoue sur le dépôt non modifié (commit `b7d4061`) ; le hash figé est périmé depuis une passe précédente.
3. **Oreille, `concha.transition` ≠ 0** : le rendu déclare un filtre de flou inutilisé en look `anime`, ce qui fait échouer `no-filters` du profil. Écarté dans `skull/render-ear.ts` ; la déclaration orpheline reste dans `render/face/ear/render.ts` (la retirer change les octets).
4. **Arc de Cupidon** : ≈ 3 px d'amplitude en proportions `canon`.
5. **Barbe** : bord supérieur rectiligne qui accentue les reflets sur peau sombre (graine 118).
6. **Générateur historique** : 2 visages sur 100 échouent `ear-free-*`.
7. **Projection du nez 3D** (`eng.nose.proj`, canon 0,02–0,12 U) : échoue sur 8 / 30 têtes du générateur historique, 21 / 30 en `variety` natural et en wide, **590 / 1 000** têtes de la campagne `nez-3d` (jusqu'à 0,20). Les ranges de projection de la grammaire dépassent le canon du moteur de crâne : à arbitrer (borner la grammaire ou élargir le canon). Non traité.
8. **`eng.nose.front-width`** (ancienne règle) : lit 14 nœuds qui peuvent manquer la crête de l'aile et sous-estime l'emprise 2D ; remplacée pour le nez par régions par `nose3d.front-width-2d` (contour réel). L'ancienne règle échoue 7 / 1 000.

## 4. Limites d'honnêteté

- Toutes les bornes anatomiques sont des **choix de canon artistique**, pas des mesures sur sujets réels.
- Seuil de visibilité d'un axe : 0,25 % du cadre (260 px) sur **une** graine (102) ; un axe peut être plus ou moins visible sur une autre peau ou lumière.
- Les tests de couverture et de corrélation dépendent de la table `axes.ts` : la changer demande de remesurer les seuils (méthode : `scripts/diversity/`).
- `variety` n'est pas activée par défaut : la rendre défaut déplacerait tous les visages existants et leurs empreintes.
