# Complexion — inventaire des paramètres

Racine : `face.skinMaterial.complexion`. Toute clé inconnue est refusée. Effet visuel mesuré de chaque paramètre :
[`artefacts/skin-chroma/mesures.md`](../artefacts/skin-chroma/mesures.md).

## identity — identité chromatique (permanente)

| paramètre | domaine (défaut) | effet |
|---|---|---|
| `undertone.{warmth,olive,rosy,golden,ashy,violet}` | −1 … 1 (0) | déplace la teinte (a/b OKLab), presque sans toucher la luminosité |
| `dominants[]` `{name, weight}` | 20 noms, 6 max | points nommés du même espace, composables |
| `regional[]` `{zone, side, undertone}` | 24 max | sous-ton local, éventuellement d'un seul côté |
| `lightness` | −0,2 … 0,2 (0) | luminosité perceptuelle |
| `chroma` | 0,4 … 1,6 (1) | saturation |
| `eumelanin` | 0 … 1 (0,75) | brun contre roux-jaune |
| `unevenness` | 0 … 1 (**0,25**) | hétérogénéité naturelle à plusieurs échelles |
| `seed` | entier (1) | graine des marques et des bruits |

La **quantité** de mélanine n'est pas un réglage : elle est déduite de la couleur de peau du personnage.

## pigmentation

- `sunExposure` 0 … 1 : hâle des zones exposées et intensité des marques saisonnières.
- `marks[]` (16 max) : `family`, `density`, `size` (0,2 … 4), `intensity`, `zones`, `side`, `topology` (`solid`, `ring`, `islands`, `branched`), `seasonal`, `seed`.
- Familles : `freckles`, `lentigines`, `sunSpots`, `melasma`, `vitiligo`, `postInflammatory`, `hypopigmented`, `nevus`, `raisedNevus`, `cafeAuLait`, `portWine`, `friction`.

## vascular

| paramètre | effet |
|---|---|
| `cheeks`, `nose`, `alae`, `ears`, `chin`, `periorbital`, `diffuse` (0 … 1) | afflux sanguin par région |
| `lips` (−1 … 1) | lèvres plus ou moins irriguées |
| `telangiectasia`, `marbling` | vaisseaux visibles, réseau livédoïde |
| `depth` (0,3), `oxygenation` (0,75) | rouge net ↔ bleuté |
| `translucency` (0,6) | transmission en contre-jour (oreilles, nez) |

## surface

| paramètre | effet |
|---|---|
| `pores.{density, diameterMm, depth}` | visibles en gros plan seulement (filtrage) |
| `microrelief`, `scales` | grain de peau, plaques écailleuses |
| `wrinkles.{depth, sets, pigment}` | `forehead`, `glabella`, `crowsFeet`, `underEye`, `nasolabial`, `marionette`, `perioral`, `neckRings` |
| `scars[]` | `kind` (7 types), `theta`, `v`, `lengthMm`, `widthMm`, `angleDeg`, `age`, `pigment` |
| `sebum`, `wetness`, `dryness` | gras, mouillé, sec |
| `lights[]` (4 max) | `fill`, `rim`, `bounce` : `azimuthDeg`, `elevationDeg` (négatif = derrière), `color`, `intensity` |
| `exposure` −1 … 1 | exposition de la peau, hautes lumières comprimées |

## states

`time` en secondes ; `events[]` (24 max) `{kind, at, intensity, duration?, theta?, v?}`. Sans `duration`, la cause persiste.

- Physiologie : `effort`, `heat`, `cold`, `embarrassment`, `fear`, `fever`, `fatigue`, `dehydration`, `crying`.
- Peau et matières : `irritation`, `slap`, `bruise`, `wound`, `water`, `dust`, `mud`.
- Expressions (rides seulement) : `smile`, `frown`, `surprise`, `squint`.

Hématome et plaie évoluent sur des **jours** (`time` − `at`, en secondes) : bleu-violet → vert → jaune ; rouge → croûte → rose.

## translation

- `style` : `auto` (défaut : `anime` si `renderMode` anime, `manga` si ink, sinon réaliste), `realistic`, `semi`, `anime`, `manga`, `painterly`.
- `detail` 0 … 1 : style hybride (part du microdétail et des marques secondaires conservée).
- `resolution` 0,5 … 6 (2) : pixels du champ par unité de l'hôte.

## Dépendances à connaître

- `translucency` n'a d'effet qu'avec une lumière `rim` placée derrière.
- `eumelanin`, `seed` et `seasonal` n'ont d'effet visible qu'avec des marques ou des variations.
- `vascular.depth` demande un afflux sanguin ; `scar.*` demande une cicatrice.
- `dryness` supprime le reflet gras ; il n'assèche pas le matériau de base.
- Les rides d'expression ne déplacent pas la géométrie.
