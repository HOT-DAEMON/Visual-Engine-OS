# Ce qui n'est pas fait — passe 28 (par composant)

Suite de `HAIR-PASS27-REMAINING.md` (ses lignes « touffes / liens / reflets » sont traitées, avec les limites ci-dessous). Détail de ce qui a été fait : `HAIR-PASS28.md`.

| Composant | État réel | Reste |
|---|---|---|
| **Trois-quarts** | **non supporté** (l'hôte ne restitue une face qu'à lacet < 1° ; sinon coiffure procédurale). Rien n'a été fait : un « vérifié » aurait été faux | modèle de pose du volume du chignon (sphère : silhouette indépendante de la vue, centre qui se déplace, motif sur la surface), crochet hôte additif (`rep.atPose?`), validation sur 21, 48, 12, 65 ; réutiliser `structure/volume.ts`, `quat.ts` |
| **Chignon unique (top-knot)** | **non commencé** (12, 21, 48, 65 ; 33 / 55 pour les chignons-tresses) | généraliser `buns` à 1 ou 2 chignons, placement en repère de tête (azimut, élévation), parties cachées `inconnu` ; dépend du 3/4 |
| **Images 3/4, rognées, sans visage** | non mesurées (voir ci-dessus) | une fois le modèle de pose écrit ; sinon la mesure inventerait de la 3D |
| **Touffes (lobes)** | 2–3 lobes, creux 0,05–0,11 r, **un seul chignon noué observé** (15) ; ranges non validées en leave-one-out | d'autres références nouées ; tester si l'amplitude suit la longueur de cheveu |
| **Bobinage en nœud** | spirales par touffe + cordes : **lecture à l'œil (déduit)**, jamais mesuré ; rendu plus propre que l'encre de 15 | mesurer l'orientation des mèches intérieures (gradient de structure) sur 15 ; irrégularité d'épaisseur |
| **Liens** | 3 genres × 4 couleurs ; **genre × couleur libre (déduit)** ; 47 : géométrie **inconnue** (cadre + fond jaune capté par la segmentation) | liens hors chignons (élastique de queue, tresse) ; ombre portée du lien sur les mèches ; passer sous les mèches qui le recouvrent (aujourd'hui peint par-dessus tout) |
| **Reflets** | gris via palette, groupés, mesurés en retour ; **teinte (`dHue`) non rejouée** ; `elong` non rejouée à part ; 4 références (2 cel, 2 doux) ; la marche de gris `dL` → gris est une **règle posée (180·dL)**, non étalonnée sur le rendu | mesurer les reflets **sur le rendu** avec `measure-color.py` (boucle fermée en pixels, pas seulement géométrique) ; `samplePlan` (racine → pointe) toujours non branché dans `sample*` (dette passe 26) ; `describeMaterial` garde `rootTip` / `highlights` à `unknown` (test h41) |
| **Rendu des reflets** | lisent comme des feuilles / confettis à petite taille ; sur peu de cheveux sombres la marche de gris est faible | forme plus longue le long de la spirale, bords adoucis, contrôle visuel sur plusieurs couleurs |
| **Statistiques de mèches** (largeur le long de la mèche, nombre par groupe, tête-corps-queue) | **toujours non extraites** (frange de 04 / 47) | extraire l'espacement des lignes d'encre par rangées ; alimenter largeur / nombre de brins |
| **Rendu blond** | le blond rend saumon sur la palette hôte (planche de comparaison) | hors périmètre (palette `hairPalette`) ; à examiner |
| **Défaut connu passe 27** (visage 55 / graine 15, 21 px de fond enclos) | inchangé, non retesté | voir `HAIR-PASS27-REMAINING.md` |
| **Vérification** | modèle + rendu pour `buns`, accessoires exclus des statistiques de teinte ; `verify-render` non branché en CI | `verify-render` en CI ; vérification de rendu à lacet ≠ 0 ; cohérence anatomique des liens quand la tête pique |
| **Tests** | `hair-pass28` (17) + `hair-buns` (13) verts ; suite `hair-*` complète relancée : **86 fichiers, 1669 tests verts** (1 échec attendu, préexistant) ; erreurs `tsc` préexistantes dans `scripts/` non traitées | — |
| **Structure / graphe de relations** | les accessoires ne sont pas dans le graphe typé de `structure/` | ajouter relations lien ↔ chignon, reflet ↔ mèche |

## Hygiène
- **Jeton GitHub collé en clair dans la demande (troisième fois) : à révoquer / régénérer.** Non utilisé (dépôt attaché par la session, publication via son proxy) ; jamais écrit dans un fichier, un commit ou un artefact.
- Piège de style rencontré **trois fois** cette passe : un commentaire `//` en fin de ligne dans le style dense avale la suite de la ligne (`tsc` le signale, pas toujours `tsx`). Mettre le commentaire sur sa propre ligne.
- Calibrations posées : `LEN_K = 1,25`, `WID_K = 1,41` (mesure des lentilles), tolérances `HL_BIAS` ; ce sont des **constantes mesurées sur 300 graines**, pas des constantes physiques.
