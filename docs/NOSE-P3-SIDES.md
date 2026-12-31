# Nez — Priorité 3 : côtés, dômes, pointes, greffes

## Asymétrie par côté (`nose.sides.left|right`, `face/nose/sides.ts`)
`left` = côté gauche de l'image. Absent ou nul : rendu identique (vérifié par empreintes).

| Réglage (−1 … 1) | Effet | Où il se voit en dessin |
|---|---|---|
| `flare` | évasement de l'aile (rétrécir pèse moins) | face |
| `height`, `lift` | hauteur et insertion de l'aile | face |
| `nostrilSize`, `nostrilShape`, `nostrilTilt` | narine | contre-plongée |
| `wall` | pente de la paroi | côté à l'ombre et ombre calculée seulement |
| `groove` | sillon aile-joue | profil (de face, le contour le recouvre) |

Le générateur (`grammar/side-draw.ts`) tire ces écarts, région par région, quand l'asymétrie n'est pas `none`
(47,2 % des nez sur 3000 graines). Des nez aléatoires existants changent donc.

## Dômes (`nose.domes`)
- `height` : déplace la boule et son reflet ; visible de face et de trois quarts, à peine de profil.
- `pinch` : encoche dôme ↔ crus latéral. Au-delà de 0,25, l'ombre mord la boule ; le trait n'existe que sur les
  pointes assez grandes et à moins de 20° de lacet.
- `separation` > 0,62 : deux reflets, même sans pointe fendue.

## Tailles de pointe
Le reflet suit la taille de la boule ; le profil du lobule va de 0,55 à 1,9 (avant 0,7 à 1,5).

## Greffes (`composeNose(seed, { graft: { dorsum, tip, base } })`, option `noseGraft`)
Seule la valeur centrale des axes d'une région change de famille. La greffe ciblée produit la combinaison voulue ;
la greffe au hasard rend les combinaisons rares à peine plus fréquentes (ordre de 2 à 3 % dans les deux cas).

## Preuves (`artefacts/nez-p3/`)
`05-cotes`, `06-pointe-domes`, `07-greffes`, `08-rendu-2d`.
