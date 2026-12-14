# Famille « carré » (bob) — passe 31

Générateur : `src/hair-grammar/bob/` (`spec`, `refs`, `limits`, `profile`, `verify`, `bob-measures.json`), enregistré comme `gen:bob:<graine>` (`GenFamily` dans `puff/generated.ts`).
Tests : `tests/hair-bob.test.ts` (12). Rendu : `scripts/hair-grammar/verify-render.ts bob 1..40`. Preuves : `artefacts/hair-pass31/`.
Passe 32 (reflet en bande commune, nuque modelée en 3 marches) : `docs/HAIR-PASS32-BAND.md`. Reste à faire : `docs/HAIR-PASS32-REMAINING.md` (puis `HAIR-PASS31-REMAINING.md` pour le non soldé). Critique de la demande : `docs/HAIR-PASS31-CRITIQUE.md`.

## 1. Ce que la famille est (et n'est pas)
Une coupe qui enveloppe la tête jusqu'au menton, **ourlet net**, volume latéral, rideaux en couches. Le générateur réutilise de `sleek` la calotte, la frange, la couronne et la matière
(zéro duplication) ; il ajoute les **rideaux propres au carré**, le **volume latéral** (`sideFlare`) et une **masse de nuque**.
**Sous-type couvert : le carré à frange.** Le carré ondulé à raie de côté de la référence 06 — la seule mesurée — **n'est pas couvert** (planche `06-ref06-contre-carre-genere.png`).

Le libellé « carré » du relevé de la passe 24 (réfs 02, 06, 25, 51, 56) est trop large : 06 = ondulé, relevé, raie de côté ; 56 = lisse et droit, frange sur les yeux ; 25 = épais, trois-quarts, fleurs ; 51 = mèches déchiquetées asymétriques ; 02 = éclairage coloré, albédo peu fiable.

## 2. Statut de chaque donnée (observé / déduit / inconnu)
| Descripteur | Valeur / plage | Statut | Source |
|---|---|---|---|
| ourlet sous le menton | 0,034 Fh (→ t = 1,02) | **observé** (06 seule) | `measure-bob.py`, 97ᵉ centile des rangées latérales |
| asymétrie d'ourlet | 0,125 Fh = 0,076 H | **observé** (06) | idem |
| largeur max de silhouette | 2,09 Fh = 1,26 H | **observé** (06) | idem |
| profil de largeur 25 / 50 / 75 % | 0,63 / 0,89 / 0,99 | **observé** (06) | idem |
| rugosité du contour / solidité | 1,44 / 0,93 | **observé** (06) | idem |
| couleur racine → pointe (L* creux / base / reflet) | 23,9/42,9/68,5 → 5,0/32,7/79,9 | **observé** (06) | contraste ×1,7 vers la pointe |
| ourlet des 02, 25, 56 | 0,98 / 1,05 / 1,0 | **lu à l'œil** ±0,06 Fh | pas une mesure |
| couches, écart de racine, allongement | 3-5, 0,022-0,04, −0,04…0,05 | **déduit** | aucune référence ne les isole |
| sens des pointes | −26°…+22° | signe **observé**, amplitude **déduite** | 06 relevée ; 56, 02, 25 rentrées |
| nuque, volume arrière, profondeur latérale | — | **inconnu** | aucune vue arrière ni de profil |
| nombre et largeur des mèches fines | — | **inconnu** | non isolables sans segmentation par fibre |

Unité : **Fh** = hauteur bord de frange → menton = 0,605 H du moteur. Recoupée en largeur : visage de la 06 ≈ 310 px mesurés contre 301 prédits.
**Une seule image mesurée** : toutes les plages sont provisoires. `widenBounds` les élargit seul, avec un plancher déclaré.
Mesuré **mais pas encore branché** dans le générateur ni le vérificateur : `endSpread` (0,55), `roughness`, `widthProfile`, `BOB_CONTRAST_GROWTH` (la matière du carré garde `tipShade` −18…−8, déduit).

## 3. Descripteurs atomiques (`BobSpec`)
`hem`, `hemAsym`, `layers`, `lenStep`, `rootStep`, `lockW`, `fanTop`, `fanTip`, `drift`, `wave`, `tipShade`, `flare`, `tail`. `bobToSleek` les traduit en deux `CurtainSpec`.
Flux aléatoire **séparé** (`seed × 7919 + 101`) : les tirages de `sleek` ne bougent pas.
`hem` = hauteur du **bas visible** (la couche la plus longue fixe l'ourlet). Une première version l'appliquait à la couche avant : l'ourlet mesuré sortait de 0,06 H de la plage (trouvé en mesurant la sortie, pas la spécification).

## 4. Vérification
Quatre couches dans `bob/verify.ts`, sur la sortie : celles de `sleek` (géométrie, anatomie, style, famille) **plus** les couches propres au carré.
- **Géométrie** : anneau de nuque simple et fini.
- **Anatomie** : nuque ≤ ourlet latéral, large de ≥ 0,8 H ; silhouette ≥ 0,9 H (plancher déduit : joues 0,69 H + deux rideaux).
- **Famille** : ourlet de chaque côté, asymétrie, largeur, sens moyen des pointes, nombre de rideaux, plages de `BOB_RANGES`.
- **Rendu au pixel** (`lib-render-verify.ts`) : 40/40 sur le visage 321, 12/12 sur le 900. Seuils fixés **après mesure**, pas copiés de `sleek` : 1 composante, ≤ 3 trous, asymétrie ≤ 0,113 (seuil 0,2), largeur/hauteur ≤ 1,70 (seuil 2,2), blanc ≤ 0,4 % (seuil 1 %).
- Sur le visage 900, les sourcils comptent comme composantes (3-4, **comme pour `sleek`**) : seuil `maxComps` aligné à 4. Mesure hors coiffure, pas un défaut du carré.
- Le vérificateur **mord** (test) : ourlet, asymétrie, pointes, couches, ondulation, largeur de mèche et reflet sombre hors famille sont refusés.
- Défaut réel trouvé par `verifyBob` : l'arc de nuque (0,045 H) descendait de 0,015 H sous l'ourlet latéral. Corrigé dans le générateur (0,025 H), pas dans la règle.
- Garde-fou `sleek` : empreinte de ses calottes, masses pleines et tons (30 graines) figée dans le test.

## 5. Erreurs commises et corrigées (à ne pas refaire)
- **Nuque dans les masses pleines** (`solids`) : elles sont peintes **par-dessus** le visage (visage entièrement noir). La nuque va dans `jawBacking`, le seul fond peint avec la tête du moteur **découpée**.
- **Teinte de la nuque** : `jawBacking` prenait l'encre de la palette (bordeaux). Champ optionnel `jawBackingGray` (`repr/types.ts`, `restitute.ts`) : le ton le plus sombre de la coiffure. Les autres familles sont inchangées (champ absent).
- **Pointes en « oreilles »** aux tempes : l'évasement du crâne dépassait le bord extérieur réel des rideaux. `flare` est maintenant borné par l'enveloppe réelle à la mâchoire.
- **Bande d'ombre peinte hors du contour** (« ao ») : épaississait la silhouette (asymétrie +0,04 sur sleek 39). Supprimée ; l'ombre est dans la bande `rim`.
- **Segmentation par couleur (k-means) de la réf. 06** : abandonnée, cheveux châtains et peau ont les mêmes teintes. Seules des mesures de silhouette et de rangées sont gardées.
- **Reflet continu sur l'arc du crâne** : tenté (lentille aplatie, `hlSpan` 0,96), **aucun effet visible**, retiré. Cf. limites.

## 6. Limites visibles sur les planches (honnêtes) — état de la passe 31
- ~~Reflet en chapelet de pastilles~~ et ~~nuque en aplat plus clair~~ : **levés en passe 32** (§ 9). Restent : ourlet, clair/roux, pas d'ondulation.
- L'ourlet est une rangée de pointes régulières. (La nuque, aplat en passe 31 : modelée en passe 32. Cause réelle : gris de fond 122 contre ≈ 50 aux panneaux, pas la palette.)
- Cheveux clairs / roux : matériau calibré sur cheveux foncés, rendu plus plat (blond : planche 02).
- Aucune ondulation de la 06, aucune raie de côté, aucune frange sur les yeux (56) : l'ancrage anatomique `sleek` la refuse (bord de frange ≤ 0,44 t).

## 7. Reproduire
```
npx vitest run tests/hair-bob.test.ts
npx tsx scripts/hair-grammar/verify-render.ts bob 1..40 321 700
npx tsx scripts/hair-grammar/render-pass31.ts <dossier> bob 1,2,3 321 '#6b4226' 1100
python3 scripts/hair-grammar/artefacts-pass31.py <dossier-des-rendus> artefacts/hair-pass31/images
python3 scripts/hair-grammar/measure-bob.py references/hair/06.jpg src/hair-grammar/bob/bob-measures.json artefacts/hair-pass31/images/03-mesure-ref06-incrustation.png   # puis copier le JSON dans artefacts/hair-pass31/data/bob-measures-ref06.json (le test les compare)
```

## 9. Passe 32 : nuque et reflet
- Nuque : le fond plat (gris 122) est remplacé par `napeBandsOf` : fond = gris des panneaux − 16, puis 3 marches (+9, +18, ourlet +28) dans le même masque. **Déduit** (aucune vue arrière). Vérifié : nuque ≤ panneaux, marches croissantes, anneaux simples.
- Reflet : bande commune héritée de `sleek` ; la famille passe `verifySleek` (alignement ≤ 0,28).
