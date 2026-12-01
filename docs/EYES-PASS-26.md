# Passe 26 — iris emerald / fire recalés sur le profil radial des références

Artefacts : `artefacts/eyes-pass26/` (`01` réf./avant/après, `02` profil radial, `03` `facets.depth`, `04` têtes entières, `mesures.md`, `rapport.json`).
Script : `scripts/artefacts-eyes-pass26.ts` · tests : `tests/eye-pass26.test.ts` · recettes d'avant : `scripts/lib/eye-pass26-before.ts`.

## 1. Pourquoi cette passe
Les passes 11 à 25 ont calibré les familles emerald / fire / ice sur des moyennes (luminance moyenne, part sombre, saturation, nombre de cellules). Ces moyennes
**se compensaient** : emerald avait 136 de luminance moyenne pour 129 en référence, alors que son corps de 0,2 à 0,75 R était à 177–202 (réf. 135–144) et son rebord
de 0,83 à 1 R à 56–63 (réf. 101–106) : un anneau noir opaque autour d'un disque vert plat. Aucun test ne le voyait.

## 2. Nouvelle mesure : profil radial de luminance
`irisRadialLum` / `radialRms` (`scripts/lib/eye-iris-tone.ts`) : 12 bandes de rayon égal, **les mêmes** que `radial[]` de `references/eyes/measures-iris-photos.json`
(champ `lum`, déjà mesuré sur les photos, jusqu'ici inutilisé par les tests). L'écart quadratique ne compare que les bandes ≥ 0,2 R (en dessous : pupille et étoile centrale).

| famille | avant | après |
|---|---|---|
| emerald (réf. 07) | 49,6 | 35,1 |
| fire (réf. 10a) | 48,4 | 31,5 |
| ice (réf. 10b) | 69 | 69 (non amélioré, voir § 5) |

## 3. Ce qui a été ajouté (un seul paramètre nouveau, deux feuilles)
- `iris.detail.facets.depth` (0–1, défaut 0) et `facets.lit` (teinte, optionnelle) — `src/schema/eye-iris-pupil.ts`, `src/render/eye/iris-atoms.ts` (`depthRole`, `depthCol`, `depthOpacity`).
  Réf. 07 : 130 niveaux de luminance d'écart DANS une même bande de rayon ; le moteur taillait des facettes de tons voisins. Avec `depth`, un hachage de l'indice de la facette
  (jamais le PRNG partagé : les facettes existantes ne bougent pas) en rend 30 % × `depth` presque noires (vues à contre-jour) et 25 % × `depth` éclairées de `lit` (réf. 07 : #d6ee8f).
  Les éclats (`shard`) suivent la couleur de la facette ; la table lumineuse est omise sur une facette sombre. Sans `cut` ou sans `depth` : rendu historique octet pour octet (testé).
- Recette **emerald** (`src/generation/eye-iris-families-photo2.ts`) : `depth: 1`, `lit: '#d6ee8f'` ; rosace vert-jaune autour de la pupille par l'atome **existant** `accent`
  (#c4e85a, 48 rayons, portée 0,5 R — la réf. 07 a des fibres lime à 0,3–0,45 R, luminance 168) ; vide externe 0,95 → 0,45 et limbe 0,2/0,9 → 0,15/0,6 (le rebord n'est plus noir) ;
  milieu du dégradé de base `#37db61` → `#2e8340` ; `lift` 0,4 → 0,15 ; `vibrance` 0,28 → 0,45 (recalée pour garder `satPeaks` 0,733 contre 0,738).
- Recette **fire** : anneau orange resserré (`outer` 0,52 → 0,36, la réf. a un liseré de 0,29 à 0,40 R), anneau externe plein (`opacity` 0,55 → 1), rayons radiaux
  par `accent` (6 → 16 rayons, portée 0,3 → 0,9 R, #ff9a4a), `vibrance` 0,152 → 0,4. Part sombre 0,372 (réf. 0,373) conservée.
- Aucun moteur par référence, aucun fichier dupliqué ; `facets.depth` / `lit` passent l'audit des feuilles (`eye-pass20-audit` : 0 orphelin).

## 4. Preuves
- `tests/eye-pass26.test.ts` (10 tests) : 12 bandes alignées sur la mesure ; emerald ≤ 40 et fire ≤ 36 (les recettes d'avant échouent au même seuil : > 44 et > 40) ;
  rebord d'emerald ≥ 70 (avant : 60) ; `depth` change des pixels et augmente la part sombre ; `lit` est lu (et sans effet sans `depth`) ; sans `cut`, `depth` sans effet ; bornes du schéma ;
  `accent.spikes`, `reach` et `color` de fire consommés.
- Tests d'iris existants (passes 11, 12, 13, 16, photo 2) : 70 verts (80 avec les 10 nouveaux). Premier essai : trois échecs révélés puis corrigés (étoiles d'ice rétrécies sous le seuil de 0,36 R — réglage
  **annulé** car calibré sur 10b ; cellules de fire 121 pour ≤ 88 — rayons ramenés de 48 à 16 ; contre-exemple d'ice délavé qui ne l'était plus — vibrance restaurée).
- Planches `01` (réf. / avant / après), `02` (courbes radiales), `04` (têtes entières, graines 23 et 7, de face et à 35°).

## 5. Limites honnêtes
- **ice non amélioré** : l'écart reste 69. Les six étoiles sont calibrées à 0,39 R (réf. 10b) et leur halo blanc domine les bandes 0,4–0,8 R (engine 170–200, réf. 73–114) ; le
  réduire a fait chuter la taille mesurée sous le seuil. Piste : séparer la taille de l'étoile de l'étendue de son halo (nouveau paramètre de reflet).
- Emerald : part sombre 0,049 (réf. 0,101, tolérance du test 0,07) ; le rebord reste plus sombre que la réf. (72–86 contre 101–106) ; la lumière de la pupille (bandes < 0,2 R) n'est pas comparée.
- Les facettes de la réf. 07 restent plus petites et plus nombreuses (turquoise, blanc menthe) ; bulles toujours plus nettes que celles de la réf.
- Le profil radial n'est pas branché dans `verifyEye` (le seuil serait spécifique à une famille) : c'est une règle de test, pas de génération.
