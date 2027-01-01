# Passe 53 — couleur, reflets, valeurs

Code : `sweep/finish.ts`, `repr/palette-tint.ts`, `sweep/paint.ts`. Vue d'ensemble : `HAIR-PASS53.md`.

## Vérifié avant de coder
Existaient : rampe laquée mesurée sur la réf. 05 (`palette-lacquer.ts`), dégradé global racine-pointe, reflet
déchiré (`tornSheen`), couleur unique par coiffure. N'existaient pas : teinte par groupe, loi de reflet propre
à la mèche, réglages de reflet, valeur liée à la courbure.

## Teintes par groupe et sous-groupe
Chaque pièce porte une clé `masse/rôle`. Masses : `far` (côté balayé), `near` (côté raie), `back`, `base`,
`flick`, `tendril`. Rôles : `body`, `light`, `shade`, `sheen`, `line`.

```ts
tints: { far: { hue: 22, light: 0.05 }, '*/sheen': { hue: -160 }, 'near/light': { chroma: 0.8 } }
```
Les trois niveaux (rôle partout, masse, clé exacte) se composent. La teinte décale la couleur en OKLab ; la
rampe de valeurs, donc le modelé, est conservée. Sans teinte utile, le rendu est identique à l'octet près.
La clé suit la pièce à tout angle (dos et flancs compris).

## Deux lois de reflet
| | Nappe (grande surface) | Mèche (fine) |
|---|---|---|
| Orientation | EN TRAVERS du flux, suit le dôme | LE LONG de l'axe, flanc éclairé |
| Bord | déchiré | en fuseau, fendu en 1 à 3 traits |
| `intensity` 0–1,6 | opacité | opacité |
| `width` 0,3–2 | hauteur de la bande | largeur du trait |
| `hardness` 0–1 | déchirure nette ↔ halo fondu dessous | trait net ↔ doublé d'un fondu |
| `spread` 0–1 | éclats secondaires (puis côté raie) | nombre de traits |

```ts
finish: { surfaces: 1.2, sheet: { width: 1.9, hardness: 0.1 }, lock: { intensity: 1.4 }, curvature: 1.5 }
```
`surfaces` (0–1,5) dose les grands plans clairs. `curvature` et `torsion` (0–2) font monter la valeur sur le
bombé éclairé d'une mèche et l'assombrissent après une inflexion (envers).

## Grands plans clairs
Cinq plans placés sur les volumes et non sur toute la tête : dôme, face externe du côté balayé, bombé bas du S,
calotte côté raie, lumière renvoyée. Aucun éclaircissement global de la palette.

## Gradients sous rotation
Chaque palier est un point de la pièce, déplacé comme elle, puis reporté sur la corde de l'axe déplacé. Quand
la pièce se replie (tête renversée), l'axe part du pli et la valeur naît en douceur.

## Le reflet suit la lumière
Lumière fixe du monde (haute, devant, côté balayé). Le reflet se tient sur le demi-vecteur lumière et regard,
ramené dans le repère de la tête : il glisse en lacet, en tangage, en roulis et avec la caméra. L'ombre de
rotation suit la normale courante, et elle est nulle de face.

## Mesures contre la référence 05 (`artefacts/hair-pass53/comparaison-ref05.json`)
| Grandeur | Référence | Passe 52 | Passe 53 |
|---|---|---|---|
| lumière | 54,7 % | 38,5 % | 43,3 % |
| reflet | 7,0 % | 3,4 % | 5,1 % |
| ombre profonde | 23,7 % | 31,5 % | 25,2 % |
| ombre | 9,1 % | 23,3 % | 24,2 % |
| palette OKLab, médiane / p90 | — | 0,029 / 0,065 | 0,030 / 0,076 |

Lecture honnête : lumière et reflets progressent mais restent sous la référence ; l'ombre moyenne reste trop
présente, et l'écart p90 de palette s'est élargi. L'essentiel du sombre restant est la masse arrière visible
derrière le cou (le rendu chauve n'a pas d'épaules).

## Limites
- Une couleur en dégradé racine-pointe (`paint`) teintée devient unie dans le groupe teinté.
- `finish` est ignoré par les autres familles.
- `bentGrad` ne s'applique qu'aux mèches portées par une courbe ; les nappes gardent des axes droits.
