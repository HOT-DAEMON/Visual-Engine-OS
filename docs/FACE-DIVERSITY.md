# Diversité du pipeline principal

Code : `src/generation/face-diversity.ts`. Preuves : `artefacts/face-diversity/` (`npx tsx scripts/artefacts-face-diversity.ts`).

## Principe

Chaque fonctionnalité développée a une **présence** tirée (vraie ou fausse). Présente, elle reçoit une intensité dans une plage où elle se voit ;
absente, elle vaut zéro. Elle apparaît ainsi franchement sur certains visages au lieu de se diluer faiblement sur tous.
La couche est **active par défaut** dans `generateRandomFace`. Flux aléatoire dérivé : couleurs et coiffure gardent leurs tirages.

```ts
generateRandomFace(42);                                        // tirage avec présences ; `face.features` les liste
generateRandomFace(42, { diversity: { doubleChin: true } });   // force un trait sans déplacer les autres
generateRandomFace(42, { diversity: null });                   // visages d'avant, identiques à l'octet près
```

Les options explicites de l'appelant (`variety`, `structure`, `persona`, `anatomy`, options d'yeux, `facialHair`) gardent le dernier mot.

## Traits

| Trait | Probabilité | Effet quand il est présent |
|---|---:|---|
| `persona` | 55 % | sexe et âge adulte (18–78) : mâchoire, lèvres, cou, coiffure, cheveux gris |
| `morphology` | 80 % | grande variété `natural` (35 %) ou `wide` (45 %) : moteur `structured`, nez composé sculpté, cou |
| `faceType` | 75 % | ovale, rond, carré, allongé ou cœur |
| `sculptedChin` | 65 % | menton en volumes (`CHIN-ENGINE.md`) |
| `richEyes` | 50 %, sauf famille d'iris | galerie d'yeux complète ; cède devant une famille d'iris tirée (passe 53), qu'elle couperait (29,5 % des visages) |
| `detailedLips`, `lipColor`, `fantasyEars` | 30, 20, 7 % | visages `structured` seulement |
| Traits du menton (menton sculpté seulement) | 10 à 22 % | fente, fossette, sillon, double menton, déviation, galoche, fuyant, pli profond, houppe, bajoues |

Fréquences obtenues : `artefacts/face-diversity/FREQUENCES.md`. Visibilité de chaque trait (6 visages par trait) : `VISIBILITE.md`, au moins 5 sur 6 partout.

## Types de visage

Le rapport hauteur / largeur, `jawWidth`, `chinWidth`, `jawY` et `templeY` bougent **ensemble** (`FACE_TYPE_RANGES`). Tirés séparément, leurs extrêmes
se compensaient : sur la première planche, les silhouettes étaient presque identiques à celles d'avant.

## Un trait annoncé ne doit pas être caché

- Détail du menton présent → pas de barbe par-dessus (`stubble` reste).
- Oreilles d'elfe ou de félin → seulement sous une coiffure qui montre l'oreille.
- Persona féminin → ni fente, ni galoche, ni menton fuyant (son canon les écraserait). Après 35 ans, l'âge règle les bajoues.
- Lèvres détaillées, fards, familles d'oreille → jamais en `classic`, où ils valent 0 pixel.

## Ce que cela coûte (mesuré)

- Rendu médian : 190 ms sans diversité, 478 ms avec (mesure faite avant les types de visage). L'essentiel vient de la grande variété.
- `contract-filter-budget` (avertissement, 160 filtres) : 65 visages sur 200 le dépassent, aucun sur 100 sans diversité. **Non résolu.**
- `verifyFace` : 2 visages en erreur sur 200 (graine 160 `dome-shoulder-round`, 185 `chin-tip-rounded`), contre 2 sur 100 sans diversité.
- L'amplitude `extreme` n'est pas tirée : elle échoue à des règles (narines, oreilles, cou) même sans cette couche.

## Reste à faire

- ⬜ Ramener le budget de filtres (mutualiser les flous du moteur `structured`, du cou et du nez).
- ⬜ Styles (`cel`, `anime`, `ink`), expressions et poses restent au choix de l'appelant : ils ne sont pas tirés.
- ⬜ Moteurs `head_3d` et profil : la couche ne leur ajoute aucun tirage propre.
- ⬜ Fentes, taches de rousseur, grains de beauté, cicatrices : non couverts par cette couche.
