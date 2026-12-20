# Passe 44 — Profondeur : occlusion du visage et cou (statut : MESURÉ sur rendu, CORRIGÉ)

Fichiers : `src/render/face/hair-occlusion.ts`, `hair-reference.ts`, `hair.ts`, `face.ts`, `src/hair-grammar/repr/restitute.ts` (`splitBack`, `groupId`).
Preuves : `artefacts/hair-pass44/` (planches avant/après). Tests : `tests/hair-pass44.test.ts`. Vérification : `src/verify/hair-depth.ts`.

## 1. Défaut mesuré : mèches sous les sourcils et la paupière
Ordre de rendu (`compile.ts`) : hôte (`back`, peau, `front`) → objets enfants (yeux ET sourcils, cils, plis) → `overlay` (`over`) → reliefs.
La restitution d'une référence rendait `over: []` : toute mèche de frange tombant sur un sourcil était peinte AVANT le sourcil, donc recouverte par lui.
Sur `sleek` graine 1 le sourcil gauche et les cils externes se lisaient « devant » la frange (planche `planche-visage-sourcils-avant-apres.png`).
Mesure (`hair-over-brow-lid`, part des pixels de mèche opaque où le trait reste visible) sans correction : 0,02 à 0,08 sur twin, hime, sleek, bob, wavybob, wavylong ; avec : ≤ 0,011.

## 2. Correction
Le groupe de mèches reçoit un `id` (`<id>-hair-grp`) ; le calque `over` le reprend par `<use href>`, découpé à une bande (`occlusionBand`) :
haut = `browLimitY − 0,05·H` (l'arcade peut monter quand l'œil est réglé haut), bas = dernier centre d'orbite + 1,15 × rayon vertical (cerne, cils inférieurs).
Hors bande : aucun pixel redessiné. Dans la bande, la reprise est celle du calque `front`, donc seul un trait situé SOUS une mèche opaque change.
Yeux posés (lacet ≠ 0) : la bande suit les nœuds `eyeL/eyeR` de la pose. Pourquoi une bande et non les silhouettes exactes : la forme du sourcil est calculée par l'objet œil (réglages par œil) ; une bande dérivée des orbites PUBLIÉES reste juste quel que soit le réglage.
Les têtes sans cheveux restituée (chauve, familles procédurales historiques) n'ont ni découpage ni reprise (testé).

## 3. Défaut mesuré : cheveux devant le cou
Toute la restitution (y compris la masse sombre « jawBacking » et les bandes de nuque) vivait dans `front`, donc peinte APRÈS le cou : le cou disparaissait sous la masse arrière.
Mesure (`neck-front-visible`, part de la bande centrale du cou recouverte) AVANT : wavylong 1,00 ; wavybob 0,35 ; bob 0,005. APRÈS : 0,000 sur les 9 familles × 3 graines.

## 4. Correction : séparation de la profondeur par masse
`restituteGroup({ splitBack: true })` sort jawBacking + nuque dans un champ `back` renvoyé séparément ; `hair.ts` le place dans `hair.back` (peint avant le cou).
Rideaux, frange et calotte restent devant. Résultat anatomique : le cou se voit devant la masse arrière, les mèches latérales l'encadrent.
Sans `splitBack` (défaut), les octets sont identiques à la passe 43 (rejeu).
Effet de bord : les oreilles apparaissent entre le visage et la masse arrière (plausible : la masse arrière est derrière la tête).

## 5. Limites connues (voir HAIR-PASS44-REMAINING.md)
- La profondeur est au niveau d'une MASSE (arrière / avant), pas par mèche : une mèche individuelle qui passe derrière puis devant le cou n'est pas modélisable.
- La bande d'occlusion est horizontale : une mèche qui n'atteint pas la bande n'est pas concernée, ce qui est correct ; mais le bord exact du sourcil n'est pas suivi.
- Têtes de test sans corps : la base du cou est une section plate (le haut du buste n'est pas rendu).
- Les mèches qui passent devant le cou ET sous le menton (cheveux sur la poitrine) relèvent d'un calque « poitrine » non existant.
