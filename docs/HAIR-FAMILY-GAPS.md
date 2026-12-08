# Trous de couverture et famille « couronne bouclée » — passe 23

Méthode et axes : `HAIR-DESCRIPTORS.md`. Code : `src/hair-grammar/puff/puff.ts`. Données : `artefacts/hair-descriptors-pass23/data/{gap-analysis,validation}.md`.

## 1. Critique de la demande (avant de coder)
- « Nouvelles familles » : le moteur avait déjà 10 générateurs de lames et 19 représentations fidèles (`HAIR-PASS20.md`/`22`). Nouvelle famille = seulement ce que les **mesures** montrent non couvert.
- « Une famille ne doit jamais être un calque figé » : un profil extrait **est** un calque. La famille est donc un générateur dont chaque référence est un échantillon (plages élargies).
- « Toutes les images utilisables » : ~35 images n'ont pas été vues sur grille (voir `HAIR-DESCRIPTORS-REMAINING.md`) ; les mesures n'utilisent que les 19 profils fidèles du registre.
- « Vérification dans l'espace des descripteurs » : exige d'abord que le descripteur soit fiable → masques synthétiques exacts avant toute mesure sur référence.

## 2. Analyse des trous (mesurée)
Pour chaque référence : famille de lames la plus proche sur les 15 axes de masse/mise en page connus (distance = dépassement moyen en `tol`). Table complète : `data/gap-analysis.md`.
- **Couvertes** (distance ≤ 1,5 par au moins une famille du moteur) : 05, 06 (ondulée), 07, 08, 09, 10, 01, 02, 03, 04, h06, h16, h41, h04 (1,3), h09 (1,4), 12 (0,7), h08/h14 (0,5).
- **Seul trou net** : `ref-h43` touffes jumelles, distance 4,8 (`mass.lobeSize` +40 tol : deux masses de 1,7 H² chacune).
- Réserve importante : « couvert » est mesuré sur la **silhouette** seulement. h08/h14 sont à 0,5 du BOB par leurs masses mais le rendu en lames de feuilles ne fait pas un volume bouclé (§3) : la métrique de masse ne voit pas la texture. Le vrai trou des boucles est donc de **rendu**, pas de masse.
- Candidats non faits : plaquée en arrière court (03), longue tresse (h09), touffes jumelles (h43) : `HAIR-DESCRIPTORS-REMAINING.md`.

## 3. Tentative abandonnée : profil de lames `CURLY_PUFF`
Premier essai : une `HairProfile` de lames pour la couronne bouclée (plages `R` élargies sur h14/h08/h16). Preuve : `artefacts/hair-descriptors-pass23/03-tentative-lames-abandonnee.png`.
Résultat : le peintre de lames dessine des « feuilles » ; les centaines de lames d'un volume bouclé se recouvrent en gribouillis noir au sommet du crâne. Pas un défaut de paramètre : une limite de la représentation.
Décision : générer dans la représentation **riche** (`RibbonProfile` : masse pleine + bandes de ton + rubans de boucles), la même que les références extraites. Fichier `profiles/curly.ts` supprimé, export retiré de `index.ts`.

## 4. La famille livrée : `puff/puff.ts`
`PuffSpec` (rx, ry, cy, scallops, scallopAmp, hairlineT, jawT, curls, curlR, turns, seed) ; plages `PUFF_RANGES` tirées de h14, h08, h16 (h43 ayant été refusée comme autre famille).
| Étape | Fonction | Idée |
|---|---|---|
| échantillon | `sampleSpec(seed)` | tirage déterministe dans les plages + contrainte d'anatomie |
| masse | `horseshoe` | fer à cheval : bord extérieur festonné (scallops), coins arrondis, ouverture du visage |
| ouverture | `openingRing` | mâchoire → tempe → lisière (parabole t = hairlineT) → tempe → mâchoire |
| fond | `jawBackingOf` | ouverture gonflée de 18 % **plafonnée au bord extérieur de la masse** |
| boucles | `curlRibbons` | spirales d'Archimède, largeur 0,026 H décroissante, rejet par collision et sortie de masse |
| tons | `puffProfile` | 4 bandes emboîtées (gris 224/190/154/122) : lumière du haut, cœur sombre plus petit et plus bas |
Même chaîne de rendu que les références (`render-puff.ts` : représentation enregistrée **à l'exécution**, `fitYaw`, hôte `hair.style = 'bald'`). Cadre du visage, repères, zones protégées et bornes repris de h14.

## 5. Défauts trouvés (contrôle visuel de la planche) et corrigés
| Défaut | Cause | Correction |
|---|---|---|
| cale sombre en biais sous la mâchoire (graine 7) | `ry` trop petit : l'ellipse s'arrête avant `jawT`, le coin relie en oblique | `ry` relevé pour que sin a ≤ 0,82 (dans `PUFF_RANGES`) |
| bande plate de fond sous la tempe (graine 7 après 1re correction) | flanc de 0,03 H seulement à la mâchoire | contrainte 0,82 (≥ 0,12 H de masse) + `jawT` ramené si besoin |
| fond qui déborde la masse | fond gonflé sans plafond | plafonné à (bord extérieur − 0,03 H) |
Antérieurs (résolus pendant la construction) : mâchoire sans masse, bas plat, traits parasites (clip retiré), fentes blanches, boucles trop fines.
La vérification G/A/S était **verte** sur la graine 7 avant correction : elle ne voit pas ce défaut. Constat : la couche de rendu n'attrape pas tout, le contrôle visuel de la planche reste obligatoire.

## 6. Résultats mesurés (`data/validation.md`)
- 40 graines de réserve (101-140) : **37/40 dans la famille** ; géométrie + anatomie + style verts **40/40**.
- Refusées dans l'espace des descripteurs : h43 (11 axes hors plage), h04, h09, 12, 02, 03. BOB et PIXIE (lames) : **non concluants** (47 % d'axes connus).
- Attention : h09 (tresse) n'est refusée que par **un seul axe** (`mass.below` +6,8 tol, la tresse pendante) : la silhouette de son chignon est dans la famille.
- **Leave-one-out : les 3 références échouent** (h14 : `str.count` +38 et `tone.solid` +10,5 ; h08 : `str.count`, `str.curv` ; h16 : `mass.cover` +0,6). Avec 3 références, les axes de trait ne sont pas généralisables : la famille est validée sur ses graines, pas encore sur de nouvelles références.

> **Passe 24** : validation corrigée (circularité mesurée, enveloppe des références seules) : `HAIR-FAMILY-VALIDATION.md` ; reste à faire : `HAIR-PASS24-REMAINING.md`.
