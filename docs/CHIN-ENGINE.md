# Moteur de menton sculpté (`chin.finish: 'sculpted'`)

Suites : `CHIN-ENGINE-VERIFY.md` (vérification du rendu) et `CHIN-ENGINE-REMAINING.md` (reste à faire).
Preuves : `artefacts/chin-sculpt/` (`npx tsx scripts/artefacts-chin-sculpt.ts`).

## Pourquoi

Audit du fini d'origine (cadrage menton 260 × 260, extrêmes de chaque réglage) : `mentolabial` et `upperBlend` changeaient 0,00 % des pixels, et huit
autres réglages moins de 1 %. Cause mesurée : la teinte d'ombre tirée pour un visage peut avoir la même VALEUR que la peau (`#836049` sur `#876a3e`).
La fronce du mentonnier (`chinBoss`) était en outre calculée par l'expression sans jamais être dessinée.

## Activation

```ts
generateRandomFace(321, { structure: true, anatomy: { chin: { finish: 'sculpted' } } });
// ou, dans un JSON de scène : "face": { "chin": { "finish": "sculpted" } }
```

Le défaut du SCHÉMA reste `veil`. Le générateur, lui, tire le menton sculpté sur environ 65 % des visages (`FACE-DIVERSITY.md`).
`generateRandomFace(seed, { diversity: null })` rend les anciens visages à l'octet près (comparé sur 60 visages, 6 variantes, profil compris).

## Anatomie peinte (`src/face/jaw/chin-forms.ts`, géométrie pure)

| Forme | Construction | Réglages |
|---|---|---|
| Sillon mentolabial | arc en ∩ qui coiffe la houppe (le voile dessinait un arc inverse) | `mentolabial`, `upperBlend`, `projection` |
| Éminence (houppe) | super-ellipse : élargie au carré, pincée au pointu, dôme éclairé, bord d'ombre | `pad`, `form`, `chinWidth`, `projection` |
| Dessous du menton | croissant qui suit le contour réel, lumière réfléchie au bord | `projection`, `lowerBlend`, `jaw.submental` |
| Tubercules (carré) / arête (pointu) | arêtes entre plan de face et plans latéraux / crête médiane | `form`, `symphysis` |
| Fossette, sillon vertical, fente | concavité (ombre haute, bord bas éclairé) ; creux bordé ; deux lobes | `dimple`, `groove`, `cleft` |
| Sillon pré-jugal | de sous la commissure au bord de la mâchoire | `lateralBlend` |
| Ombre sur le cou | croissant découpé à la largeur du cou | `projection`, `lowerBlend` |
| Double menton | repli parallèle au contour, au-delà de `submental` = 0,2 | `jaw.submental`, `softTissue.fat` |
| Fronce du mentonnier | cuvettes en croissant réparties en spirale dorée (déterministe) | `expression.disgust` / `disdain` / `anger` |

## Contour et profil

- **Menton dévié** : `asymmetry.chinShift` (± 4 % de W) et, en sculpté, `deform.articulation.jawShift` cisaillent la ligne médiane depuis le coin de
  mâchoire. Les largeurs ne changent pas (`Outline.shift`, `axisAt`) : cheveux, oreilles et bornes restent valides.
- **Butée douce** : au-delà de 0,47 W, `jawWidth` + masséter + graisse s'approchent de 0,495 W sans zone morte.
- **Profil** : course de projection élargie (fuyant ↔ galoche, pointe remontée), la houppe avance le pogonion, la forme carrée redresse le menton,
  le double menton creuse un pli puis une poche avant la gorge.

## Rendu (`src/render/face/chin/`)

- `tones.ts` : chaque ton est poussé à un écart minimal de clarté OKLab avec la peau (ombre 0,09 ; pli 0,17 ; trait 0,26 ; reflet 0,07) ;
  les reflets sont réduits sur peau claire pour éviter la tache blanche.
- `sculpt.ts` : formes internes (suivent le nœud de pose avec la bouche) et formes de contour (prises sur la silhouette tournée), découpées à la tête.
- `under.ts` : ombre portée et double menton, peints après le cou et avant la tête.

| Style | Traitement |
|---|---|
| lisse | plans fondus, dôme en dégradé radial |
| `cel` | aplats francs, aucun flou, sans dégradé ni rehauts secondaires |
| `anime` | mêmes formes, bords presque nets |
| `ink` | trait seul (sillon, fente, fossette, fronce, bord du pli) : le filtre transformait les aplats en masses noires |
