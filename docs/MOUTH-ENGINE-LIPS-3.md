# Moteur de bouche, 4e passe : lèvres sculptées, dents par dent, lumière dans les dents

Suite de [LIPS-2](MOUTH-ENGINE-LIPS-2.md). Protocole et chiffres des références : [`references/levres/protocoles.md`](../references/levres/protocoles.md). Statut point par point : [REMAINING-4](MOUTH-ENGINE-REMAINING-4.md).

## Problème constaté (mesuré, pas supposé)
Le fini « brillant » historique était **une tache blanche floue** sur la lèvre inférieure (ellipse). Les références brillantes (08-p4, 17-p6, 18) montrent des reflets **nets, fragmentés** (4 à 6 pièces, élongation 4,4 à 6,8) qui suivent la courbure.
Le contrôle automatique le confirme : les rendus brillants d'AVANT échouent à la confrontation (0 reflet, alors que les références en ont 4 à 6) ; ceux d'APRÈS passent (sauf un cas, voir REMAINING-4).

## `finish.sculpt` (neutre : `mode: 'off'` = rendu identique à l'octet près, test dédié)
| Paramètre | Effet | Référence |
|---|---|---|
| `specular.kind` | `soft` (voile), `streak` (crête interrompue), `window` (2–4 fentes inclinées), `multi` (crête + fenêtres + étincelles) | 08-p4, 17-p6, 18 |
| `specular.strength` / `sharpness` / `spread` / `seed` | force, netteté du bord, nombre de pièces, graine déterministe | |
| `zones.upper/lower/center/edges` | brillance par région (humidité LOCALISÉE) | 05, 07, 17 |
| `core` | couleur plus profonde le long de la fermeture | 06, 11, 12, 17 |
| `rim` | liseré de lumière réfléchie au bas de la lèvre inférieure | 05, 07 |
| `planes` | lèvre supérieure sombre (face vers le bas), inférieure éclairée | 03, 17 (lum. 1,34 – 1,75) |

Géométrie pure : `src/face/mouth/ext/sculpt.ts` (`sculptGeo`, testable sans rendu). Rendu : `src/render/face/structure/mouth-ext/sculpt.ts`. **Tout est rogné par la forme finale des lèvres** (clipPath) : un reflet ne déborde jamais.
La force suit la brillance du fini (`f = min(1, 1,25·gloss)^1,2`) : mat ≈ 0, satiné = voile, brillant = reflets quasi blancs. La lumière décale les reflets vers elle.

## Dents par dent : `dentition.teeth[]`
`slot`, `arch`, `width`/`height` (±40 % / ±45 %), `shift`, `tilt` (°), `turn` (rotation axiale : largeur apparente réduite + bord décalé), `taper`, `corner`, `yellowing`. Vide = neutre.
Une dent surchargée reste dans l'ouverture visible (décalage borné). Contrôle : chevauchement de deux voisines ≤ 45 % de la plus étroite.

## Lumière dans les dents (`cavityLight.bounce`, `cavityLight.enamel`)
`bounce` : bord libre rougi par la langue (plus fort langue haute, dents inférieures). `enamel` : translucidité à contre-jour (bord chaud, couronne éclaircie). Chaque dent est rognée par sa couronne. À 0 : aucun balisage.

## Visèmes corrigés
**FV** : `dentition.tuck` repeint les couronnes supérieures sur la lèvre inférieure (ombre de contact, rognées par la lèvre). **TH** : position de langue `teeth` (elle était `floor` : la langue sortait sans passer entre les dents).

## Transitions (T7, tranche)
`src/face/mouth/grammar/timeline.ts` : `blendLayers`, `sampleTimeline`, `sampleFrames`. On interpole les **intensités des couches** (jamais le patch compilé, la composition étant non linéaire). Extrémités exactes, anticipation (`lead`) pour la coarticulation. Déterministe.

## Vérification (3 couches, `src/verify/mouth-sculpt.ts`)
- **Géométrie** : reflets finis, non dégénérés, centrés dans leur lèvre ; bandes de noyau finies.
- **Anatomie** : crête dans l'épaisseur de la lèvre inférieure (≥ 15 % d'un bord) ; lèvre supérieure pas plus brillante que l'inférieure (avertissement) ; surcharges de dents sans chevauchement > 45 %.
- **Style** : reflets rognés par les lèvres ; un fini mat ne produit aucun reflet net (< 0,4) ; un fini très brillant en produit (> 0,5) ; + confrontation chiffrée aux références (`confront-levres.py`).
