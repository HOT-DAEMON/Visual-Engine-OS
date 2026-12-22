# Protocole de mesure des références de lèvres

Objectif : tirer des **nombres** des 18 images de `references/levres/` (et non une impression), puis mesurer le moteur avec la **même définition** pour comparer pomme à pomme.
Scripts : `scripts/measure-levres.py` (références → `measures-levres.json`), `scripts/confront-levres.ts` + `.py` (moteur → `artefacts/mouth-engine-4/confront-levres.json`).

## 1. Ce qui est annoté à la main, ce qui est calculé
- **Annoté à la main** : la boîte (x0,y0,x1,y1) de chaque instance de lèvres et sa classe de brillance (`aplat`, `satin`, `gloss`, `veryGloss`). Voir `BOXES` dans `measure-levres.py`.
- **Calculé** : tout le reste. Aucune valeur n'est saisie à la main.
- **Instances mesurées : 8** (réf. 08 : 3 panneaux ; réf. 17 : 5 panneaux). Choisies parce que fond uni et lèvres isolées (segmentation fiable). Les 10 autres images (photos, peintures sur fond texturé, planches de plusieurs styles) ne sont **pas** mesurées : segmentation non fiable. Elles servent à l'analyse qualitative (§4).
- `15.jpg` et `16.jpg` sont **identiques** (même empreinte MD5) : une seule est à considérer.

## 2. Segmentation (références)
Fond = médiane de la bordure de 3 px. Lèvre = pixels éloignés du fond (distance RGB > 0,12), de dominante rouge (R > 1,25 G et R > 1,1 B), hors blanc pur. Ouverture buccale = plus grand trou intérieur (> 1,5 % de la lèvre) ;
les **autres trous clairs** sont des reflets. Ordonnée de fermeture = milieu de l'ouverture (ou ligne la plus sombre de la bande centrale si lèvres closes).

## 3. Grandeurs
| Grandeur | Définition |
|---|---|
| `aspect` | largeur / hauteur de la boîte des lèvres |
| `upperShare` | épaisseur de la lèvre supérieure / (supérieure + inférieure), colonne centrale |
| `gapRatio` | hauteur de l'ouverture / hauteur des lèvres |
| `lumRatioLowerOverUpper` | luminance médiane inférieure / supérieure |
| `highlight.fraction` | aire des pixels quasi blancs (Y > 0,86, saturation < 0,45) / aire des lèvres |
| `highlight.count` | nombre de reflets distincts d'aire ≥ 0,05 % de la lèvre (écarte les points du modelé de base) |
| `highlight.maxElongation` | √(λ1/λ2) de la plus allongée (traînée vs point) |
| `highlight.lowerCrestY` | position verticale moyenne des reflets de la lèvre inférieure (0 = fermeture, 1 = bord bas) |

## 4. Mesures (voir `measures-levres.json`) et lecture
- **Aspect 1,13 – 1,38** : lèvres de gros plan, pulpeuses, stylisées. Une bouche réelle au repos est plus large (≈ 2 – 2,5) : le moteur (2,3) est anatomiquement juste ; **ne pas le « corriger » vers les références**.
- **upperShare 0,44 – 0,60** : les illustrations exagèrent la lèvre supérieure (réel ≈ 0,35 – 0,45). Le moteur atteint 0,26 par défaut et 0,44 avec `upperLip` 0,9 / `lowerLip` 0,25.
- **Reflets** : aplat et satiné = **aucun reflet net** ; gloss = 6 reflets, fraction 2,0 %, élongation 4,4 ; vernis = 6 éclats, fraction 0,55 %, élongation 6,8.
- **Luminance** : lèvre inférieure plus claire que la supérieure en satiné/vernis peints (1,34 – 1,75), égale en aplat (1,0).
- **Qualitatif (non mesuré)** : réf. 03 « plans » (plans, groupes d'ombre, reflets doux : ordre de construction) ; réf. 12 : noyau plus sombre le long de la fermeture ; réf. 18 : fenêtres verticales sur la lèvre inférieure, arc sur la crête de la supérieure ; réf. 04 : 7 silhouettes de lèvres nommées (non exploitées, voir REMAINING-4).

## 5. Limites (à lire avant de citer un chiffre)
- Classe `veryGloss` : **une seule** instance (17-p6) ; `gloss` : une seule (08-p4). Pas d'écart-type : la tolérance est relative (voir `confront-levres.py`).
- 17-p5 et 17-p6 : `upperShare` non fiable (0,59 et 0,78 : ouverture noire ou reflets qui coupent le masque) ; leurs reflets sont fiables, leur géométrie non.
- Les références sont des illustrations (style marqué) : elles fixent un **style cible**, pas une anatomie.
- Moteur : le masque des lèvres vient de la **géométrie** (formes finales), pas de la couleur (la peau brune du moteur est classée « rouge » par le critère des références). Même définition de reflet, même recadrage.
