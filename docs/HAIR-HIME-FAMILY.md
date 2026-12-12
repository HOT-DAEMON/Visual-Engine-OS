# Famille « frange en paquets + rideaux effilés » (`hime`) — passe 29

Code : `src/hair-grammar/hime/` (`refs`, `fringe-data` généré, `spec`, `clump`, `outline`, `look`, `profile`, `verify`). Données : `scripts/hair-grammar/measure-fringe.py` → `artefacts/hair-pass29/measure/fringe-{04,47}.json` → `gen-fringe-data.py` → `fringe-data.ts` (ne jamais éditer à la main ; un test compare aux JSON).
Génération : `ensureGenerated('hime', graine)` → id `gen:hime:<graine>`. Rendu : `npx tsx scripts/hair-grammar/render-seeds.ts <dossier> hime 1,2,3 321 1400`. Preuves : `artefacts/hair-pass29/` (01 : 8 graines, 02 : 3 visages, `details/`, `measure/` : grilles de lecture).

## Pourquoi cette famille (jugement critique de la tâche)
- Écartée : « bouclé long » (la passe 28 l'avait refusée : 03 est un crayon 2D, 07/10/11/19 sont des rendus 3D de structures différentes — les mélanger inventerait une famille).
- Retenue : la ligne « statistiques de mèches de la frange de 04 / 47 » de `HAIR-PASS28-REMAINING.md` était **jamais extraite**, et elle répond directement à la plainte (« que des lignes, pas de profondeur, pas d'effilage »).
- Verdict sur `TODO-HAIR-REFERENCE-EXTRACTION.md` : adopté comme méthode (observé / déduit / inconnu, descripteurs plutôt que couches, plages élargies par chaque référence, vérification en espace de descripteurs). **Une phrase n'est pas tenable telle quelle** : « extraire pixel par pixel » le contour bas de la frange — essayé, **échec** (le bas de la frange touche sourcils et cils ; 47 : 32 « pointes » de bruit). Remplacé par lecture à la main sur grille de 20 px (fentes) + mesures automatiques là où elles tiennent (reflets, tons, directions). L'échec est documenté dans le docstring du script ; ses chiffres ne servent à rien.

## Ce qui a été trouvé sur le moteur (cause du « que des lignes »)
Ordre de peinture : **tons (bandes plates) → masses pleines (encre) → rubans (lignes dégradées) → accessoires par-dessus**. Dans les familles générées les bandes de ton sont **entièrement cachées** sous la masse d'encre (vérifié : rendu avec `solids: []` → bandes bleu-gris plates). Les rubans, eux, sont sous les accessoires. **Seuls les accessoires peuvent donc porter la profondeur** : cette famille fait du cel-shading en accessoires (60 % des pixels de cheveux : `accShare` 0,56-0,66, d'où `maxAcc: 0.7` dans `lib-render-verify.ts`).

## Descripteurs : observé / déduit / inconnu
| Descripteur | Valeur | Statut |
|---|---|---|
| Fentes (coins de cheveux en V entre paquets) | une toutes les 0,051-0,12 H (0,074-0,173 W) ; apex à 0,73-0,80 (04) / 0,65-0,77 (47) de la hauteur de frange ; profondeur 0,107-0,269 ; largeur en bas 0,022-0,044 W | **manuel** (lecture grille 20 px) sur 04 et 47 |
| Fente manquante | 47 : écart 0,314 W | observé → 12 % de fentes sautées |
| Raie latérale (04) | fente à apex_t 0,237 | observé, **exclue** (filtre apex_t ≥ 0,5) |
| Reflets de frange | 5 plaques brunes (04) sur un **arc plus haut sur les côtés**, l 0,049-0,088 W, h 0,052-0,156 W | **observé** (règle de couleur HSV) |
| Ombre de pointe | −0,12 / −0,13 L sur le dernier tiers des paquets | **observé** (médiane Lab par tranche) |
| Directions des mèches | éventail 15-25° vers l'extérieur à t≈0,4, vertical au milieu, pointes qui convergent de 3-13° (47) ; 04 jusqu'à 50° au biseau | **observé** (tenseur de structure) ; `FAN_TOP = 18`, `FAN_TIP = 12` |
| Hauteur de frange | 0,926 W (04), 0,84 W (47) | observé ; **le générateur donne 0,56-0,69 W** (écart connu, voir REMAINING) |
| Largeur d'un paquet | ≤ 0,13 H (= écart entre fentes) | **déduit** |
| Rideaux : largeur, longueur, dérive | `curtainW` 0,14-0,2 H, effilage jusqu'à la pointe | **déduit** — jamais mesuré |
| Arrière de la tête, nuque | — | **inconnu** (aucune référence ne le montre) |
| Largeur de mèche le long de la mèche (tête / corps / queue) | rampe de racine → corps → effilage pointu | **déduit** |
| Lumière | haut-gauche | **déduit** (reflets 04 plus hauts à gauche) |
Deux références seulement → toutes les plages sont **provisoires** (`widenBounds` sans biais).

## Modèle (rien n'est une couche figée)
- `HimeSpec` : dôme (`domeTop`, `rD`, `tSide`, `jawT`, `fringeT`), `bangHalf`, `partOff`, `bevel`, liste de `slits {s, depth, w}`, `bodies` (paquets par groupe), `lead`, 2 rideaux `{n, len, w, drift, wave}`, `glossT`, `ringAmp`, `shade`. `sampleHime(graine)` tire dans `HIME_RANGES`.
- `Clump` (`clump.ts`) : centre = Bézier cubique ; largeur = rampe de racine (`rootK`) → corps → pointe effilée ; **toutes les couches dérivent de la même géométrie** (`slice(cl, u0, u1, kw, off, inset)`), donc contour, corps, rainures, lumière, ombre de pointe et reflets ne peuvent pas se désaccorder.
- Couches (gris palette, 30 ombre … 240 reflet doux) : contour d'encre → corps 74 → rainures 52 → lumière latérale 118 → lumières de mèche 98 → ombre de pointe → plaques de reflet 160 → cœur 172. Calotte : anneau de reflet qui **prolonge l'arc mesuré** de la frange sur les côtés, liseré de lumière haut-gauche, mèches folles courtes tangentes.
- Un paquet de frange est un objet : il naît près de la raie, s'évente, finit en pointe qui **ne tombe jamais dans une fente** (`clearOfSlits`, marge 0,006 H) ; deux fentes ne sont jamais plus proches que `MIN_SLIT_GAP = 0,055` H.
- Rideaux : écartés de la joue (bord intérieur ≥ 0,8 de la demi-largeur du visage) et du cou (≥ 0,24 H) par itération sur la géométrie réelle.

## Couche de vérification (`hime/verify.ts`, mesurée sur la SORTIE, pas sur la spécification)
Géométrie (anneau et masses simples, accessoires finis et simples) · Anatomie (jonction visage, bord de frange ≤ 0,46 t, pointe hors fente, paquet ≤ 0,13 H, rideau hors joue/cou) · Style (4 tons décroissants, pointe plus sombre que le corps, 7 couches présentes, pas de blanc) · **Famille** (profondeur, écart de fentes, hauteur de frange mesurés sur l'ouverture produite et comparés aux plages des références : une variation reste dans la famille, pas seulement proche en pixels).
Rendu : `verify-render.ts hime` (branché dans `lib-render-verify.ts`) — 40/40 graines sans défaut (visage 321), 12/12 pour les visages 777 et 52.
La vérification a **trouvé de vrais défauts** corrigés ici : pointes dans les fentes, groupes de 0,32 H (paquets géants), 8/24 graines avec un trou de fond entre rideau et cou, bord de frange sur l'œil, limites de rubans empruntées aux chignons (fausses pour une calotte collée au crâne → `HIME_LIMITS` mesuré).

## Tests
`tests/hair-hime.test.ts` (11) : données = JSON, plages, déterminisme, 60 graines × 4 couches, **le vérificateur mord** (fente trop profonde, frange sans fente, dôme hors plage), descripteurs dans les bornes, limites de rubans, registre. Voisins verts : `hair-buns`, `hair-twin-puffs`, `hair-puff-joint` (32).
