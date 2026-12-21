# Passe 46 — Reste à faire, par composant

La passe 46 ne traite QUE l'ourlet de nuque. Les demandes plus larges (« blocs géométriques plaqués », nouvelles coiffures de l'atlas, mèches avec volume) restent ouvertes.

## Nuque (`sleek/nape46.ts`, `sleek/verify46.ts`)
- Aucune référence ne montre de nuque : tous les paramètres (4–7 lobes, cv 0,35–0,7, vallées 0,02–0,07) sont déduits de deux phrases de l'atlas (05, 19). Faire mesurer sur une photo de dos / trois-quarts arrière avant de resserrer les plages.
- 4 graines sur 400 n'ont que 2 pointes (deux grands lobes à vallée faible qui fusionnent) ; le rejet à 3 pointes ne les élimine pas toutes (40 tirages max).
- Borne de périodicité 0,97 : garde de non-régression (max observé 0,94), elle n'agit PAS sur le générateur. Borne d'écart mini 0,045 : minimum de construction, pas un critère perceptuel.
- Certaines graines donnent un ourlet en « cloche » lisse (ex. `wavylong-3`) : moins mécanique mais pauvre. Ajouter des lobes secondaires (petites pointes sur un grand lobe).
- Pas de vue de dos dans la scène : la nuque n'est vérifiée qu'en géométrie sur l'anneau ; le contrôle visuel est de face.
- Les côtés (mèches devant les épaules) gardent leur ourlet de la passe 45.

## Mèches « blocs plaqués » (non traité)
- Les mèches sont encore des bandes plates sans épaisseur : pas d'ombre portée entre mèches, pas de dégradé racine → pointe, reflet global et non par mèche.
- Ces points sont déjà listés dans `HAIR-PASS45-REMAINING.md` (section « Rendu à améliorer ») ; rien n'y a changé.

## Nouvelles coiffures depuis l'atlas (non traité)
- Aucune nouvelle coiffure ajoutée. Familles encore non migrées vers la grammaire de lames/panneaux : `hime`, chignons, `puff`, `twin`, `braid`, ondulées (frange).
- Pas de transcription atlas → descripteurs faite en passe 46.

## Vérification
- Aucune relecture artistique indépendante : les critères de style sont des estimateurs, pas un jugement.
- `tsc --noEmit` a des erreurs préexistantes (scripts/artefacts-eyes-pass26.ts, artefacts-figure-perf.ts, body-refs/hand-shot.ts, artefacts-pass13.ts, tests/hair-pass37.test.ts, tests/hair-pass45.test.ts) ; aucune dans les fichiers de la passe 46. Non corrigées.
- `tests/engine.test.ts` (empreinte first-eye) échoue déjà sur HEAD d'après les notes ; non lié.
- Suite hair complète (`tests/hair-*.test.ts` + `pass44-regime`) : 104 fichiers, 1856 tests passés, 1 échec attendu (`expected fail`) ; durée ≈ 16 min sur 2 cœurs.
