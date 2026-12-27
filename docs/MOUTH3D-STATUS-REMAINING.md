# Statut des restes de `MOUTH-ENGINE-REMAINING.md`

Retour : [MOUTH3D.md](MOUTH3D.md). Seules les lignes « Partiel » ou « Non fait » d'origine sont reprises. Mis à jour en [passe 2](MOUTH3D-V2.md), complété en [version 3](MOUTH3D-V3.md) (grammaire 2D portée, matrice croisée avec lumière et rendu).

## Traité dans le moteur volumétrique

| Reste d'origine | Désormais |
|---|---|
| Surface interne d'une seule lèvre | muqueuses haute et basse |
| Pas de paramètre de rapport ni de volume | `lips.balance`, `lips.volume` |
| Projection discrète | relief réel, lisible en 3/4 et profil |
| Dents par type seulement | `teeth.each`, `teeth.wisdom` |
| Gencive inférieure invisible | arcade 3D (`lowerDepress`) |
| Canines selon l'expression | occlusion naturelle par les lèvres |
| Profondeur de cavité peinte | cavité creusée |
| Joues et plis nasogéniens non traités | `cheeks` |
| Rotation X/Y/Z, condyle, interpolation, visèmes | faits, perspective comprise |
| Menton selon sa projection | `cheeks.chin` + mentonnier automatique |
| Lumière dans l'émail, reflet rouge, six éclairages | `look.enamelLight`, `look.bounce`, `look.preset` (approximations peintes) |
| Dos de la langue, torsion | `tongue.dorsum`, `tongue.twist` |
| Lèvre supérieure immobile | `lips.upperFollow: 0` (défaut 1, voir [V2](MOUTH3D-V2.md)) |
| Balayage des expressions, menton × mâchoire × expression | `scripts/sweep-mouth3d.ts` (399 poses) |
| Mesure de diversité | plus proche voisin, 400 graines |
| 1 000 graines, matrice de rotations | exécutées ([VERIFY](MOUTH3D-VERIFY.md)) |

## Fonctions du 2D portées

Fente labiale, affaissement, hauteur et netteté du bord du vermillon, 22 palettes et dégradés, liner, 8 modes graphiques,
visibilités relief / trait / lumière, 8 finitions, sécheresse et gerçures, troisièmes molaires, tremblement, exagération.

## Reste à faire

Liste par composant : [MOUTH3D-V3-REMAINING](MOUTH3D-V3-REMAINING.md). Palais de face : invisible tête droite, ce qui est anatomique.
Croisement systématique avec lumière et rendu : fait en version 3 ([vérification](MOUTH3D-V3-VERIFY.md)). Migration de `random-face` : non faite (graines historiques).

## Problèmes connus hors périmètre (non touchés)

- `tests/nose-visibility.test.ts` : échec antérieur signalé par le document d'origine (non rejoué ici).
- Anneau sous la lèvre inférieure (rendu 2D, `render/face/jaw.ts`).
- Erreurs `tsc --noEmit` antérieures dans des scripts et des tests de cheveux.
