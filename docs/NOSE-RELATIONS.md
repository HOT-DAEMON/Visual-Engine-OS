# Nez volumétrique — relations, transitions et preuves

Périmètre : tête 3D avec `nose.volume`. `veil`, `sculpted` et la 3D par régions sont inchangés (empreintes identiques à la base `90efbf4`, six familles).
Code : `src/head-turntable/nose-volume/relations.ts`. Restes détaillés : section « Restes » ci-dessous.

## 1. Principe

- Aucun générateur parallèle : les réglages du schéma agissent sur le champ de distance existant.
- Chaque amplitude est un **écart à la valeur neutre** du schéma.
- Un sillon est un **déplacement borné** de l'isosurface (profil en cloche, effilé aux bouts) : il ne perce pas et n'a pas d'extrémité franche.
- Constantes = choix de canon artistique, **non mesurés** sur sujets réels.

## 2. Réglages câblés et verdict visuel (graine 102, famille `droit`)

| Réglage | Effet | Planche | Verdict |
|---|---|---|---|
| `tip.highlight` | force du reflet de pointe (0 = éteint) | `dos.png` | net |
| `bridge` | arête fondue ↔ arête vive, effacé à la racine | `dos.png` | net en argile, discret éclairé |
| `tip.alarBlend` | pli lobule-aile sous 0,5 ; fusion au-dessus | `aile.png` | lisible mais discret |
| `junction.nasolabial` | sillon au pied réel de l'aile au-dessus de 0,4 | `aile.png` | visible, se lit plutôt comme une tache d'ombre |
| `base.width` | écarte ou rentre le pied d'aile | `base.png` | discret |

Planches dans `artefacts/nez-relations/` : trois colonnes argile (bas, neutre, haut) puis trois colonnes éclairées. `tetes.png` : quatre familles, tête entière.

## 3. Retirés faute de preuve visuelle

- `junction.glabella`, `junction.orbital` : à la racine et à l'orbite, la surface visible est celle du **maillage de tête**. Le volume du nez ne peut pas les porter.
- `base.depth` : bas, neutre et haut indiscernables.

Ces trois réglages restent **sans effet sur le volume 3D**, comme `philtrum.*` (hors du domaine du volume).

## 4. Vérification

- Géométrie : nouvelle règle `vol.nose.box-clip` (aucun sommet visible sur une paroi latérale du champ), avec défaut injecté.
- Tests : `tests/nose-relations.test.ts`. Suites du volume : 109 sur 109, exécutées par groupes (limite de 300 s par commande). Suite complète du dépôt **non lancée**.
- Marges faibles : `vol.nose.profile` (≈ 8,8 mU pour 9) et lisibilité du rebord alaire sur `tombant` (≈ 1,04 % pour 1 %). Tout ajout de fusion ou de sillon doit les rejouer.

## 5. Outils (`scripts/nose-audit/`)

| Fichier | Rôle |
|---|---|
| `registry.ts` | registre des paramètres extrait du schéma |
| `consumption.ts`, `probe.ts` | effet bas contre haut sur quatre chemins de rendu |
| `relief-delta.ts` | déplacement de la peau entre deux valeurs |
| `fingerprint.ts` | empreintes exactes (`check` / `update`) |
| `proofs.ts` | planches `aile`, `base`, `dos`, `tetes` |

`artefacts/nez-couverture/consommation-102.jsonl` décrit l'état **avant** câblage : à régénérer.

## 6. Restes

**Défauts observés**
- Vue plongeante : ailes en bourrelets irréguliers. Présent à l'identique sur la base, non corrigé.
- Vue de face : les familles se distinguent très peu (elles se distinguent de profil).

**P5 — génération et validation**
- Audit après câblage, sur plusieurs graines.
- Traçage des lecteurs de champs (fait avec un script hors dépôt, à intégrer).
- Graphe des relations entre paramètres ; matrice de couverture ligne par ligne de `NOSE-UNIVERSAL-COVERAGE-SPEC.md`.
- Campagnes de diversité et d'extrêmes ; rotation et perspective combinées.

**P4 — lumière et matière**
- Rugosité régionale, reflets liés à la courbure, transitions peau/cartilage, microreliefs.
- Carnations foncées, styles `soft` et `cel3`, conflit `shards` / `infratip` / `sill`.

**P3 — richesse morphologique**
- Courbures dorsales, asymétrie par région, dômes et attaches, narines indépendantes, tailles de pointe, différenciation frontale.

**P2 — relations et transitions**
- Columelle-septum, pointe-columelle, coutures et recouvrements, contacts et occultations.
- Glabelle et orbites dans le maillage de tête.

**Coût** : le maillage volumétrique a ralenti (environ 21 % mesurés avant les retraits, non remesuré depuis).
