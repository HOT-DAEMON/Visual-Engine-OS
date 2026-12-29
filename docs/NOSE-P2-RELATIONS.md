# Nez volumétrique — relations et dessin (priorité 2, lot 1)

Mode dessiné (`volume.material.shading: drawn`). Les autres chemins (`veil`, `sculpted`, régions) sont inchangés au pixel.

## Ce qui a changé

| Sujet | Avant | Après | Code |
|---|---|---|---|
| Bord d'ombre | ligne brisée, paliers de `smoothstep` | Catmull-Rom centripète à angles voulus, courbe monotone pour la base | `curves.ts`, `cel.ts` |
| Bord interne du coin | 6 points suivant chaque relief | 3 points, relief moyenné | `cel.ts` |
| Flanc externe (nez larges) | encoche en S (charnu) | flanc qui se resserre en montant | `cel.ts` |
| Contre-plongée | coin réduit à une aiguille | naissance abaissée avec le tangage | `cel.ts` |
| Arc d'encre au-dessus du nez | flottait (aquilin, contre-plongée) | trait court au-dessus de la pointe supprimé | `paint.ts` (`noseFloatY`) |
| Pli aile-joue | deux arcs gris pâles, tirets | un trait projeté, pleins et déliés | `crease-stroke.ts` |
| Trait du rebord narinaire | doublait le pli | retiré | `paint.ts`, `sulcus.ts` |
| Reflet d'aile | voile pâle | net, seulement si `roughness.alae` < 0,7 | `matter.ts` |

## Pli aile-joue

La courbe du sillon est relevée sur la surface de l'aile, rentrée vers son centre, puis projetée.
La profondeur est testée avec une tolérance : la joue et le bombé de l'aile la recouvrent en trois-quarts.
Seul le tronçon continu principal est tracé. Le plein suit `alae.thickness` (0,5 neutre).

## Vérification (`verify-draw.ts`, `tests/nose-volume-draw.test.ts`)

| Identifiant | Nature | Mesure | Borne | Témoin négatif |
|---|---|---|---|---|
| `vol.nose.cel-smooth` | style | virage maximal du bord d'ombre | ≤ 25° | ligne brisée |
| `vol.nose.ink-float` | style | traits courts au-dessus de la pointe | 0 | filtre retiré |
| `vol.nose.crease-read` | anatomie | part du pli tracée d'un seul tenant, ±35° et ±65° | ≥ 0,35 | tolérance nulle |

La géométrie reste couverte par les règles existantes du volume. Les bornes sont des choix de dessin.
Ces trois règles sont appelées par les tests, pas encore par le vérificateur de tête.

## Défauts connus

- Épaté de face : une petite miette d'encre près d'une aile.
- Épaté en contre-plongée : petite aiguille d'ombre au sommet du coin.
- Charnu à −35° : décroché d'ombre près de l'aile.
- Tombant : la part du pli tracée descend à 0,53 ; à contrôler à l'œil.
- Les règles ont été balayées sur les 14 familles ; 13 mesures précèdent la correction du flanc externe et le plein variable du trait.

## Restant à faire

Voir `NOSE-P2-RELATIONS-REMAINING.md`.

Preuves : `artefacts/nez-p2-relations/`.
