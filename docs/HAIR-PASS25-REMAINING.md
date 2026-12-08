# Ce qui n'est pas fait — passe 25 (par composant)

Suite de `HAIR-PASS24-REMAINING.md` (non modifié sauf deux lignes qui renvoient ici). Faits : `HAIR-BRAID-MEASURE.md`, `HAIR-BRAID-FAMILY.md`.

| Composant | État réel | Reste |
|---|---|---|
| **Longue tresse (h09)** | générateur paramétrique `gen:braid:<graine>` ; 200 graines propres en modèle, 24 en rendu ; 8 visages en planche | calotte trop volumineuse (bol) ; 3/4 non testé ; tresses rectilignes ; 33/41 non mesurées au pixel ; B exclue ; longueur = borne basse |
| **Plaquée en arrière (03)** | **non fait — et la cible est mal étiquetée** : `references/hair/03.jpg` est une chevelure **longue et très bouclée** qui tombe sur les épaules (le relevé de la passe 24 disait déjà « bouclé-long »). Aucune des 60 images n'est une coiffure plaquée en arrière franche (32 = pixie, 28 = long lisse, 21/29 = chignons). | décider : (a) famille « bouclé long » (03, + 07, 10, 11, 19 à vérifier) ; (b) trouver de vraies références de cheveux plaqués. Ne pas forcer 03 dans une famille qu'elle ne montre pas |
| **Reflets** (highlights) | **non fait**. Seuls existent les reflets de lentille (gris mesurés sur 09, par ruban) | extraire la carte de reflets (position, étendue, intensité) sur des références à reflets nets ; descripteur `material.highlight` ; hors profil gris → couleur |
| **Dégradé de couleur racine → pointe** | **non fait** ; `describeMaterial` lit teinte/saturation, pas de carte racine → pointe ; les générées sont `unknown` (couleur de l'hôte) | extraire (13, 18, 38, 56 : cheveux colorés) ; nécessite une palette 2D (position le long de la mèche × ton) |
| Couche de vérification | modèle (4 étages) + rendu (trous, centre du visage, blanc) pour la **tresse seulement** | la généraliser à `puff` / `twin` ; ajouter un contrôle de **symétrie de silhouette** et d'**accord de style** (épaisseur de trait vs visage) au rendu |
| Calotte à nattes collées | bande + lentilles + lisières ; lisible | tresse « en épi » (fishbone) ; raie non mesurée (zigzag posé) ; nattes de largeur unique |
| Intégration | résolveur seulement | pas dans `ALL_BUILTIN` ni `hair.style` (choix de la passe 24 maintenu) |
| Tests | `hair-braid` (10), `hair-descriptors`, `hair-puff-joint`, `hair-twin-puffs`, `tsc` filtré sur `src/hair-grammar` | suite complète non relancée (> 10 min) ; erreurs `tsc` préexistantes dans `scripts/` (non touchées) |

## Hygiène
- **Jeton GitHub collé en clair dans la demande : à révoquer / régénérer.** Jamais écrit dans un fichier, un commit ou un artefact ; le push passe par la connexion de la session.
