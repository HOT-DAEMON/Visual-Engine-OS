# Bouche volumétrique, version 3 : jugement et travaux

Retour : [MOUTH3D.md](MOUTH3D.md) · [vérification](MOUTH3D-V3-VERIFY.md) · [reste à faire](MOUTH3D-V3-REMAINING.md) · preuves : [`artefacts/mouth3d-v3/`](../artefacts/mouth3d-v3/README.md)

## Jugement sur les consignes (avant de faire)

- **« Moteur de cheveux »** : les deux documents de travail traitent de la bouche. C'est la bouche qui a été traitée.
- **Ne pas repartir de zéro.** Le moteur volumétrique couvrait déjà l'essentiel des 9 chantiers. La valeur était dans les défauts **visibles** et les lignes « partiel / non fait », pas dans des paramètres de plus.
- **Problèmes « connus » périmés.** Le croisement d'arcades (`KNOWN` est vide dans `tests/mouth-ext2.test.ts`) et le plantage de `random-face` sur `anguished` (voir [REMAINING-4](MOUTH-ENGINE-REMAINING-4.md)) étaient déjà corrigés.
- **Refusés, avec raison** : reconnaître les phonèmes dans un son (il faut un modèle acoustique) ; simuler muscles et graisse (coût sans gain visible à cette échelle) ; migrer `random-face` (déplacerait toutes les graines historiques).

## Défauts corrigés (constatés sur les rendus)

| Défaut | Cause | Correction |
|---|---|---|
| Tête entière : menton pendant, encoche sous la mâchoire | le poids mandibulaire était atténué en profondeur et sur les côtés | `mandibleWeight` : tout ce qui est sous la ligne commissure → condyle suit la mâchoire |
| Grande ouverture : aplat noir | rien derrière la langue | oropharynx en géométrie (`anatomy/pharynx.ts`) |
| Langue « en cœur », deux bosses | sillon creusé jusqu'à la pointe | sillon fondu avant la pointe ; la langue se creuse en grande ouverture |
| Triangle noir entre 11 et 21 | rétrécissement symétrique de la couronne | côté mésial presque droit : les centrales se touchent |
| La moue gonflait les lèvres (volume × 1,76), le serrage en faisait disparaître (× 0,30) | loi d'épaisseur sans conservation | volume conservé (1,00) ; serrage 0,65 (lèvres roulées) |
| Peau foncée, mode trait : trait de même valeur que la peau | couleur fixe | trait à 30 % au plus de ce qu'il couvre ; ton discret sur la lèvre inférieure |
| Contre-jour : liseré orange **dans** la bouche | `rim` appliqué partout | réservé aux surfaces externes |
| Rides en étoile à la moindre moue | amplitude linéaire, sans âge | amplitude au carré, proportionnée aux sillons du visage |
| `/k/` `/g/` levaient la pointe de la langue | un seul canal de langue | `tongue.tip` et `tongue.back` séparés |
| Gouttes flottant devant le menton | trajectoire extrapolée | elles suivent la peau posée |

## Nouveautés et plages élargies

- **Gosier** : `palate.{velum, uvula, tonsils, rugae}`. Voile mobile, luette, arcs palato-glosses et palato-pharyngiens, amygdales, paroi.
- **Dents** : `form` (conoïde, Hutchinson, gémination, hypoplasie), `chipKind` (angle, bord, encoche), `crack`, `stain`, sillons et périkymaties, `teeth.arch.{form, width}`, transmission de ce qui est derrière près du bord libre.
- **Gencives** : `melanin`, `thickness` (biotype), sillon gingival libre en géométrie, bosses radiculaires.
- **Muscles et joues** : élévateurs et abaisseurs par côté, `buccinator`, `cheeks.masseter` (visible sur la tête), coussinet de la pommette tiré par le sourire, joue tendue en grande ouverture.
- **Salive** : réfraction (espace écran), `thickness`, `continuity`, nappe vestibulaire, gouttes sur le menton (`dropletsAt.t` jusqu'à 2,5).
- **Parole** : `textToPhones` (français → phonèmes horodatés), voyelles `ue` `eu` et nasales, `R` uvulaire, voile abaissé sur `m n an on in`.
- **Grammaire 2D en volume** : `express` accepte `{ family, variant }` ; les 55 variantes passent par `host/grammar-bridge.ts`. Aucun chemin 2D n'est orphelin (testé).
- **Variété** : arcade, biotype, mélanine, masséter, amygdales, film salivaire et anomalies rares, corrélés à la morphologie.

## Utilisation

```ts
import { renderMouth, express, textToPhones, animate } from './src/mouth3d';

renderMouth({ jaw: { open: 0.9 }, palate: { tonsils: 0.8, velum: 0.2 } }).png;
renderMouth(express({}, [{ family: 'contempt', variant: 'smirk', intensity: 1 }])).png;
renderMouth({ teeth: { arch: { form: 'square', width: 0.6 }, each: { '12': { form: 'peg' } } } }).png;
animate({}, textToPhones('Bonjour, la bouche parle.'), 24);
```

## Compatibilité

- Le moteur 2D a ensuite reçu les mêmes capacités : [parité 2D](MOUTH2D-PARITY.md). `g2p-fr.ts` vit désormais dans `src/face/mouth/shared/`.
- **Une même graine donne une bouche volumétrique différente d'avant** : nouveaux traits, volume conservé, contact des incisives. Les tirages antérieurs de `generateMouth` restent dans le même ordre ; les nouveaux utilisent un troisième flux.
