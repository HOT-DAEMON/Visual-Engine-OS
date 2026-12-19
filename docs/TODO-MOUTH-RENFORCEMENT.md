# RENFORCEMENT DU MOTEUR DE BOUCHE COMPLET
## TRES IMPORTANT
Ce moteur vise l'universalité par implémentation des composant atomiques puis la composition des composants atomique en variant les valeurs des parametres,
chaqu'une de leur visibilité, la combinaison de chaqu'une d'entre elle entre elles avec des contracts claires, des contraintes flexibles, des relations entre composant atomique claire et l'exploitation de toute la chaine de construction geométrique, anatomique, artistique
# Ce qui reste incomplet dans la bouche
C'est ici que l'audit devient plus intéressant.
La documentation FACE-STRUCTURE-STATUS.md est relativement honnête : elle distingue déjà ce qui est terminé de ce qui reste partiel.
## A. Anatomie des lèvres : plusieurs structures manquent (À compléter)
Le moteur actuel représente les lèvres comme deux polygones.
Il possède leur épaisseur, leur plénitude, leur courbure et leur arc de Cupidon. Mais cela ne signifie pas qu'il maîtrise toute leur anatomie.
Voici les éléments à ajouter ou approfondir : le Vermillon supérieur (présent),Vermillon inférieur(présent), l'arc de cupidon (présent), Tubercule médian (présent), les Sillons des lèvres ne sont pas explicitement individualité, le Bord du vermillon n'a aucune structure indépendante, il reste a approfondir véritablement la Jonction peau / vermillon, le Philtrum gauche et droit ne sont pas encore intégré comme anatomie complète de la bouche, les colonnes philtrales sont absentes comme structure autonomes,le Relief des commissures n'a que qu'une ombre simplifié au lieu d'avoir des ombres complexe et bien explicites, les Lèvres roulées vers l'intérieur ne sont pas implémenté par le moteur, les Lèvres retroussées vers l'extérieur ne sont pas implémenté par le moteur, la Lèvre fendue n'est pas implémenté par le moteur.
Le document reconnaît notamment trois absences : lèvres roulées, dents de travers et lèvre fendue.
Il faut aller plus loin que ces trois éléments.
Une bouche doit pouvoir être construite à partir de structures anatomiques indépendantes, puis composée.

Par exemple, une lèvre supérieure ne devrait pas être uniquement un polygone dont on modifie l'épaisseur. Elle devrait pouvoir posséder :
- Une région centrale.
- Deux régions latérales.
- Des volumes tuberculaires.
- Des transitions vers les commissures.
- Un bord vermillon.
- Une surface interne.
- Des variations de relief et de tension.
Même principe pour la lèvre inférieure.
Et surtout on doit varier les valeurs de ses parametres dans leurs plages et entre elles avec de la combinaison et la visibilité de chaque parametre pour créer de la richesse visuelle et cohérante
