# Passe 48 — Nappe balayée (réf. 05) : du bloc plaqué à la chevelure modelée

Demande : les mèches ressemblaient à des blocs géométriques plaqués. Objet de la passe : la famille `gen:sweep:<graine>` (réf. 05).
Suite : `HAIR-PASS48-ATLAS.md` et `-ATLAS-2.md` (confrontation à la fiche 05), `HAIR-PASS48-REMAINING.md` (reste à faire).
Preuves : `artefacts/hair-pass48/` (têtes entières, planches, avant / après, mesures).

## Pourquoi c'était plat (diagnostic)
1. Aplats sans dégradé : chaque pièce avait un seul ton, la rampe commune virait au brun terne.
2. Des bandes posées côte à côte, sans surface qui les porte : ombres et reflets ne suivaient pas une courbure commune.
3. Trait d'épaisseur presque constante, pointes en moignons, masse arrière en lobes répétés.

## Ce qui existait déjà (vérifié avant d'écrire)
`clip`, `opacity`, `edge`, `fill` des pièces, `jawBacking`, dégradé racine → pointe (`gradientPalette`, `look.tipColor`), couche de vérification sur pixels (`lib-render-verify`).
Manquaient : dégradé PAR PIÈCE, encre comme remplissage de pièce, bandes d'arrière multiples, surface paramétrée, rampe fidèle à un cuivre.

## Ajouts génériques (tous optionnels)
- `sheet/surface.ts` : nappe tendue entre deux guides, repère (u le long du flux, v en travers) ; `band`, `crease`, `stroke`, `tornSheen`.
- `ribbon.ts`, `ribbon-scene.ts` : `Accessory.grad` (dégradé linéaire par pièce, identifiants par contenu) et `ink`.
- `repr/types.ts`, `repr/restitute.ts` : `jawBackingBands` (pièces de la masse derrière la tête), `defaultColors`.
- `repr/palette-lacquer.ts` : rampe RELATIVE à la couleur demandée, calée sur des mesures de la réf. 05 (`colors: 'lacquer'`).
Sans ces champs, les autres familles sont inchangées : 72 empreintes SVG identiques avant / après (9 familles × 4 graines × 2 teintes).

## La famille reconstruite (`sweep/`)
- `guides.ts` : deux nappes en trois tronçons (calotte, flanc, longueurs), deux ou trois mèches libres recourbées, bord en C derrière l'oreille.
- `paint.ts` : grands plans éclairés et ombrés, séparation en mèches seulement vers les pointes, plis, reflet crème anguleux, lumière de contour, ombre portée.
- `back.ts` : masse arrière en quatre longues mèches recourbées du même côté, ombre de la tête ; tirage aléatoire propre.
- `profile.ts` : trait d'épaisseur variable (fin côté lumière et visage, gras en bas).

## Vérification de rendu (géométrie, anatomie, style)
- Géométrie calculée (`sweep/verify.ts`) : valeurs finies, axes de dégradé, silhouette, fond et mèches libres sans auto-croisement.
- Anatomie : sommet couvert, yeux / nez / bouche / menton libres, fenêtre de l'oreille libre si les cheveux passent derrière.
- Style : flancs non filiformes, lisière diagonale, dents du reflet irrégulières, pointes à hauteurs différentes.
- Pixels (`lib-render-verify.ts`) : ajout de `highHoles` (fond visible à travers la coiffure au-dessus du menton). Il a trouvé un vrai liseré derrière l'oreille, corrigé.

| Mesure | Résultat | Seuil |
|---|---|---|
| Défauts calculés, 300 graines | 0 | 0 |
| Défauts sur pixels, 48 rendus (24 graines × 2 visages) | 0 | 0 |
| Fond enclos au-dessus du menton | 0 px | ≤ 3 px |
| Fond enclos total (intervalles entre mèches) | ≤ 324 px | ≤ 0,6 % de la surface |
| Asymétrie / emprise / blanc / pièces | 0,29 / 1,57 / 0,12 % / 60 % | 0,33 / 1,85 / 0,4 % / 75 % |

Les seuils ont été fixés APRÈS mesure : ce sont des garde-fous de régression, pas des juges de beauté.

## Confrontation pixel à la référence (`compare-ref05.py`)
La référence est un 3/4 avec une autre tête : aucun recalage spatial n'est possible. On compare les populations de pixels de cheveux isolés.

| Palier (clarté OKLab) | Réf. 05 | Moteur |
|---|---|---|
| Encre | 5,5 % | 4,7 % |
| Ombre profonde | 23,7 % | 28,7 % |
| Demi-ombre | 9,1 % | 21,1 % |
| Lumière | 54,7 % | 42,2 % |
| Reflet | 7,0 % | 3,3 % |

Teintes médianes à moins de 4° ; distance médiane à la palette de la référence : 0,036 OKLab.
Écarts restants : trop de demi-teintes (dégradés doux là où la référence pose des aplats francs), lumière et reflet en retrait.

## Cas limites éprouvés
- Blanc et platine : le reflet disparaissait (blanc sur blanc). La lumière est plafonnée (`paleCap`), l'ombre du blanc tire vers le lavande (test dédié).
- Noir pur, gris, rose, vert, bleu : la rampe reste ordonnée et les reflets lisibles.

## Jugement critique
- Gain net : volume lisible, flux continu, reflet graphique, variété par graine et par teinte.
- Faiblesses : intervalle sous le cou et bas de la masse arrière encore réguliers ; aucun relief 3D ; vue de face seulement.
- La fiche 05 (§8.2, §12.10) déconseille un générateur spécialisé. `sweep/` en reste un, comme les autres familles ; seules la nappe,
  les dégradés et la palette sont génériques. La suite logique est de décrire les familles comme des compositions de nappes.

## Reproduire
```
npx vitest run tests/hair-pass47.test.ts tests/hair-pass48.test.ts
npx tsx scripts/hair-grammar/artefacts-pass48.ts
python3 scripts/hair-grammar/sheet-pass48.py
npx tsx scripts/hair-grammar/fingerprint-families.ts sortie.json
```
`compare-ref05.py` prend en entrée la référence, un rendu et le même rendu chauve (voir son en-tête).
