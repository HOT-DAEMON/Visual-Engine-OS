# Passe 45 — Mesures (réf. 04) et statut des valeurs

Statuts : **observé** (mesuré sur l'image), **déduit** (raisonné d'après l'observation / l'atlas), **inconnu**. Une seule image (réf. 04) et n petit : tout ce qui est « observé » ici a un IC large.

## Observé sur la réf. 04
| Grandeur | Valeur | Statut |
|---|---|---|
| Fragments de reflet brun sur la frange | n = 8, largeur moyenne ≈ 20 px, cv 0,55, intervalles 6-21 px | observé |
| Étendue de la frange | ≈ 350 px (x 195-545), ≈ 8-10 panneaux | observé (à l'œil sur gros plans ×3) |
| Espacement des lignes d'encre de panneau | ≈ 30-45 px | observé |
| Pointes de frange | atteignent la ligne des cils ; inégales, ni toutes aiguës ni toutes arrondies | observé (visuel) |
| Mèches en faucille asymétriques, lignes d'encre fines effilées depuis le corps, longues mèches latérales se fendant en brins à pointe d'aiguille, bandes de reflet brunes déchirées | présence | observé (visuel) |
| Bord inférieur de la frange par balayage de luminance | **échec** : la frange touche les cils et les sourcils | inconnu (non mesurable ainsi) |
| Largeur LE LONG d'une mèche (profil), longueurs de sous-mèche, angles de divergence | — | inconnu |

## Valeurs du moteur et statut
| Paramètre | Plage | Statut |
|---|---|---|
| Largeur de panneau `w` | 0,078-0,1 H (corps visé ; plan arrière ×0,85, plafonds 0,125 / 0,1) | déduit (rapport étendue / nombre de panneaux), recalé au rendu |
| cv des largeurs `wCv` | 0,36-0,5 | déduit de l'observé 0,55 (réduit : troncature des plafonds) |
| `spread` des longueurs | 0,04-0,07 H | déduit |
| Part de longues `longP`, de sous-mèches `kidP` | 0,1-0,22 ; 0,3-0,5 | déduit |
| Bord fixe `edge`, renflement `bulge`, pincement `pinch` | 0,55-0,95 ; 0,18-0,42 ; 0,25-0,5 | déduit (rendu) |
| Part d'aiguilles `needle`, de bouts coupés `cut` | 0,16-0,3 ; 0,12-0,2 | déduit |
| Naissance des sous-mèches | 42-68 % de la mère, 5-14° | déduit (atlas 04 §2.3) |
| Plafond de pointe | 0,427 H centre, 0,5 H côtés (+ contour ≤ 0,443) | repris de `EDGE_MAX` (passe 39/44) |
| Seuils de classes de pointe (largeur à 95 %/max) | < 0,12 aiguille, < 0,4 lame, sinon coupée | déduit ; part ≈ 20/55/25 % sur 10 têtes |

## Bornes du vérificateur (`P45`)
cv ≥ 0,12 ; classe dominante ≤ 80 % ; écart-type des pointes ≥ 0,004 H (la coupe franche de la 60 : bord plat ≤ 0,005 H d'étendue) ; excès sous les cils ≤ 0,012 H ; sous-mèche au plus 0,09 H plus longue que sa mère. Statut : **déduit**, étalonné sur la sortie (80 graines) pour ne pas refuser le moteur ; ce sont des planchers anti-régression, pas des mesures de la 04.

## Mesure de la sortie (80 graines `sleek`)
Panneaux avant ≥ 6 ; cv des largeurs 0,12-0,45 ; 2 à 3 classes de pointes ; écart-type de pointe 0,004-0,04 H ; 1 à 8 sous-mèches ; largeur max 0,16-0,19 H ; excès sous les cils ≤ 0,004 H ; 0 contour qui se recoupe ; 0 sous-mèche hors de sa mère. (`scripts/hair-grammar/calibrate-pass45.ts`.)
