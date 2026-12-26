# Yeux — passe 52

Suites : restes dans `EYES-REMAINING.md` (§ passe 52). Preuves : `artefacts/eyes-pass52/`.

## 1. Audit de couverture confronté au code

Les « 57 sans effet » et « 76 sans pixel » de la passe 51 venaient de l'outil (détail : `EYES-COVERAGE-PIXELS.md`).
Relevé actuel : **411 feuilles sur 414 visibles**, 3 exemptées (`id`, `place.host`, `place.variation`).
Limite : les champs internes à `iris.detail.motifs[]` (tableau) ne sont pas énumérés par ce relevé.

## 2. Enveloppes tracées

- **Plis de la réf. 14** : coupés par les flèches rouges de la planche, reconstruits en un arc de Bézier (`arc_crease`, `extract_envelopes.py`).
- **Couleurs mesurées** (`TRACED_PAINT`) : ombre lavande `#9d9aca` environ (réf. 14), liner et fard (réfs 33, 34, 36a, 38). Schéma `lids.paint`, rendu `render/eye/lid-paint.ts`.
- **Blanc franc** sur les yeux encrés (plus d'ombrage de sphère ni de vignettage).
- **Cils et paupière pilotables** (`ink-deform.ts`) : `lashes.*.length / curl / sweep / angleDeg / count` et `lids.thickness` déforment l'encre ; valeurs par défaut = relevé intact.
- **Plis** : une paupière à pli soudé (planche 13) n'en emprunte jamais ; un pli emprunté qui longe la paupière est retiré.

## 3. Iris (13 familles de la passe 50)

Atomes étendus, sans moteur par référence : `beads.points` (scintillements), `beads.wave` (flammes), `taper` négatif (évidements de roue),
motif `crescent` (lumière réfléchie), `flower.gloss` (lustre), `iris.contour` (festons de la réf. 37). Aplats (densité et contraste nuls) sans fibres.

## 4. Pipeline de visage

- `eyeShapes` : `'auto'` par défaut ; `null` = rendu antérieur à l'octet près (empreintes de `face-variety` inchangées).
- Un `eyeSource`, `identity` ou `lashFamily` donné par l'appelant désactive la forme tracée (hors mode `rich`).
- La forme n'est gardée que si l'iris reste lisible (expression, et tête à 70°) ; sinon l'œil d'origine. Mesuré : 30 gardées sur 42 tirées (≈ 37 % des visages).
- Sur un visage, l'ombre teintée s'accorde à l'ombre de la tête (20 %) ; la paupière inférieure se dessine aussi sous un œil tracé.

## 5. Vérification

`verify/eye-pass52.ts` (géométrie, anatomie, style : ombre, liner, fard, festons), `eye-motifs50.ts` (croissant). Tests : `tests/eye-pass52.test.ts`.

## 6. Tests existants modifiés (et pourquoi)

| Test | Changement |
|---|---|
| `face-variety`, `eye-gallery-ext3` | isolent `eyeShapes: null` (empreintes inchangées) |
| `eye-pass24`, `eye-pass25-periocular` | effets procéduraux jugés sur yeux procéduraux ; la garde en rotation couvre les yeux tracés |
| `eye-pass51` | une famille illisible renonce (les deux yeux ensemble) |
| `anatomy-contract` | dette d'orbite a priori 17 → 15 |

## 7. Coût

Génération seule : 4–5 ms sans forme tracée, environ 84 ms de moyenne avec le défaut (60 graines). La recherche de lisibilité est mémorisée par paire d'yeux.
Mesuré avant la dernière règle `eyeSource`. Un échec préexistant : `eye-pass47` (« lens », délai de 30 s) échoue aussi sur la base.
