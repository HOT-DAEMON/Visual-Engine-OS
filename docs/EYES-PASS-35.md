# Yeux — passe 35 : variation angulaire des fibres d'iris (EYE-04O), audit de l'iris 04, dette de vérification

Base : `1ad82f0` (passe 34). **Aucun fichier de `src/` n'est modifié** : le rendu du moteur est identique octet pour octet (`git diff -- src` vide, `npm run regress` inchangé). Cette passe MESURE, AUDITE et REJOUE ; elle ne corrige pas un défaut qu'elle n'a pas isolé.
Tests : `tests/eye-pass35.test.ts` (4 + 1 `todo`). Artefacts : `artefacts/eyes-pass35/` (`rapport.json`, planches 01 à 04, `raw/`). Outils : `scripts/artefacts-eyes-pass35.ts`, `scripts/py/compose_pass35.py`.

## 1. EYE-04O — la densité des fibres varie-t-elle assez avec l'angle ?
Hypothèse de départ (lecture de `stromaFibers`, pas angulaire `(i + jitter) / n`) : le moteur répartit ses fibres uniformément. À vérifier par la mesure, pas à corriger d'office.

**Détecteur** (un seul, deux sources — références et rendu du moteur — comme les autres atomes) : `fibre_sectors` dans `scripts/eye-refs/extract_iris_atoms.py`. Énergie passe-haut de la luminance (flou de 6° en angle × 3 lignes en rayon retiré) dans l'anneau ρ 0,30–0,92, moyennée sur 10 secteurs de 15° de la moitié BASSE (15–165°, jamais sous la paupière haute) ; reflets ET pupille exclus. `cv` = écart-type / moyenne des secteurs. Sortie ajoutée à `measures-iris-atoms.json` (170 lignes ajoutées, 0 supprimée) et à `AtomMetrics.sectors`.
Contrôles du détecteur (test) : traits uniformes tous les 3° → cv < 0,1 ; traits dans un secteur sur deux → cv > 0,4 (et > 4 × l'uniforme).

**Une première version était fausse** (corrigée dans cette passe) : sans masque de pupille, le bord de la pupille (rayon jusqu'à 0,46 ; fente verticale sur plusieurs recettes) dominait l'énergie vers 90°, et donnait au moteur un « pic » à 75–105° que les références n'ont pas. Le déroulé polaire (recettes 31 et 5) l'a montré : le V noir à 90° et 270° est la fente. D'où le masque (composante sombre contenant le centre, dilatée de 5 % du rayon).

**Mesure** (10 références, 12 yeux standards du moteur sans famille photo) :
| | cv min | médiane | max | profil moyen (secteurs 15°) | part de variance commune | plus riche à 60–105° qu'à 120–165° |
|---|---|---|---|---|---|---|
| références | 0,138 | ≈ 0,21 | 0,597 | plat (0,89 – 1,14) | 0,10 | 3 / 10 |
| moteur | 0,111 | 0,393 | 0,675 | 0,77 – 1,30 | 0,19 | 9 / 12 |

**Conclusions.**
- ✅ L'hypothèse « pas angulaire uniforme » est **réfutée** : le cv du moteur est dans la plage des références (il est même plus élevé). Aucun paramètre n'est ajouté (il serait sans écart à combler : exactement l'orphelin à éviter).
- 🟡 Un **biais angulaire commun** subsiste : les yeux du moteur sont plus riches vers 45–105° (9 / 12 contre 3 / 10). Échantillon petit, mais net. **Cause non isolée** : ablations sur les 12 yeux (variance commune 0,19 en base) : sans `iris.layers` 0,37 ; sans `iris.detail` 0,23 ; sans `glow` 0,27 ; sans `fibers` 0,33 ; sans `limbalRing` 0,19 ; reflets primaire/secondaire retirés sur 5 yeux : pic inchangé (mesuré avec la première version du détecteur, avant le masque de pupille). Aucune ne l'élimine ; les pistes restantes (convention de lumière du globe, cornée / `appearance.refraction`, ombre de paupière portée) n'ont pas été testées. **Rien n'a été corrigé.** `it.todo` dans le test.

## 2. Dette de vérification : tests hors yeux rejoués (1 CPU, par lots)
Résultat : **tout vert sauf un échec, expliqué et recalé**.
| lot | fichiers | tests |
|---|---|---|
| `face-*`, `random-*` (dont `face-engine-verify`, 120 visages, jamais rejoué depuis la passe 28) | 26 | 1368 |
| `head-*`, `neck-*`, `skull-*` | 31 | 449 |
| `hair-*` qui composent des têtes (features-3d, pose-*, render-verify, skin-shadow, v2, skull, system, boundary, coherence, dome, edge, form, regions, refs-*…) | 25 | 853 |
| `nose-*`, `ear-*`, `pipeline`, `regression` | 35 | 272 (1 échec) |
| iris (`eye-iris-*`, `iris-*`), `eye-params-consumed` (94), `eye-pass20-audit`, `eye-pass35` | 13 | 211 + 4 |

**Échec : `nose-visibility` (« garde-fou du pivot »)** — empreinte SHA-256 du SVG de la tête de graine 11. Cause établie par diff structurel entre `2456d6a` (dernier commit où l'empreinte passait ; hash retrouvé exactement : `995eb7f4…`) et `1ad82f0` : le SVG a 5 enfants de premier niveau ; seuls changent les **groupes `earL` / `earR`** (ids `earX-e*`, `earX-cg*`, `earX-lob*` : passes oreille) et les **deux groupes d'yeux** (cils, trait). Les 109 enfants du groupe de visage hors oreilles, nez compris, sont identiques ; aucune balise modifiée ne mentionne le nez. Empreinte recalée (`174917ad…`) avec cette preuve dans le test, comme à la passe 10. Ce n'est PAS un défaut du nez.
**Non rejoué : 141 fichiers hors yeux** (`hair-*` 54, `body-*` 30, `figure-*` 5, `helpers-*` 5, divers).

## 3. Audit de l'iris 04 contre la spec (`TODO-EYES-SYSTEMS.md` § 2.4) — remplace le « ❔ non audité »
Méthode de la passe 25 : feuille du schéma (`eye-iris-pupil.ts`, `eye-iris-layers.ts`) lue, consommation vérifiée par `eye-params-consumed` (94 / 94, 0 orphelin). ✅ feuille dédiée consommée · 🟡 approximé · ⬜ absent. Jugement par lecture, pas mesure.
| Contrôle | État | Feuille(s) / remarque |
|---|---|---|
| 04A Région pupillaire | ✅ | `detail.innerZone {color, strength}`, `pupilHalo` |
| 04B Collarette | ✅ | `detail.collarette {radius, irregularity, opacity}` |
| 04C Fibres radiales | ✅ | `iris.fibers` (historique), `detail.density`, `contrast` ; deux échelles (`iris-detail.ts` l. 57–58) |
| 04D Cryptes et lacunes | 🟡 | `detail.crypts` (nombre seul : taille et position fixes, juste après la collerette) |
| 04E Anneaux concentriques | ✅ | `layers[mask:'ring']`, `arcs {ringRho, width, count, duty}`, `voids` |
| 04F Région périphérique | ✅ | `limbal {width, strength}`, `iris.limbalRing` |
| 04G Anneau limbique | ✅ | `limbal.sharpness` (passe 28) |
| 04H / 04I Pigmentation primaire / secondaire | ✅ | `iris.material`, `layers` (≤ 8, 5 masques, `blend` émulé) |
| 04J Stries et taches | 🟡 | `sparkles`, `accent`, `layers[mask:'spot']`, `embers` ; pas de taches de pigment indépendantes des couches |
| 04K Relief stromal | ⬜ | aucune normale d'iris ; seuls les facettes (biseau) et `bubbles` simulent un relief |
| 04L Asymétrie du motif | 🟡 | `layers[].irregularity` + graine de l'œil ; pas de réglage direct d'asymétrie G/D |
| 04M Masques de couleur | ✅ | `full`, `ring`, `sector`, `half`, `spot` |
| 04N Fibres secondaires | 🟡 | deux échelles de fuseaux ; **pas de ramifications** (fibres filles) |
| 04O Variations de densité | ✅ (mesuré) | densité globale `detail.density` ; variation angulaire dans la plage des références (§ 1) ; biais commun 🟡 |

## 4. Constats de documentation corrigés
- `EYES-REMAINING.md` (passes 32 / 33) disait « orbite (`tone`, `glow` de `periocular-render.ts`) encore éclaircie par `lighten` » : **périmé**. `periocular-render.ts` ET `orbit-render.ts` utilisent `lightenKeepHue` avec `SKIN_LIGHT_CHROMA_CAP` depuis la passe 33. Ligne corrigée.
- « tests `hair-*` (~15) non rejoués » : rejoués (§ 2), 25 fichiers.

## 5. Vérification géométrique / anatomique / style (têtes entières, `eyeLidDetail: 'auto'`)
`checkFaceEngine` sur 4 têtes (graines 7, 12, 23, 41) : géométrie 65 / 65 (60 / 60 pour 41), anatomie 22 / 22, style 10 / 10, **0 échec d'erreur**. Les yeux ont été regardés à ×3 (`04-yeux-des-tetes-x3.png`) : paupière, caroncule, fibres d'iris, orbite, pupilles ronde / ardoise / fente cohérents sur les 4.
**Ce que les contrôles ne voient pas** : sur la tête de graine 7 (`03-tetes-entieres.png`), la frange de cheveux montre des fragments blancs désordonnés. Les trois couches passent malgré cela : c'est une lacune de la vérification des **cheveux** (hors périmètre yeux ; à confier à l'auteur de `hair-grammar`), pas un résultat sur les yeux. Peau très pâle sur cette graine (non investiguée).

## 6. Non fait (documenté)
- Cause du biais angulaire commun (§ 1) ; 04K relief stromal ; 04N ramifications ; 04D taille / position des cryptes.
- Silhouettes `round` / `chibi` / `angular`, canthus externe de 07 et 10b, caroncule triangulaire de 10b, éclat sur peau foncée : inchangés (aucune référence, voir passe 34).
- 141 fichiers de test hors yeux non rejoués ; la lacune « fragments de frange » de la vérification des cheveux.
- Fichiers `artefacts/eyes-pass12/refs` régénérés par `extract_iris_atoms.py` : supprimés avant poussée (non suivis par git).
