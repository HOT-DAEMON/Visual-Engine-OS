# Statut des restes de `MOUTH-ENGINE-REMAINING.md`

Retour : [MOUTH3D.md](MOUTH3D.md). Seules les lignes « Partiel » ou « Non fait » d'origine sont reprises.

## Traité dans le moteur volumétrique

| Reste d'origine | Désormais |
|---|---|
| Surface interne d'une seule lèvre | muqueuses haute et basse |
| Pas de paramètre de rapport ni de volume | `lips.balance`, `lips.volume` |
| Projection discrète | relief réel, lisible en 3/4 et profil |
| Dents par type seulement, pas d'épaisseur ni d'enfoncement ni de rotation | `teeth.each` |
| Gencive inférieure invisible | arcade 3D (`lowerDepress`) |
| Canines selon l'expression | occlusion naturelle par les lèvres |
| Profondeur de cavité peinte | cavité creusée |
| Joues et plis nasogéniens non traités | `cheeks` (voir chantier 5) |
| Rotation X/Y/Z (T6) | fait, hors perspective |
| Condyle, interpolation, visèmes | fait ; synchronisation son partielle |
| 1 000 graines, matrice de rotations | exécutées ([VERIFY](MOUTH3D-VERIFY.md)) |

## Reste à faire

- Contraction du menton selon sa **projection** (aucun paramètre de projection du menton).
- Lumière qui traverse l'émail à contre-jour ; reflet rouge de la langue sur les dents ; préréglages des six éclairages.
- Dos de la langue, torsion ; palais visible sans plonger la vue.
- La lèvre supérieure monte d'environ 3 mm à pleine ouverture : choix assumé, alors que l'exigence d'origine la veut immobile.
- Balayage systématique des combinaisons d'expressions ; matrice menton × mâchoire × expression ; croisement avec lumière et rendu.
- Migration de `random-face` hors de `mouthFor`.
- Mesure de diversité (plus proche voisin) de la nouvelle variété.

## Fonctions du 2D non portées (le 2D reste nécessaire pour elles)

Fente labiale (`cleft`), affaissement (`sag`), hauteur et visibilité du bord du vermillon, 22 palettes nommées et dégradés, 8 modes graphiques, visibilités géométrique / graphique / lumineuse par composant, 8 finitions, zones sèches et gerçures, troisièmes molaires, ainsi que les variantes propres à la grammaire expressive (tremblement, exagération).

## Problèmes connus hors périmètre (non touchés)

- `tests/nose-visibility.test.ts` : échec antérieur signalé par le document d'origine.
- Anneau sous la lèvre inférieure (rendu 2D, `render/face/jaw.ts`).
- Erreurs `tsc --noEmit` antérieures dans des scripts et deux tests de cheveux.
