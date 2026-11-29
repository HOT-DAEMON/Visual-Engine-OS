# Passe 22 — `follow` dans les têtes en rotation, repli du reflet sur les grandes pupilles

Principe appliqué : aucune géométrie nouvelle, aucun moteur à côté ; on branche des règles existantes (`pupil.response.follow`, `clearHighlightOfPupil`) là où elles manquaient.
Preuves : `artefacts/eyes-pass22/` (script `scripts/artefacts-eyes-pass22.ts`), tests : `tests/eye-pass22.test.ts`.

## 1. `pupil.response.follow` dans les têtes en rotation et dans `checkEyeAppearance`
- **Constat** (passe 21) : `follow` (lumière de scène → pupille) n'agissait que dans le rendu de face (`compileEye`) et `verifyEye`.
- **Câblage** : `compileHead3d(…, scene)` → `hostEyesOf(host, eyes, scene?.intensity)` → `hostEyesU(eyes, faceH, sceneIntensity)` → `resolveEye(eye, sceneIntensity)`.
  `checkHead3d` reçoit aussi `scene.light` (`verify/pipeline.ts`), `checkEyeAppearance(…, sceneIntensity)` reçoit `light.intensity` (`verify/eye.ts`).
  Sans intensité ou avec `follow` = 0 : rendu historique inchangé.
- **Défaut trouvé et corrigé au passage** : `hostEyesU` appliquait la réponse lumineuse DEUX fois (une dans `resolveEye`, une dans `effectivePupilSize`). Mesuré : taille 0,3 → 0,381 (une fois) → 0,484 (deux fois).
  Invisible à `light` = 0,5 (facteur 1) et pour les pupilles rondes ou fentes « legacy » (elles lisent `pupil.size` déjà résolu) ; visible pour les pupilles non rondes (étoile, losange…).
- **Preuve** : `02-tete-3d-follow.png` (tête 3D seule, lacet 25° : follow 0 → pupille identique en scène 0,15 et 1 ; follow 1 → dilatée / contractée) ; `rapport.json` (`pupille_tete_3d_u` : 0,01696 / 0,01696 à follow 0 ; 0,0223 / 0,00933 à follow 1).
- **Tests** (`eye-pass22.test.ts`) : indépendance à follow 0, monotonie à follow 1 (rapport = rapport des facteurs), `fixed` inerte, réponse appliquée une seule fois (étoile, losange, fente), marge de bande de `checkEyeAppearance`.
  Contrôle négatif : avec l'ancien code, 2 de ces tests échouent (étoile, losange).

## 2. Reflet primaire quand la pupille ne laisse aucune place
- **Constat** : `clearHighlightOfPupil` laissait le reflet à la position demandée quand aucune direction ne convenait (étoile 0,7, croix 0,6 et 0,7), enfoncé de 39 à 45 unités dans la pupille.
- **Règle** (`geometry/eye/highlight-clearance.ts`) : repli au limbe (disque tangent à l'iris), dans la direction (≤ 70° de la lumière) qui le recouvre le moins ; jamais plus près du centre, jamais plus de recouvrement que la position demandée.
  Recouvrement mesuré : 39,3 → 1,8 (étoile 0,7) ; 38,6 → 1,5 (croix 0,6) ; 45,4 → 7,4 (croix 0,7).
- **Preuve** : `00-grandes-pupilles-avant.png` (rendu du commit `fe2548f`) / `01-grandes-pupilles-apres.png` (même scène, œil simple à reflet primaire par défaut).
  Une famille d'iris à reflets `anchor: 'iris'` (ex. `emerald-facets`) ne passe pas par cette règle : sa planche est identique avant / après (essayée, écartée comme preuve).
- **Tests** : balayage 6 formes × 8 tailles × 12 directions (jamais pire, jamais plus près du centre) ; les trois cas ci-dessus à moins de 20 % du recouvrement d'origine.
- **Régression visuelle** : `npm run regress` EXIT 0 (26 exacts, 8 « close », 0 changé) : aucune référence existante n'est touchée.

## 3. Ce que la mesure a montré sur « le reflet au contact de la pupille » (graine 12)
- Sur 60 visages générés, **74 des 76 pupilles rondes** ont leur reflet primaire à cheval sur le bord de la pupille (2 entièrement dedans, 0 dégagé). C'est la convention du moteur (reflet posé sur la limite pupille / iris, pupille ronde = position historique à l'octet) et non un défaut propre à la graine 12.
- Décision : **non modifié**. Dégager les pupilles rondes changerait la totalité des têtes et des références de régression ; ce serait un choix de style à trancher (voir « reste à faire »).

## Limites
- Le reflet secondaire (petit disque opposé) n'est pas dégagé : il chevauche la pupille (voir les planches 00 / 01, disque gris).
- La règle `highlight-clear-of-pupil` (`verifyEye`) continue d'avertir pour ces cas : le recouvrement est devenu une tangence partielle, pas une absence de contact.
- Pas de contrôle `verifyHead3d` dédié à `follow` : il est couvert par les tests et la planche 02, pas par une règle G/A/S de la tête.
