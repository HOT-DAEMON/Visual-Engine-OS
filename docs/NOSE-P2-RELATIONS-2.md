# Nez — priorité 2, lot 2 : relations et transitions dessinées

Mode dessiné (`cel2` / `cel3`, style `smooth` ou `toon`) du nez volumétrique. Aucun générateur parallèle : tout s'ajoute à `src/head-turntable/nose-volume/`.

## Pointe → columelle → septum (`transitions.ts`, `paint.ts`)

Avant : vu d'en dessous, la base était un seul aplat, la columelle n'existait pas.
- Lumière réfléchie (`REFLECTED` = 0,42) posée dans l'ombre, en sablier : évasée sous la pointe, pincée au milieu, rouverte aux pieds.
- Elle suit l'axe et la demi-largeur de la columelle du champ, seulement sur les surfaces tournées vers le bas, jamais dans les narines.
- Proportions : choix de dessin, non mesurés sur des sujets.

## Pli lobule-aile (`crease-stroke.ts`)

Arc projeté sur la peau, lissé en parabole ; force et longueur suivent `tip.alarBlend` (0 franc, 1 aucun trait).
Il n'est PAS dessiné, après jugement sur image :
- vu d'en dessous (`pitch` > `FACET_PITCH_MAX`) : il barrait le reflet ;
- sur une petite pointe (`FACET_TIP_MIN`) : il rongeait le reflet ;
- sur une pointe bulbeuse (`FACET_OUTER_MIN`) : le pli franc disparaissait là où le pli doux se voyait.

**Portée réelle** : parmi les huit familles de test (graine 102), seule `epate` le reçoit. Sur les sept autres, `tip.alarBlend` n'a aucun effet dessiné.

## Miettes d'encre

Le pli aile-joue vu de bout tassait des dizaines de points sur quelques pixels. Un trait plus court que `STROKE_MIN` à l'écran n'est plus tracé.

## Vérification (`verify-relations.ts`, branchée dans `verify.ts`)

| Couche | Règle | Ce qui est mesuré |
|---|---|---|
| géométrie | `vol.nose.facet-on-skin` | écart du pli à la peau |
| géométrie | `vol.nose.columella-clear` | part des narines recouvertes par la lumière |
| anatomie | `vol.nose.columella-read` | columelle d'un seul tenant, en contre-plongée |
| anatomie | `vol.nose.facet-read` | pli présent si demandé, absent sinon |
| style | `vol.nose.ink-blot` | aucun pli réduit à une tache |

Les règles de dessin existantes (`crease-read`, `cel-smooth`, `ink-float`) sont branchées au même endroit.
Une règle verte ne suffit pas : le pli rongeait le reflet alors que toutes passaient. Contrôler les planches.

## Preuves (`artefacts/nez-p2-relations-2/`)

`npx tsx scripts/nose-volume/artefacts-p2-relations2.ts <columelle|pli-epate|pli-grand|tete> <dossier> [suffixe]`
- `columelle-avant/apres` : lignes `droit`, `charnu`, `epate`.
- `pli-epate-*`, `pli-grand-apres` : lignes `alarBlend` 0 / 0,5 / 1.
- `tete-*` : tête entière. À cette échelle les changements sont presque invisibles.
- État « avant » : commit `a4326e82` ; état « après » : même base, avant le dernier rebase.

Restes : `docs/NOSE-P2-RELATIONS-2-REMAINING.md`.
