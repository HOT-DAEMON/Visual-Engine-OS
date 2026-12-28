# Nez volumétrique : raccords, ombre dessinée et contacts (passe 2)

Périmètre : le nez volumétrique seul (opt-in `nose.volume`). Aucun générateur ajouté.
Preuves : [`artefacts/nez-transitions-2/`](../artefacts/nez-transitions-2/README.md).
Restes à faire et limites : [NOSE-TRANSITIONS-2-REMAINING.md](NOSE-TRANSITIONS-2-REMAINING.md).

## Causes constatées au rendu

- L'aile était un ellipsoïde court qui n'atteignait ni la pointe ni son propre sillon.
- La columelle était noyée dans le plan de base.
- L'ombre mêlait calcul au pixel et dessin : marches, aiguilles, pâtés.
- De face, plusieurs familles donnaient la même ombre.

## Forme (`sdf.ts`, `sulcus.ts`)

| Raccord | Réalisation |
|---|---|
| Aile | `wingBody` : coussin fermé par la courbe du sillon et un bord narinaire arqué |
| Pointe → aile | voile de tissu mou, réglé par `tip.alarBlend` ; rebord prolongé jusqu'au lobule |
| Aile → joue | le sillon s'enroule sous le pied de l'aile |
| Pointe → columelle → septum | un couloir sous chaque narine : la columelle devient une crête à pieds élargis |

Le couloir ne prend que la marge restante sous `GUTTER_CAP` : sur un plancher déjà relevé
(asymétrie, rebord rétracté) il entamait le flanc au-dessus de la pointe (`vol.nose.tip-ala`).
Le seuil narinaire suit le couloir (`vol.nose.sill-lip`).

## Dessin (`cel.ts`, `paint.ts`)

- Deux formes à un ton : plan latéral opposé à la lumière, plan de base. La couture garde le ton de la joue.
- Le bord interne du plan latéral suit le relief du profil : bosse, ensellure et déviation se lisent de face.
- Trait du rebord narinaire (`alarRimLine`), visible de profil au-dessus de la bande columellaire.
- Contour d'occultation à hystérésis (`occlusionInk`) : saut franc, prolongé, de longueur minimale.
- Plus de cœur d'ombre ni de pli calculés au pixel en mode dessiné.
- Le trait du pli s'efface quand la surface est vue de chant.

## Vérification

| Règle | Mesure | Borne | Observé (14 familles, graine 102) |
|---|---|---|---|
| `vol.nose.columella-show` | la columelle pend sous les couloirs (U) | 0,006 – 0,035 | 0,013 – 0,022 |
| `vol.nose.ala-cheek` | jour entre l'aile et la joue (U) | ≤ 0,002 | 0,0005 |
| `vol.nose.cel-islands` | ombre hors de ses deux formes principales | ≤ 2 % | ≤ 0,9 % (avant le plafond du couloir) |

Bornes de choix artistique, calibrées sur le moteur, non mesurées sur des sujets.
Tests et défauts injectés : `tests/nose-volume-contacts.test.ts`.

Empreintes : seules les 18 entrées `volume-*` ont été réécrites. `2d:veil` et `2d:sculpted`
diffèrent de la référence du dépôt **sans ces changements** (commits antérieurs au lot) ;
leur référence n'a pas été touchée.

## Assertion modifiée

`tests/nose-volume-views.test.ts`, défaut « sans cœur d'ombre » : `vol.nose.view-coherence`
ne le détecte plus sur `droit`. La règle est inchangée ; le test vérifie directement
l'aplatissement du profil (chute d'au moins 15 % de la mesure d'arête à 90°).
