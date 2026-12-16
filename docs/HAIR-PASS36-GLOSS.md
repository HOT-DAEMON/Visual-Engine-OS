# Passe 36 — ce qui a été fait (racine, reflets en rubans, fils de repli)

Méthode : `TODO-HAIR-REFERENCE-EXTRACTION.md` (descripteurs au lieu de calques ; états observé / déduit / inconnu). Restes : `HAIR-PASS36-REMAINING.md`. Chaque ligne ci-dessous dit ce qui est **mesuré** et ce qui est **déduit**.

## 1. Critique des demandes avant de coder
- « Corps des mèches en bandes anguleuses », « reflets en ovales isolés » : confirmés sur les rendus de la passe 35 (graine 3 : blobs ovales au bas des côtés, coin carré aux tempes de `sleek` et `bob`).
- « 3 têtes longues (68, 89, 165) sous 3 fils » : confirmé (1 à 2 fils). Cause mesurée, pas supposée : sur ces têtes les couches externes recouvrent la mèche la plus externe, les fils de tempe étaient tous rejetés par la marge (548 essais, 0 accepté).
- Pixie / ébouriffé, migration hime-buns-puff, rotation de tête, nouvelles références, redissection complète du TODO : **non faits** (voir REMAINING). Les annoncer faits aurait été faux.
- Vérifié avant de coder : `rootFit` n'existait pas ; la racine accrochée (`wavy`) existait depuis la passe 35 et a été **réutilisée**, pas recodée ; la lentille de reflet (`strand/cel.ts`) existait et est conservée (rejeu fidèle).

## 2. Racine accrochée au crâne pour `sleek` et `bob` (`rootFit`)
- Défaut : coin carré des rideaux aux tempes. Mesure (40 graines, dépassement du crâne au-dessus de l'équateur, unité H) : sleek moy 0,042 → 0,015 (max 0,078 → 0,045) ; bob moy 0,037 → 0,016 (max 0,081 → 0,049).
- `sampleSleek` pose `rootFit: true` ; sans ce champ le code rejoue la passe 35 **octet pour octet** (empreinte sha256 des pièces peintes de 12 graines, mesurée sur l'ancien code : sleek `b0e872be…`, bob `0a854def…`, test de rejeu dans `hair-pass36.test.ts`).
- Garde-fou de `hair-bob.test.ts` : l'empreinte des 30 graines est maintenant calculée sans `rootFit` (rejeu), l'ancienne empreinte reste valable.

## 3. Reflets en rubans le long de la mèche (`strand/cel.ts`, famille `wavy`)
- Nouveau : `AlongUse` et `alongPoly` — halo, reflet et cœur emboîtés, enveloppe `sin^0,7` (bouts effilés, aucun bord franc en travers), largeur et courbure suivies par `frameAt`. Décalage latéral borné : `|off| + kw ≤ 0,92` (le halo reste dans la mèche).
- Descripteurs de famille `gloss` = `{len, kw, step}`, tirés **après** les anciens tirages (la géométrie des graines existantes ne change pas ; test dédié). Plages : `len` 0,14–0,24, `kw` 0,28–0,40, `step` 3–5.
- **Déduit, pas mesuré** : ces plages viennent d'un jugement visuel sur la référence 06 (reflets longs qui suivent l'onde) et de trois essais de rendu (pas 4 sans ruban ; pas 4 et pas 8 avec ruban de demi-longueur 0,16, largeur 0,34 ; plages finales élargies autour de ces essais). Aucune mesure par mèche. `step` 8 → 3–5 adoucit la postérisation en damier.
- Seule la famille ondulée passe par ce chemin. `sleek`, `bob`, `hime`, `buns`, `puff` gardent la lentille (octets préservés).

## 4. Fils volants de repli (`sleek/strays.ts`)
- Les 30 premiers essais d'un emplacement sont **inchangés** (même ordre de tirages : une graine qui réussissait garde ses fils). Les 30 suivants n'existent que pour un emplacement qui serait abandonné : n'importe quelle mèche du côté, fil plus long (+1,2 % par essai), enroulement vers l'extérieur un essai sur deux.
- Essai écarté : raccourcir le fil (restait dans la marge de la matière). Essai retenu : l'allonger.
- Mesure (200 têtes longues) : têtes sous 3 fils 3 → 0 ; moyenne 11,70 → 12,60 fils par tête.

## 5. Couche de vérification (`wavy/verify.ts`)
- Famille : `gloss.len`, `gloss.kw`, `gloss.step` dans leurs plages.
- Style (sur la sortie peinte) : au moins un reflet ; reflets plus clairs que le corps de +20 de gris ; cœur plus clair que le halo.
- Tests négatifs : un `kw` ou `len` hors plage sort de la famille.
- Géométrie / anatomie des fils : inchangées (étendue ≤ 0,2 H, jamais sur le visage), testées sur les graines 68, 89, 165.

## 6. Tests (`tests/hair-pass36.test.ts`)
10 tests : rejeu octet pour octet, effet de `rootFit`, dépassement du crâne, plages de `gloss`, indépendance de la géométrie, pièces halo/hl/core, 300 têtes ≥ 3 fils, fils de repli, 120 têtes sans alerte de reflet, négatifs.

## 7. Artefacts
`artefacts/hair-pass36/` : planches avant / après (têtes entières, 1800 px) — voir son `README.md`.
