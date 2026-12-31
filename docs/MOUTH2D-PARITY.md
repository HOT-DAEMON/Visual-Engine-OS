# Bouche 2D : parité avec le moteur volumétrique

Voir aussi : [écarts restants](MOUTH2D-PARITY-REMAINING.md) · [MOUTH3D-V3](MOUTH3D-V3.md) · preuves : [`artefacts/mouth2d-parity/`](../artefacts/mouth2d-parity/README.md)

## Pourquoi

La version 3 n'avait enrichi que le moteur volumétrique : le 2D avait été gelé pour ne pas déplacer les visages existants, sans que ce choix ait été demandé. Les deux moteurs doivent être implémentés explicitement. Ce document dit ce qui l'est, et comment.

## Principe

- **Une source commune** pour ce qui n'est pas du dessin, dans `src/face/mouth/shared/` :
  - `anatomy.ts` : vocabulaire (formes et cassures de dent, arcades, états de salive, phonème horodaté) ;
  - `g2p-fr.ts` : texte français → phonèmes (déplacé depuis `mouth3d/`, non copié) ;
  - `traits.ts` : traits corrélés à la morphologie, tirés de la même façon ;
  - `pairwise.ts` : plan croisé par paires.
- **Deux rendus explicites** : vectoriel (2D) et volumétrique (3D).
- **Défauts neutres en 2D** : rien ne change tant qu'on ne demande rien.
- **Un test de parité** (`tests/mouth-parity.test.ts`) : chaque capacité de sa table doit changer les DEUX rendus.

## Table de correspondance

| Capacité | 2D (`mouth.*`) | 3D |
|---|---|---|
| Arcs du voile, paroi | `oral.isthmus.fauces` | toujours présents (`palate`) |
| Amygdales, voile, luette | `oral.isthmus.{tonsils, velum, uvula}` | `palate.{tonsils, velum, uvula}` |
| Dos de la langue | `oral.tongue.back` | `tongue.back` |
| Cassure : angle, bord, encoche | `dentition.broken[].kind`, `teeth[].chipKind` | `teeth.each.*.chipKind` |
| Conoïde, Hutchinson, gémination, hypoplasie | `dentition.teeth[].form` | `teeth.each.*.form` |
| Fêlure, usure, relief, translucidité, teinte | `teeth[].{crack, wear, relief, translucency, color}` | mêmes noms |
| Tartre | `dentition.stain` | `teeth.stain` |
| Forme et largeur d'arcade | `dentition.arch.{form, width}` | `teeth.arch` |
| Mélanine, biotype | `dentition.gumline.{melanin, thickness}` | `gums.{melanin, thickness}` |
| Salive (états, gouttes, filaments, film) | `saliva.{state, droplets, strings, thickness, continuity}` | `saliva.*` |
| Élévateurs et abaisseurs par côté | `muscles.{raiseL, raiseR, depressL, depressR}` | `muscles.upperRaiseL…` |
| Masséter, joues gonflées ou creusées | `muscles.{masseter, puff, hollow}` (modelé) | `cheeks.*` (volume) |
| Buccinateur | `muscles.buccinator` | `muscles.buccinator` |
| Gencive : récession, inflammation, piqueté, sillon, liseré, irrégularité, papilles, teinte | `dentition.gumline.*` | `gums.*` |
| Récession d'une dent | `teeth[].recession` | `teeth.each.*.recession` |
| Salive : humidité par zone, gouttes placées, taille, rayon et rupture des fils, ancrage, accumulation, écoulement, teinte, reflet | `saliva.{local, dropletsAt, dropletSize, stringRadius, breakLength, stringAnchor, pool, flow, tint, glint}` | mêmes noms |
| Parole d'un texte | `speak2D(base, textToPhones(t), instant)` | `toMouth(base, poseAt(…))` |
| 21 expressions nommées | `express2D(base, nom)` | `express(base, [{ name }])` |
| 55 variantes de grammaire | grammaire d'origine | `express(base, [{ family, variant }])` |

## Utilisation

```ts
import { express2D } from './src/face/mouth/grammar/named';
import { speak2D } from './src/face/mouth/speech-2d';
import { textToPhones } from './src/face/mouth/shared/g2p-fr';

const bouche = { anatomyEngine: 'structured', mouth: {
  lips: { mode: 'detailed' }, dentition: { mode: 'individual', arch: { form: 'square', width: 0.5 } },
  oral: { mode: 'anatomical', isthmus: { fauces: 1, tonsils: 0.6 } }, saliva: { state: 'strings' },
} } as const;
express2D(bouche, 'shout');
speak2D(bouche, textToPhones('Bonjour la bouche.'), 0.4);
```

Une description 2D pilote aussi la 3D : `fromFaceMouth(params)` transmet les nouveaux champs. Le gosier, les anomalies et la denture individuelle demandent les modes `anatomical` et `individual`.

## Vérification (`src/verify/mouth-rich.ts`)

Coordonnées finies ; luette dans la cavité, médiane et courte ; arcs symétriques ; amygdales laissant passer ; gouttes sur la lèvre inférieure ; filaments du haut vers le bas ; écoulement au-dessus du menton ; masséters hors de la bouche ; trait lisible sur la peau. Testée sur 60 tirages (3 niveaux).

## Ce qui change pour les rendus existants

- Sur 48 empreintes de référence, **44 sont identiques**. Les 4 autres sont en mode trait sur peau foncée : le trait avait la valeur de la peau, il est désormais lisible.
- **`mouthExtDraw` donne d'autres bouches** pour une même graine : il tire les axes de parité (flux distincts), dont des réglages fins de gencive, salive et joues, rares pour les pathologies.
- `face-variety.test.ts` écarte `saliva` et `muscles` de `random-face`, comme les autres extensions de bouche ; `mouth-ext-variety.test.ts` exige en contrepartie que tous leurs axes varient.
- 3D : refonte de la couche commune sans effet (500 graines identiques) ; seul le pont `fromFaceMouth` transmet davantage.
