# Artefacts — passe 38 (modelé continu, nuque festonnée, longs en mèches enfants)

Preuves visuelles, **toute la tête**, avant (HEAD `c5c2060`, passe 37) / après (passe 38). Description : `docs/HAIR-PASS38-SMOOTH.md` ; ce qui reste : `docs/HAIR-PASS38-REMAINING.md`.

| Fichier | Contenu |
|---|---|
| `01-carre-avant-apres.png` | carré, graines 3, 7, 12 (`#2a1d18`) : rideau sans coupe horizontale ni paliers, nuque en festons |
| `02-sleek-avant-apres.png` | longs lisses, graines 3, 9, 14 : retombée en 4 à 8 pointes de longueurs inégales ; bloc noir derrière l'oreille (graine 9) supprimé |
| `03-detail-bob7-avant-apres.png` | détail carré graine 7 : bloc/coupe horizontale du rideau droit disparus, dégradé continu |
| `04-coloris-blond-roux-argent.png` | longs (21, 33, 47) et carrés (7, 30, 45) en blond, roux, argent — 3 coloris de plus que la passe 37 |

## Régénérer
```
git worktree add /tmp/old c5c2060 && ln -s "$PWD/node_modules" /tmp/old/node_modules
(cd /tmp/old && npx tsx scripts/hair-grammar/render-pass34.ts /tmp/art/before bob 3,7,12 '#2a1d18' 1000 'crop=262,262,336,420')
npx tsx scripts/hair-grammar/render-pass34.ts /tmp/art/after bob 3,7,12 '#2a1d18' 1000 'crop=262,262,336,420'
# idem sleek 3,9,14 avec 'crop=262,262,336,560' ; détail : bob 7, 2400, 'crop=400,380,200,260,name=detail'
```
Les assemblages avant/après ont été composés avec PIL (côte à côte, légende en tête).

## Ce que ces images ne prouvent pas
6 à 9 graines par famille, 4 coloris, **relues par moi seul** (aucune relecture indépendante). Le « beau » n'est pas mesuré. Défauts encore visibles : voir REMAINING §1.
