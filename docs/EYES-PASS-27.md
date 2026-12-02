# Passe 27 — ice : diagnostic de l'écart radial (aucune recette modifiée)

Preuve visuelle : `artefacts/eyes-pass27/01-ice-reference-actuel-essai.png` (réf. 10b · recette actuelle · essai non retenu).
Aucun fichier de `src/` n'est modifié : les essais ci-dessous dégradaient des propriétés mesurées par des tests d'anciennes passes (§ 3).

## 1. La piste de la passe 26 était mal posée
La passe 26 voulait « séparer la taille de l'étoile de l'étendue de son halo ». Mesuré, ce n'est pas le halo (`intensity`, 0 sur les six étoiles) :
- Le détecteur (`extract_iris_atoms.py`, `stars`) ne compte que les pixels V > 0,93 et S < 0,35, puis fait une ouverture de 5 % du rayon : la « taille » est celle du **corps blanc** ; les lames (`rays`) disparaissent à l'ouverture (rays 1,2 et 1,8 : Feret identique).
- Le flou `softness: 0,2` imposé par le helper `flare()` rogne ce corps (Feret top 6 : 0,38 → 0,34 pour un corps de 0,2) **et** étale un voile blanc. Les deux effets sont indépendants du halo.

## 2. Ablation du profil radial (écart quadratique à 10b, bandes ≥ 0,2 R ; actuel 69,0)
| variante | écart |
|---|---|
| sans aucun reflet | 55,2 |
| six étoiles seules | 62,6 |
| sans les six étoiles | 52,7 |
| sans `rays` / sans `tint` | 61,3 / 72,2 |

L'iris de base seul est déjà à 55 : bandes 0,2–0,3 R à 156–169 (réf. 101–102), bandes 0,5–0,6 R à 33–43 (réf. 78–111), rebord à 30–49 (réf. 101–117). Les étoiles ajoutent le reste : couronne 0,5–0,8 R à 169–194 pour 73–112.
Lecture de la réf. (zoom, planche) : fond marine, **six pétales quasi noirs**, anneau cyan, étoiles blanc crème sur l'anneau, rebord bleu pâle lumineux, petites étincelles de couleur.

## 3. Essais, et pourquoi aucun n'est poussé
- Étoiles à corps net (`softness: 0`, `intensity: 0,2`, `rays: 1,6`, corps 0,30) : écart 69 → 51,8, Feret des étoiles 2 à 6 ≥ 0,41 ✓ — mais luminance moyenne 104,7 → 83,9 (`eye-iris-pass13`, ± 10 de 103,3), cellules 65 → 79 (≤ 62, même fichier). Balayage `lift` × aura × corps (12 combinaisons) : meilleur 54,7, jamais luminance ≥ 93 avec cellules ≤ 62.
- Recherche encadrée par les contraintes (reflet central ≥ pupille, vibrance utile, luminance ± 9) : le plancher est ≈ 56 et la part sombre s'effondre à 0,02 (réf. 0,297, tolérance 0,07). Sans contrainte : 22, mais part sombre 0,43 et rebord lavande plat (refusé à l'œil).
- Cause de fond : les anciens tests calibrent la luminance moyenne, la part sombre et le nombre de cellules **ensemble** ; le profil radial les contredit tant que l'iris n'a pas ses pétales sombres.

## 4. Suite recommandée (non faite)
1. Atome angulaire de vides (« pétales ») : `iris.detail.voids` ne sait faire que des anneaux ; la réf. 10b a six secteurs noirs entre les étoiles, répétés à 60°. Un champ `sectors` / `count` sur les vides, lu par ice, couvrirait part sombre et profil sans toucher aux étoiles.
2. Puis recaler jointement luminance, cellules et profil radial (3 tests de `eye-iris-pass13`) et porter `softness: 0` + `intensity` dans `hexStars`.
3. Étincelles colorées de 10b (jaune / orange / blanc) : `sparkles: 4` aujourd'hui, monochrome.

## 5. Note d'outillage
Un premier optimiseur évaluait une copie de la recette qui ignorait `intensity` et `vibrance` : ses « 0,297 de part sombre » étaient faux (0,07 réel). Corrigé avant toute conclusion ; les chiffres ci-dessus viennent de la recette réelle (`famEye`).
