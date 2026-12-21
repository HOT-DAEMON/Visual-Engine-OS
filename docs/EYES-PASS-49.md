# Passe 49 — iris à part par référence, pupilles multiples organiques

Principe corrigé en cours de passe : **une référence = un iris à part**. Un atome tiré d'une référence ne se greffe jamais sur l'iris d'une autre (la première version plaquait un « emblème » soleil / lune sur des iris de la réf. 10 : retirée). La richesse vient de la variation DANS la famille.

## 1. Quatre familles d'iris (`src/generation/eye-iris-families-photo3.ts`)
| Famille | Réf. | Contenu (systèmes existants + `emblem` / `halftone`) |
|---|---|---|
| `sunburst-gold` | 41 | fibres denses jaune-orange, centre orangé, bout rouge-magenta au limbe (`accent`), étoile à 4 branches |
| `pop-halftone` | 44 | bille rose-violet, trame de points décroissante (`halftone`), étoiles, bulles |
| `sun-gold` | 45a | disque solaire annelé, rayons alternés droits / ondulés (`emblem`) |
| `moon-night` | 45b | fond bleu nuit, croissant qui épouse la pupille, rayons fins, étoiles (`emblem`) |

- **Mesuré** : `scripts/eye-refs/extract_iris_photo3.py` réutilise `measure()` de `extract_iris_photos.py` (aucun code de mesure dupliqué) → `references/eyes/measures-iris-photo3.json`. Constantes (couleurs sombre / claire / vive, aspect du limbe) comparées au JSON par `tests/eye-pass49.test.ts`. Centre et rayon d'iris : annotation humaine relue sur `artefacts/eyes-pass49/00-iris-photo3-superposition.png`.
- **Interprété** : nombre de rayons / d'étoiles, pas de la trame, tailles. Aucun reflet spéculaire mesuré (les croquis de la réf. 45 n'en ont pas).
- **Variation dans la famille** : rayons, ondulation, étoiles, direction et taille du croissant, teinte, pas / angle / forme de la trame, pointes de l'accent, taille des étoiles-reflets.
- **Pose** : `irisFamilySwap` (`eye-iris-swap49.ts`, mode `rich`, ≈ 16 % des yeux, flux `seed ^ IRIS49_SALT`) remplace l'iris en bloc via `applyIrisPreset`. Les iris à constellation / braises (réf. 10) sont gardés. Jamais en fini `flat` / `cel`.
- La trame (réf. 44) n'est plus greffée (`IRIS48_SHARES.halftone` retiré) ; la fleur (réfs 30 / 33 / 34) l'est encore (⬜ voir restes).

## 2. Atome `iris.detail.emblem` (`render/eye/iris-emblem.ts`)
Rayons alternés, disque solaire, croissant (`crescentRaw`, partagé avec la pupille), petites étoiles ; tout naît au bord de la pupille. Utilisé **uniquement** par `sun-gold` et `moon-night`. 15 paramètres, tous prouvés consommés (audit des orphelins).

## 3. Variation interne de l'iris de la réf. 10 (mode `rich`)
`constellation.{count,ringRho,size,radial,spokes,petals,specks,jitter}`, `embers.{count,size,spread,streak}`, `arcs.count`, bornés par le schéma. Rien n'est greffé.

## 4. Pupilles multiples organiques (`pupil.multiple`)
`taper` (maîtresse + satellites plus petits), `aim` (orientation selon la place), `scatter` (dispersion à graine), `satellite` (silhouette des satellites), disposition `orbit` (maîtresse au centre). Valeurs neutres = rendu historique octet pour octet. Le tirage `rich` donne à chaque groupe un cœur teinté et un liseré fin.

## 5. Vérification (géométrie / anatomie / style)
- `src/verify/eye-iris49.ts` : emblème fini et dans l'iris, rayons et croissant hors de la pupille, secteur des rayons, contenu non vide, contraste, largeur des rayons et épaisseur du croissant en pixels.
- `src/verify/eye-pupil49.ts` : nombre de contours, dans l'iris, pupilles séparées, pas de clones, `taper` / `aim` visibles, profondeur.
- Élagage (`eye-lid-prune.ts`) : une trame ou un emblème invisible à cette taille est retiré, l'iris de la famille reste (corrige l'avertissement `halftone-dot-px`, non mesuré sur les 80 yeux).

## 6. Défauts trouvés et corrigés
- resvg panique si une étoile de reflet de taille ≥ 0,84 (`confine: iris`, halo) croise un reflet graphique : étoiles plafonnées à 0,72.
- Pupilles de famille trop petites (0,10) : `pupil-effective-in-iris` en échec → 0,15–0,16.

## 7. Tests et artefacts
`tests/eye-pass49.test.ts` (20), `tests/eye-pass48.test.ts` mis à jour (fleur ≈ 12 %). 123 fichiers eye / pupil / iris / random / face / regression / engine / head rejoués verts. `artefacts/eyes-pass49/` : pupilles, familles × 3 variantes, superposition des mesures, têtes entières et gros plans (graines 3, 42, 8, 35, 68, 81, 12, 41 ; `graines-trouvees.json`). Aucun iris à trame dans les têtes tirées sur 160 graines.
