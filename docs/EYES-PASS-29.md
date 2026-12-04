# Passe 29 — contrôles 01 / 02 sans feuille

Tâche : les ~17 contrôles de l'enveloppe palpébrale et des canthi qui n'avaient aucune feuille (liste : `EYES-PASS-25-AUDIT.md`). Règles tenues : opt-in (éteint = SVG **identique octet pour octet**), un seul endroit de calcul par grandeur (rendu et vérification lisent les mêmes fonctions), aucun nouveau moteur, chaque paramètre prouvé sur les pixels.

## 1. Ce qui est créé

| Contrôle | Paramètre(s) | Effet | Fichiers |
|---|---|---|---|
| Tension des paupières (contraction / relâchement) | `lids.tension.{upper, lower}` ∈ [−1, 1] | + : peau tendue (bombement jusqu'à 35 %, bande de peau 65 %, pli net, pli inférieur moins creusé) ; − : peau molle (bombement 1,6 ×, bande 1,4 ×, pli estompé) | `geometry/eye/lid-tension.ts`, `lid-surface.ts`, `lower-lid.ts` |
| 01D bord supérieur : netteté | `lids.edge.upperSharpness` (1 = historique) | 3 traits translucides plus larges sous le trait net, trait net jusqu'à −35 % d'opacité, jamais de filtre | `render/eye/lid-edge-render.ts` |
| 01E bord inférieur : profil, contraste | `lids.edge.lowerProfile`, `lowerContrast` (0,55 = historique) | ruban plus épais vers le tiers externe ; opacité de l'encre | idem |
| 01F pli : longueur, continuité | `lids.crease.span`, `continuity` (1, 1 = historique) | part EXTERNE du pli (ancrée au canthus externe) ; jusqu'à 4 tronçons. L'ombre d'insertion s'amincit jusqu'à zéro au début du pli | `geometry/eye/crease-span.ts`, `render/eye/crease-span-render.ts` |
| Pli et épicanthus (couplage) | — | le pli partiel ne démarre jamais sous le recouvrement du pli épicanthique (`creaseClearOfFold`) | idem |
| Enveloppe périoculaire | `periocular.{visibility, volume, transition}` | creux orbitaire sombre au ras des paupières + rebord clair décalé vers la lumière, dessinés SOUS l'œil | `geometry/eye/periocular.ts`, `render/eye/periocular-render.ts` |
| 02E raccord paupière-joue | `periocular.cheekJoin.{shadow, lift}` | sillon sous-orbitaire en 10 couches translucides sous le bord libre (suit le bord réellement dessiné, commence sous le bourrelet) + bombement clair côté externe | idem |
| 02A canthus interne | `canthi.inner.position` ∈ [−1, 1], `depth` | ancrage commun de la caroncule et de la plica (t = 0,07 + 0,04 × position) ; ombre du lac lacrymal dans l'ouverture | `geometry/eye/canthi-fold.ts`, `render/eye/globe-inner.ts` |
| 02B canthus externe | `canthi.outer.visibility`, `tension` | ombre de la commissure latérale ; arrondi effectif `roundness × (1 − 0,6 × tension)` (coin plus aigu) | idem, `geometry/eye/opening.ts` |
| Épicanthus : courbure | `epicanthicFold.curvature` (0,5 = historique) | facteur de déport de l'arc : 0 → ×0, 0,5 → ×1 exact, 1 → ×1,5 (`epicanthusBow`) | `geometry/eye/canthi-fold.ts` |

Schéma : `schema/eye-lids.ts` (tension, edge, crease), `schema/eye-canthi-fold.ts`, `schema/eye-periocular.ts` (nouveau), `schema/eye.ts` (`periocular`).

## 2. Preuves

- **Éteint = identique** : 24 yeux de galerie + 3 visages entiers hachés avant / après : identiques ; `npm run regress` : 26 exacts + 8 « close » (profil de la passe 28 inchangé). Test dédié : `tests/eye-pass29.test.ts` (« feuilles éteintes »).
- **Pixels** (`tests/eye-pass29.test.ts`, 21 tests) : chaque paramètre change des pixels au bon endroit et seulement là. Exemples : tension basse → ≥ 90 % des pixels changés sous la ligne médiane et < 6 % dans l'ouverture ; `span` 0,5 → changements en deçà de t = 0,7 côté interne ; `continuity` 0 → ≥ 90 % des changements à ≤ 3 px de la courbe du pli (seul le trait change) ; `lowerProfile` → bord inférieur, côté externe ; anneau → < 1 % dans l'ouverture, creux plus sombre que la peau, rebord clair qui change de côté quand la source passe de 300° à 60° ; raccord → sous le bord inférieur ; lac et commissure → > 97 % dans l'ouverture, côté interne / externe ; tension du coin → angle plus aigu, changement le plus fort au tiers externe ; courbure → flèche de l'arc croissante.
- **Consommation** : `eye-params-consumed` 86/86 (68 + 18 balayages, tableau dans `artefacts/eyes-pass29/mesures.md`) ; audit des orphelins : 0 (contextes de corpus étendus, `scripts/lib/eye-param-audit.ts`) ; `Sweep.needs` ajouté pour les paramètres qui n'agissent que sur une brique allumée.
- **Vérification** (`src/verify/eye-lids-canthi.ts`, 34 contrôles dans `verifyEye`, `tests/eye-pass29-verify.test.ts`, 13 tests, chaque règle a un cas qui la tient ET un qui l'échoue) :
  - géométrie : coordonnées finies ; peau (bande, bourrelet, raccord) HORS de l'ouverture ; lac et commissure DANS l'ouverture ; anneau qui enveloppe l'ouverture ; tronçons de pli dans [t0, 1] ;
  - anatomie : tension ≤ 0,85 (au-delà : caricature) ; pli ancré au canthus externe et jamais sous le pli épicanthique ; bord inférieur pas plus épais que le supérieur ; ancrage à ≤ 0,2 w du canthus ; raccord entre les canthi ; bombement de joue côté externe ;
  - style : tout paramètre invisible à la taille de rendu, ou inerte dans le fini `flat` (dégradés), ou sans cible (tension inférieure sans `lids.lower`, courbure sans pli, transition sans volume ni raccord) est signalé orphelin (avertissement).
- **Artefacts** (`artefacts/eyes-pass29/`, script `scripts/artefacts-eyes-pass29.ts`) : 01 tension / bords / pli ; 02 périoculaire et joue ; 03 canthi et épicanthus (gros plans) ; 04 têtes entières (graines 23 et 7, face et lacet 35°) éteintes / allumées ; 05 tête complète ; `mesures.md`, `rapport.json`.
- **Non-régression rejouée** : ~63 fichiers de tests yeux, 41 fichiers face / vérification / pose / scène : 0 échec.

## 3. Défauts trouvés à l'examen visuel et corrigés

Bandes visibles dans l'ombre de joue (5 → 10 couches, 0,045 chacune) ; halo du bord en bandes (2 → 3 couches) ; coupure dure de l'ombre du pli partiel (amincissement lissé sur 40 % de la part gardée) ; bombement de joue invisible (teinte plus claire, opacité 0,75) ; arc d'épicanthus démesuré à courbure 1 (×2 → ×1,5) ; bande de joue aussi haute que l'œil (0,55–1,45 h → 0,22–0,72 h) ; rebord orbitaire trop net sur la tête (0,22 → 0,14).

## 4. Limites (honnêtes)

- Valeurs réglées **à l'œil sur planche**, pas mesurées sur `references/eyes` : aucune référence ne montre ces détails.
- Tête entière : seuls le volume périoculaire et le raccord à la joue y sont lisibles (œil < 70 px, la règle de LOD retire le reste). L'anneau orbitaire est une ellipse douce, pas un modelé anatomique (arcade, pommette) : il suggère le volume, il ne le dessine pas.
- Fini `flat` : anneau, bombement, lac et commissure sont des dégradés, donc inertes (signalés par la vérification) ; seul le raccord devient un aplat dur, si l'ombre portée est active.
- Emerald : `outer.tension` (coin déjà net) et `epicanthus.curvature` (aucun pli) n'y changent rien : 2 avertissements d'orphelins légitimes dans `rapport.json`.
- `lids.tension` + `lids.upper` : une peau relâchée recouvre le pli (la bande monte jusqu'à lui) ; la netteté du pli se lit donc sans `lids.upper`.
- Les têtes générées (`generateRandomFace`) n'allument pas ces feuilles : elles ne sont allumées que par spec explicite (et par l'artefact 04).

## 5. Reste à faire

Voir `EYES-REMAINING.md` § Passe 29. Rappel : compression des paupières (🟡 `shape.openness`), plis du raccord paupière-joue (🟡 `canthusLines.inner`), visibilité propre du canthus interne (🟡 caroncule), brancher les feuilles à la génération aléatoire, mesurer les valeurs sur références, emerald / ice, `engine.test.ts` (`first-eye`) déjà en échec sur la base.
