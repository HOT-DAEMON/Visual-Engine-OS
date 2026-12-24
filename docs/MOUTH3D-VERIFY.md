# Couche de vérification

Retour : [MOUTH3D.md](MOUTH3D.md) · code : `src/mouth3d/verify/`

`verifyMouth(description, vue)` rend la bouche puis retourne la liste des contrôles.

| Volet | Contrôles |
|---|---|
| Géométrie | sommets finis ; étanchéité peau–lèvres et lèvres–cavité ; commissures jointes ; lèvres devant les dents ; langue contenue par l'arcade ; occlusion close |
| Anatomie | largeur, ouverture interincisive, angle condylien, épaisseur nulle à la commissure, rapport des lèvres, nombre de dents, Bolton, proportions de l'incisive |
| Style | aucune percée de fond ; hautes lumières non saturées ; contraste lèvre / peau ; dents plus claires que cavité et gencive |

## Commandes

```sh
npx tsx scripts/verify-mouth3d.ts 500                 # graines 1–500, variété × expressions
npx tsx scripts/verify-mouth3d.ts 500 --from=501      # graines 501–1000
npx tsx scripts/verify-mouth3d.ts 1 --matrix          # 19³ poses (≈ 100 s)
npx tsx scripts/verify-mouth3d.ts 1 --morphos         # 12 morphologies, pas de 30°
npx vitest run tests/mouth3d.test.ts
```

## Résultats mesurés

| Campagne | Résultat |
|---|---|
| 1 000 graines, code final | 17 880 contrôles, 0 échec |
| Matrice 19³ (une morphologie) | 6 859 poses, 0 échec ; asymétrie gauche/droite 0,3 % |
| 12 morphologies × 7³ | 4 116 poses, 0 échec |
| Tests | 20 / 20 |

## Défauts trouvés par cette couche, puis corrigés dans la géométrie

- Langue traversant latéralement l'arcade inférieure.
- Écart de profondeur résiduel aux commissures ; rictus qui ne s'y annulait pas.
- Contraste lèvre / peau insuffisant après l'assombrissement de la lèvre supérieure.
- Muqueuses haute et basse disjointes d'environ 1 mm aux commissures.

## Une fausse alerte instructive

Des pixels vides dans la fenêtre buccale aux angles obliques traversaient la fenêtre **deux fois** : on voit réellement à travers la bouche, devant les incisives. Une percée est donc définie par une traversée impaire sans aucune surface (`coverage.ts`).

## Limites

- La matrice contrôle la visibilité et la continuité en basse définition, pas l'esthétique.
- Les contrôles de style sont des mesures de valeurs et de contraste : ils ne remplacent pas l'œil.
- Aucune détection de collision entre dents voisines.
