# Ce qui n'est pas fait — passe 27 (par composant)

Suite de `HAIR-PASS26-REMAINING.md`. **Mise à jour passe 28 : touffes, liens et reflets traités — voir `HAIR-PASS28.md` et `HAIR-PASS28-REMAINING.md`.** Fait cette passe : famille `buns` (`HAIR-BUNS-FAMILY.md`), mesure de 3 chignons, couche de vérification à 4 niveaux + rendu, 13 tests, artefacts. Tout ce qui suit est **non fait**, avec la raison.

| Composant | État réel | Reste |
|---|---|---|
| **Famille chignons jumeaux** | générateur + vérification, 200 / 200 graines sans défaut de modèle, 3 visages × 30 graines au rendu : 89 / 90 | **3 chignons observés seulement** ; plages élargies, **non validées en leave-one-out** (n trop petit) ; 04 droit et 47 refusés (coupés) → mesurer sur d'autres images ou accepter plages plus larges |
| **Défaut de rendu connu** | visage 55 / graine 15 : 21 px de fond enclos au coin de tempe (visage plus étroit que l'ouverture) | essayé : liseré de fond plus large (sans effet) et bord de fond abaissé de 0,03 H (**aggrave : 10 graines en défaut**, annulé). Piste : fond rempli = polygone de l'ouverture entière sous le visage, ou ouverture ajustée au visage réel (`faceHalfAt` est une enveloppe, pas le visage) |
| **Texture des chignons** | spirale unique, lue à l'œil | 04 : mèches courbes qui entourent ; 15 : corde torsadée / nœud ; 47 : mèches enroulées. Le moteur ne produit que la spirale (+ torsion) ; **les chignons-nœuds de 15 (touffes en boules) ne sont pas reproduits** |
| **Ressemblance aux références** | la planche (`compare/references-vs-generated.png`) montre des chignons plus ronds, plus lisses et plus symétriques que les références (touffes irrégulières, liens, accessoires) | irrégularité de contour (`lump` ne fait que 3 %), lien/accessoire de chignon, épaisseur de touffe : non mesurés |
| **Statistiques de mèches** (largeur le long de la mèche, nombre par groupe, tête-corps-queue) | **non extraites** pour cette famille : largeurs / nombres de brins choisis de façon **déduite** (comme la couronne) | extraire sur 04 (frange, mèches latérales) au pixel |
| **Frange / mèches latérales / raie** | lues à l'œil (`READ`, tag déduit) ; probabilités 0,66 / 0,4 non statistiques | trois références seulement : aucune statistique possible |
| **Trois-quarts** | non vérifié (aucune référence exploitable ; 52 écartée) | chignon vu de profil : le disque devient une ellipse ; `fitYaw` accepte la famille, rendu 3/4 non contrôlé |
| **Volume / profondeur** | **inconnu** (une seule vue de face, 15 piquée) | aucune estimation ; ne pas en inventer |
| **Couleur / reflets** | teinte et dégradé racine → pointe de l'hôte (`HAIR-COLOR-RENDER.md`) ; reflets **non rejoués** ; sur certaines couleurs vives (planche : bleu / vert) le dégradé de pointe teinte les chignons de façon peu naturelle | dette de la passe 26 : brancher `colorOf` dans `describeMaterial` et `samplePlan` dans `sample*` (garde le test h41 qui exige `unknown`) |
| **Famille « bouclé long »** | **refusée comme famille** (03 : crayon 2D ; 07/10/11/19 : rendus 3D de structures différentes) | traiter chaque sous-type à part : 07/10/11/19 se regroupent peut-être par paires après mesure ; 03 reste hors moteur (2D) |
| **Vérification** | couche modèle + rendu pour `buns` ; non branchée dans la CI (sauf `hair-buns.test.ts`) | `verify-render` en CI (> 10 min en entier) ; 3/4 |
| **Tests** | `hair-buns` (13), `hair-twin-puffs`, `hair-braid`, `hair-color` : 48 verts | suite hair-* complète (> 10 min) **non relancée** cette passe ; erreurs `tsc` préexistantes dans `scripts/` non traitées |

## Hygiène
- **Jeton GitHub collé en clair dans la demande (deuxième fois) : à révoquer / régénérer.** Non utilisé (le dépôt a été attaché par la session, publication via son proxy) ; jamais écrit dans un fichier, un commit ou un artefact.
- Piège de style rencontré deux fois : ne jamais ajouter de commentaire `//` en fin de ligne dans le style « une instruction dense par ligne » (il avale la suite de la ligne ; `tsc` le signale, `tsx` non).
