# Yeux — passe 30 : compression des paupières, orbite anatomique, canthus interne, branchement au visage

Base : `59d4807` (passe 29). Principe tenu : **aucune nouvelle recette ni nouveau moteur** ; trois feuilles opt-in dans l'enveloppe palpébrale existante, consommées par le rendu et prouvées en pixels. Éteintes, le SVG est **identique octet pour octet** (36 empreintes : 24 yeux de galerie + 6 configurations × 2 graines de visages, avant / après ; `npm run regress` identique à la base).

## 1. Compression des paupières — `lids.compression {upper, lower, follow}` (EYE-01)
- Géométrie : `geometry/eye/lid-compression.ts` (source unique des facteurs et des tracés) ; rendu : `render/eye/compression-render.ts`.
- `lower` : bourrelet inférieur gonflé (× 1 + 0,5 c, facteur défini dans `lid-tension.ts` à côté des autres, lu par `lower-lid.ts`) et **plis du raccord paupière-joue** : 1 + round(2c) arcs (max 3) sous le bourrelet, de plus en plus loin, courts et pâles.
- `upper` : 1 pli de peau repoussée au-dessus du pli palpébral (2 au-delà de 0,66), course raccourcie (jamais jusqu'aux canthi : sinon anneau autour de l'œil) + cale d'ombre entre le pli principal et le secondaire.
- `follow` : branche la compression sur `shape.openness` (et le style `compressed`) : `squeeze = (1 − openness) / 0,6`. Preuve : œil à `openness` 0,5 avec `follow` 1 = SVG identique à la compression explicite de même valeur ; œil ouvert : aucun effet.
- Appel unique `effectiveLowerLid(eye, g, frames)` (tension **et** compression) pour le rendu des paupières, le raccord à la joue, les plis et la vérification : plus de trois recopies du même calcul.

## 2. Orbite anatomique — `periocular.orbit {brow, malar}` (EYE-02)
- `geometry/eye/orbit.ts` ; `render/eye/orbit-render.ts` (opacités dans `ORBIT_ALPHA`, source unique rendu / vérification). **Remplace** l'ellipse douce de la passe 29 (pas de superposition).
- Zones posées dans le repère de l'axe des canthi (`u` interne → externe, `v` vers la paupière inférieure) : suit l'inclinaison et le côté externe. Ancrées sur les **étendues réelles** de l'ouverture (yeux hauts, ronds, prolongés : chibi, triangle, diamond_v2), pas sur `w` / `hEff`.
  - `brow` : ombre sous l'arcade, paroi orbitaire médiale (côté nez), rebord osseux clair.
  - `malar` : gouttière lacrymale (sous le canthus interne, descend de 35° vers l'extérieur) et reflet de pommette (côté externe, juste sous le coin externe).
- Itération visuelle : le reflet de pommette était à 0,47 w sous l'œil et formait deux taches détachées sur la joue ; recalé à 0,24 w, plus petit, plus pâle.

## 3. Canthus interne — `canthi.inner.visibility` (EYE-02A)
`null` = historique. Sinon visibilité effective = `visibility × (1 − 0,5 × epicanthicFold.amount)` (`innerVisibility`, `canthi-fold.ts`) : le pli épicanthique recouvre la caroncule. Caroncule, plica et relief sont groupés sous une opacité.

## 4. Branchement à `generateRandomFace` — `eyeLidDetail: 'auto'`
- `generation/eye-lid-detail.ts` : tirage dans un flux **dérivé** (`seed ^ 0x1d11d3a1`, ordre fixe) ; même détail sur les deux yeux ; plages humaines ; selon le **fini** (aplats : pas de dégradés inertes).
- Appliqué **après** l'ajustement au visage, selon la taille réelle de l'œil en pixels : sous `LID_DETAIL_FINE_PX` (140) les détails fins (tension, bords, pli partiel, compression, canthi, épicanthus) ne s'allument pas (même logique que le LOD). L'enveloppe, l'orbite, le raccord et les paupières restent allumés.
- `generation/eye-lid-prune.ts` : **la vérification pilote l'élagage** : toute feuille que `verifyEye` déclare orpheline est remise à sa valeur historique (table règle → chemins). Les seuils restent dans les règles, le générateur n'en recopie aucun.
- Absent / `null` : visages identiques. Avec `'auto'`, le visage hors yeux est identique (test).
- Bilan : 7 configurations × 15 graines × 2 yeux = **210 yeux, 0 erreur, 0 orphelin de la famille des feuilles** (`artefacts/eyes-pass30/mesures.md`).

## 5. Vérification (`verify/eye-compression-orbit.ts`, 3 couches, branchée dans `verifyEye`)
- **geometry** : coordonnées finies ; plis du raccord hors de l'ouverture et dans l'ordre ; plis supérieurs au-dessus du pli principal ; centres des zones de l'orbite hors de l'ouverture ; visibilité effective dans [0, 1].
- **anatomy** : arcade au-dessus, rebord au-dessus de l'ombre, gouttière sous l'ouverture et côté nez, pommette côté externe, paroi médiale côté nez ; plis dans la bande de raccord ; plage humaine ; le pli épicanthique cache bien le canthus.
- **style** (avertissements = orphelins) : compression sans paupière inférieure / sans pli / `follow` sur un œil ouvert / trait < ½ px ; orbite sans volume, en fini plat, trop transparente ; visibilité sans caroncule ni plica.
- 27 contrôles sur un œil complet ; 8 tests prouvent que chaque règle se déclenche sur un cas fautif et se tait sur un cas sain.

## 6. Défauts de la passe 29 trouvés en branchant les feuilles (corrigés)
1. `outerCornerOf` : décalage 0,01 w sortait la commissure de l'ouverture sur `triangle` → `OUTER_CORNER_SHIFT = 0,005`.
2. `ringOf` : l'ellipse n'enveloppait pas les ouvertures prolongées (norme 1,06 > 0,95) → agrandie si la norme mesurée sur les bords dépasse `RING_ENVELOP_MAX` (0,9) ; inchangée sinon.
3. `cheekJoinOf` : la bande dépassait les canthi de plus de 3 % de w sur les yeux ronds (normales de côté) → bornée à `CHEEK_JOIN_MARGIN` (2,7 %) **dans la géométrie**, pas en élargissant la règle.
Tous styles × deux côtés sont testés (12 styles).

## 7. Mesure sur les références (partielle, honnête)
Réf. 01 : trait du bord libre inférieur / hauteur d'ouverture sur 4 colonnes exploitables (350, 400, 700, 750) : 0,058 · 0,047 · 0,043 · 0,059, **moyenne 0,052** (10 autres colonnes parasitées par l'iris ou les cheveux). Le moteur n'a pas été recalé dessus (n trop faible, un seul œil, stylisé). Les valeurs des trois feuilles sont **réglées à l'œil sur planche**.

## 8. Preuves
- Tests : `eye-pass30` (17, pixels) + `eye-pass30-verify` (8) ; `eye-params-consumed` 93/93 (7 balayages ajoutés, pixels changés bas → haut : compression.upper 1 902, .lower 1 899, .follow 3 541, inner.visibility 249, orbit 8 800, orbit.brow 8 022, orbit.malar 2 978) ; audit d'orphelins 0 (2 contextes ajoutés) ; **56 fichiers yeux verts (698 tests)** ; hors yeux : archetypes, gem, expressions, pose, random-face (152), schéma, verify-eye, face-engine-verify, face-structure-verify, head-turntable : verts. `tsc` : mêmes erreurs qu'avant, aucune nouvelle.
- Images : `artefacts/eyes-pass30/` — 01 compression · 02 orbite · 03 canthus interne · 04 têtes entières (expressions `smiling` / `drowsy`, lacet 35°) · 05 tête complète · 06 gros plan ×3 · `rapport.json` · `mesures.md`. Régénérer : `npx tsx scripts/artefacts-eyes-pass30.ts`.

## 9. Reste à faire, par composant
- **Compression** : valeurs non mesurées ; à l'échelle 1 (œil < 140 px) les plis ne s'allument pas par `'auto'` (invisibles) ; pas de plis rayonnants en patte d'oie au canthus externe (`canthusLines.outer` existe, non couplé à `compression`) ; `compression.upper` ne se coordonne pas avec la position du sourcil.
- **Orbite** : ellipses à gradient, pas de modelé osseux continu ; sur tête entière elle se lit comme un volume doux, pas comme un relief ; teinte dérivée de la peau (pas de teinte froide dans l'ombre) ; pas de couplage avec l'`yaw` de la tête (la zone côté nez est la même de face ou de trois-quarts).
- **Canthus interne** : le groupe d'opacité ne distingue pas caroncule et plica (pas de visibilité séparée).
- **emerald** : `outer.tension` / `epicanthus.curvature` toujours sans effet (2 avertissements légitimes) ; bulles et étoiles non traitées. **ice** non touché (écart 69).
- **Branchement** : seuls les yeux de `generateRandomFace` ; pas de variante par expression au-delà de `follow` ; le seuil de 140 px est empirique.
- **Tests** : `engine.test.ts` (`first-eye`) échoue **déjà sur `59d4807` non modifié** (empreinte périmée, non touchée) ; ~230 fichiers hors yeux (corps, cheveux, mains…) non rejoués : aucun ne lit ces feuilles.
