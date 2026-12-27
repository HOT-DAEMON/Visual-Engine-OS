# Bouche volumétrique : ce qui reste à faire, par composant

Retour : [MOUTH3D-V2.md](MOUTH3D-V2.md). **Liste dépassée** : voir [MOUTH3D-V3-REMAINING](MOUTH3D-V3-REMAINING.md).

## Priorité 1 : défauts visibles

| Défaut | Cause connue | Piste |
|---|---|---|
| Tête entière de profil, bouche grande ouverte : mâchoire détachée du cou (**antérieur à cette passe**) | la tête hôte n'a pas de plancher buccal | sous-menton continu dans le maillage de `head-turntable`. Un essai de membrane ajoutée était pire : annulé |
| Gros plan à 90°, bouche ouverte : lèvre supérieure en visière plate | section labiale mince vue par la tranche | épaissir la section latérale selon l'angle de vue |
| Gouttes détachées qui ne glissent pas sur le menton | pas d'adhérence à la peau | trajectoire contrainte à la surface |

## Par composant

- **Lèvres** : réglages fins du 2D non portés (régions centre/latéral, tension, pincement local de la fente, pli et fossette de commissure) ; volume non conservé exactement et non contrôlé.
- **Dents** : un seul type de fracture ; relief limité aux mamelons ; translucidité peinte, pas transmise ; dents très irrégulières non résolues par collision.
- **Gencives** : pas de compression par les lèvres, pas de transparence, sillon en ombrage seulement.
- **Langue** : dos et pointe non pilotés séparément par les visèmes ; pas de contact calculé avec le palais.
- **Joues et muscles** : graisse et muscles non simulés ; asymétrie absente de la gencive.
- **Salive** : film sans épaisseur ni continuité ; nappe au plancher seulement ; pont palatin à point d'attache fixe ; transparence sans transmission.
- **Nez** (gros plan seulement) : forme générique (largeur, saillie, pointe), sans rapport avec le moteur de nez de la tête.
- **Expressions** : 21 expressions ; la grammaire 2D (12 familles, 55 variantes) n'est pas portée.
- **Parole** : ni texte → phonèmes ni analyse audio des phonèmes.
- **Tête hôte** : une seule teinte de lèvres côté hôte, compensée par la bouche.
- **Visages existants** : `random-face` passe toujours par `mouthFor`, volontairement, pour garder les graines historiques.

## Limites de la vérification

- La lisibilité en vignette passe aussi sur l'ancienne version : elle empêche une disparition, elle ne mesure pas le gain.
- Les contrôles d'art ne s'appliquent qu'au rendu peint, de face, en éclairage réglé.
- La matrice de rotations ne couvre pas la perspective.
- Aucun croisement systématique entre éclairages, finitions et poses.
- La diversité est mesurée (voisin le plus proche), sans seuil de référence.
