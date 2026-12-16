# Nez volumétrique : leviers d'anatomie (passe du 16 déc. 2026)

Source : `NOSE-VOLUME-REMAINING.md` (§2.1, §2.2, §2.4, Lot 3). Campagne et défauts de règles : `NOSE-VOLUME-CAMPAIGN.md`.
Preuves : `artefacts/nose-volume-anatomie/` (gros plans, têtes entières, mesures). Tout est opt-in (`nose.volume`).

## 1. Un paramètre orphelin trouvé et câblé
Mesure sur le champ de distance, réglage 0,1 contre 0,9, familles droit et charnu :

| Paramètre | Voxels de surface changés (avant) | Après câblage |
|---|---|---|
| `alae.thickness` | **0 %** (écart max 0) : orphelin dans le volume | lu : rebord narinaire, lobule alaire |
| `alae.attachment` | 0,3 % | lu : douceur du raccord aile-joue |
| `alae.flare` | 2,9 à 3,7 % (via la crête) | inchangé |
| `alae.volume` | 1,6 % | inchangé |

## 2. Ce qui est lu, et comment
| Levier | Lecture dans `sdf.ts` | Neutre |
|---|---|---|
| `alae.thickness` | rayon du rebord ×(0,45 + 1,1 t) ; demi-largeur du lobule ×(0,8 + 0,4 t) ; saillie du lobule ×(0,8 + 0,4 t) | 0,5 |
| `alae.attachment` | congé nez-joue ×(1 + (a − 0,5)·1,6) dans la zone alaire seulement (`junction.cheek` reste global) | 0,5 |
| `volume.columella.thickness` | section de la colonne étirée de ×(0,45 + 1,1 t) perpendiculairement à son axe (primitive `sdCapsuleAP`) | 0,5 |
| `volume.depthSkew` | profondeur de la narine choisie ×(1 + 0,6·\|skew\|), l'autre inchangée | 0 |
| asymétrie des ailes (`morph.alae.asymmetry`) | l'arc alaire est plus marqué du côté dominant (×(1 ± 0,45 a)) | 0 |

Valeurs neutres : la géométrie redonne celle d'avant. Une courbure de colonne réglable a été **essayée puis retirée** :
elle déplaçait le point médian comme `morph.columella.drop` (doublon). La courbure de profil reste `drop`.

## 3. Sémantique de `depthSkew` (corrigée en cours de passe)
Première version : une narine plus profonde, l'autre moins profonde. Elle a causé deux échecs mesurés
(`nostril-wall` et `under-right`) : une cavité peu profonde a sa paroi mince près de l'ouverture (la paroi
passe de 0,0002 à 0,0097 quand la profondeur passe de 0,0075 à 0,03) et se lit moins bien de dessous.
Version finale : le levier ne fait qu'approfondir. Conséquence : l'asymétrie visible est plus discrète (1,6 % au lieu de 3,4 % en gros plan).

## 4. Visibilité mesurée (part de pixels différents, bas contre haut)
| Levier | Famille | Vue A | Vue B | Tête entière (4 vues) |
|---|---|---|---|---|
| `alae.thickness` | charnu | 2,25 % (sans lumière, tangage 25°) | 3,06 % (lacet 30°) | 0,01 à 0,10 % |
| `alae.attachment` | charnu | 1,36 % (sans lumière, lacet 45°) | 2,91 % (lacet 45°) | 0,01 à 0,06 % |
| `columella.thickness` | droit | 5,41 % (profil 90°) | 4,42 % (lacet 60°) | 0,01 à 0,12 % |
| `depthSkew` | epate | 1,62 % (tangage 55°, sans lumière) | 1,65 % (éclairage par dessous) | 0,00 à 0,01 % |

**Ces leviers ne se lisent qu'en gros plan.** À l'échelle de la tête entière l'écart est imperceptible (< 0,15 %).
Avant d'élargir les plages, les mêmes leviers donnaient 0,18 à 1,06 % : indiscernables sur la planche, ce qui a motivé l'élargissement.
Les plages ont été choisies pour rester dans les règles (voir la campagne), pas pour un canon anatomique.

## 5. Constat d'éclairage (non corrigé)
Sous l'éclairage par défaut (`three-quarter-right`), la sous-face du nez est **une seule teinte d'ombre plate** : les différences
fines y disparaissent. Sans lumière ou avec un éclairage par dessous (`underlight`) les formes se lisent. C'est l'origine de la
« tache sombre » listée dans les limites. Le corriger touche le modèle de lumière partagé par tous les composants : non fait.
Les preuves sont donc mesurées sans lumière et sous deux éclairages, avec la vue précisée.

## 6. Défauts de règle et d'ajustement corrigés
- **`vol.nose.profile`** lisait l'écart en z à hauteur y fixée. Sur un ressaut de pente 7 (racine d'une ensellure), 0,0014 U en y
  (moins d'un voxel de 0,0019) devenait 0,0101 U. Elle lit maintenant la distance normale au profil (`distToProfile`), **borne inchangée (0,009)**.
  Test : `tests/nose-volume.test.ts`, « distToProfile lit la distance NORMALE ».
- **`fitNostrils`** (cavity.ts) ne savait que reculer, raccourcir puis rétrécir. Il sait maintenant explorer une grille
  (rapprochement de la colonne × reculs) avec trois stratégies de profondeur (raccourcir, rétrécir d'abord, approfondir),
  et descend à un plancher de rétrécissement de 50 % en dernier recours. Un nez sain, non rétréci, n'est jamais touché.
  Cas corrigés : wide/11 epate (paroi −0,0014 → conforme), extreme/15 epate (0,0002 → 0,0020), extreme/15 droit (cloison 0,0816 → 0,0729).

## 7. Tests ajoutés (`tests/nose-volume.test.ts`)
Défauts du schéma (+ bornes), distance normale au profil, `fitNostrils` (rapprochement sans rétrécir, nez sain intact),
deux cas de campagne (wide/12 ensellure, wide/11 epate), et la lecture en gros plan des 4 leviers (> 1 % des pixels). 27 tests.

## 8. Reste, par composant
| Composant | Reste |
|---|---|
| Cavités | cloison sans relief propre |
| Colonne | asymétrie propre hors `septum` ; courbure = `morph.columella.drop` |
| Contour alaire | forme du contour par côté (seul l'arc suit l'asymétrie) |
| Leviers | `depthSkew` discret ; tous invisibles à l'échelle de la tête entière |
| Éclairage | sous-face écrasée en une teinte d'ombre (modèle de lumière partagé) |
