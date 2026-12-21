# Passe 45 — Frange en panneaux et rideaux en lames à largeur variable (réfs 04 et 60)

Branche `feat/hair-grammar`. Famille touchée : `sleek` (frange + rideaux), `bob` (rideaux seulement). Mesures : `HAIR-PASS45-MEASURE.md` ; reste à faire : `HAIR-PASS45-REMAINING.md`. Preuves visuelles : `artefacts/hair-pass45/` (têtes entières, frange, rideau, avant / après).

## Demande et jugement critique
Demande : refaire rideaux et frange en mèches effilées à largeur variable d'après les réfs 04 et 60 (les mèches rendues « restent des blocs géométriques collés »).

Vérification préalable (rien n'a été recodé) : l'effilage et la fourche existent déjà (`makeLock` : fuseau, queue, `tipW`, `tipShape`, crochet ; `fall.ts#forkLocks`, passe 38 ; `hime/clump.ts#Clump` ; `width-program.ts#WidthOp`, jusque-là réservé au ruban 3D). Cause réelle de l'effet « blocs » : (1) CHAQUE mèche est le même fuseau symétrique, (2) posées en dalle dense à pas régulier, (3) bord = rangée régulière de dents ou, depuis la passe 40, coupe franche, (4) aucune hiérarchie panneau → sous-mèche.

Constat décisif : **les réfs 60 et 04 décrivent deux grammaires de frange**. 60 = coupe franche, bord quasi horizontal à fentes étroites (mesuré passe 40) ; 04 = panneaux de largeur et de direction variables, épais à la racine, qui se subdivisent, pointes inégales « ni toutes aiguës ni toutes arrondies », bord = résultat des fins de mèche (atlas 04 §2.3, 4.3, 4.4, 5.4). Les confondre ferait mentir l'une des deux. Décision : un **régime « panneaux » (04)** s'ajoute au régime « coupe franche » (60), qui est conservé (carré, anciennes graines).

## Ce qui est ajouté (tout optionnel, flux PRNG propres : « rejeu fidèle »)
| Descripteur (`SleekSpec`) | Module | Rôle |
|---|---|---|
| `blade45` (`edge, bulge, pinch, needle, cut`) | `sleek/blade45.ts` | **lame** : un bord reste EXACTEMENT celui du fuseau de base, l'autre porte la variation (renflement, pincement via `WidthOp`), enveloppe nulle à la racine et à la pointe, largeur ≤ 0,19 H, contour simple garanti (`bladeSafe`), pointe remontée si le contour passe sous la ligne des cils (`fitCap`). Trois pointes : aiguille / lame / coupée. |
| `panel45` (`w, wCv, spread, longP, kidP`) | `sleek/panel45.ts` | **frange en panneaux** : deux plans, largeurs log-normales inégales, longueurs terminales en mélange (courts / médians / longs), classes de pointes équilibrées (tirage anti-monotonie), ≥ 6 panneaux avant ; **sous-mèches** nées à 42-68 % de la mère, divergeant de 5-14°, peintes DERRIÈRE leur mère. |
| (rideaux) | `blade45.ts#bladeLocks` | les rideaux (amp 0,45) et la retombée fourchue (amp 0,7) deviennent des lames, bord intérieur fixe 75 % du temps, repli sur le fuseau si l'espace du visage (0,75·demi-largeur) se réduit. |

Câblage : `spec.ts` (tirage), `outline.ts#bangLocks` (`panelBangs`), `build.ts` (`bladeLocks`, `panelKids`, `SleekBuild.kids`, ouverture du visage avec les sous-mèches), `look.ts` (sous-mèches peintes avant leur mère). `bob/spec.ts` met `panel45` à `undefined` (coupe franche de la 60 conservée), `wavy/spec.ts` met `blade45` à `undefined` (hors périmètre).

## Couche de vérification (`sleek/verify45.ts`, branchée dans `verifySleek`)
- **Géométrie** : contours simples (aussi à 1,04), largeur ≤ 0,2 H, racine de chaque sous-mèche DANS le contour de sa mère.
- **Anatomie** : aucune pointe sous la ligne des cils (0,427 H centre / 0,5 H côtés, +0,012), sous-mèche ≤ mère + 0,09 H.
- **Style** : cv des largeurs de panneau ≥ 0,12 (observé 0,55 en réf. 04) ; ≥ 2 classes de pointes, aucune > 80 % ; écart-type des hauteurs de pointe ≥ 0,004 H (sinon c'est la coupe franche de la 60) ; ≥ 1 sous-mèche.
- Les contrôles ancrés sur la 60 (écart de pointes, rapport de pointe, fentes `verify39`/`verify40`) sont **désactivés dans le régime panneaux** et inchangés sans `panel45`.
- Étalonnage : `scripts/hair-grammar/calibrate-pass45.ts` ; 80 graines `sleek` + 4 familles sans défaut.

## Itérations visuelles (défauts vus au rendu, corrigés)
Rideaux « en tresse » (amplitude trop forte → 0,45) ; bouts coupés ronds en blocs (tipW 0,2-0,35) ; trop d'aiguilles ; peigne régulier de ~20 pointes (largeur et pas rééquilibrés, sous-mèches 30-50 %) ; triangles de peau entre panneaux (queues raccourcies, plan arrière rapproché) ; bord sur les yeux (plafond continu du contour) ; panneaux arrière trop larges débordant de la masse (plan arrière plus étroit, jamais sous le bord de base).

## Tests
`tests/hair-pass45.test.ts` (rejeu FP44 sur 4 familles, portée, plages, lame, panneaux, comparaison 44/45, 40+40 graines sans défaut, le vérificateur mord). Les tests des passes 30-44 utilisent `tests/pass44-regime.ts` (régime sans `blade45`/`panel45`).
