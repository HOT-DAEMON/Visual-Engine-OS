# Ce qui manque concrètement pour atteindre une couverture beaucoup plus complète

> Statut phrase par phrase : [MOUTH3D-STATUS-CHANTIERS](MOUTH3D-STATUS-CHANTIERS.md) · reste à faire : [MOUTH3D-V3-REMAINING](MOUTH3D-V3-REMAINING.md) · travaux : [version 3](MOUTH3D-V3.md) · 2D : [parité](MOUTH2D-PARITY.md).
Voici les chantiers que je retiendrais après confrontation des exigences, des documents de statut et des implémentations consultées.
Non implémenté ou incomplet
# Chantier 1 — Véritable anatomie individuelle des dents
C'est l'une des lacunes les plus importantes.
Il faut faire évoluer le système vers un ToothSpec individuel, sans abandonner les familles dentaires.
Chaque dent devrait pouvoir posséder ses propres propriétés :
- Largeur, hauteur et épaisseur;- Courbure de la couronne;- Forme des angles;- Inclinaison;- Rotation;- Position dans l'arcade;- Irrégularité;- Usure;- Cassure.
- Couleur;- Translucidité;- Relief;- Relation avec la gencive;- Relation avec les dents voisines.
Les familles resteraient des distributions morphologiques initiales, modifiables ensuite individuellement.
Cela permettrait notamment de produire une dentition avec des incisives centrales carrées, des incisives latérales plus petites, des canines longues et des prémolaires irrégulières.
# Chantier 2 — Géométrie volumétrique des lèvres
Le moteur possède déjà beaucoup de détails frontaux, mais ne possède pas encore un véritable volume 3D.
Il faut pouvoir représenter :
- L'épaisseur réelle;- La projection antérieure;- Le retournement des lèvres;- Les volumes internes;- Les rapports entre les deux lèvres;- La transition peau/vermillon;- La profondeur des commissures;- Les ombres de contact;- La déformation du volume pendant les expressions.
L'objectif est de conserver la même anatomie lorsqu'on observe la bouche de face, de trois quarts, de profil ou depuis le dessus.
# Chantier 3 — Rotation tridimensionnelle complète
Le document MOUTH-ENGINE-REMAINING-3.md reconnaît explicitement que les extensions ne sont pas raccordées au moteur de rotation de la tête.
Il faut couvrir :
- Rotation X (Angles de −90° à +90° par Pas de 10°) et son inverse aussi; - Rotation Y (Angles de −90° à +90° par Pas de 10°) et son inverse aussi;- Rotation Z (Angles de −90° à +90° par Pas de 10°) et son inverse aussi;- Rotations inverses;- Combinaisons des trois axes de rotation x, y , z en même temps(par Pas de 10° et itérer);- Déformation de la perspective;- Occlusion des lèvres;- Profondeur de la cavité;- Visibilité des dents selon l'angle;- Position de la langue;- Déformation des commissures.
Ce travail doit reposer sur une géométrie partagée, pas sur des dessins différents pour chaque angle.
# Chantier 4 — Articulation mandibulaire réelle
Le modèle actuel utilise deux os et un déplacement pondéré.C'est une bonne approximation pour l'ouverture frontale, mais il manque :
- Rotation autour du condyle;- Translation condylienne;- Trajectoire d'ouverture;- Protrusion avec rotation;- Latéralité mandibulaire;- Mastication;- Serrage dentaire;- Interpolation entre deux positions.
Il faut aussi faire suivre correctement les tissus, les dents inférieures et la langue.
# Chantier 5 — Anatomie des joues et des muscles péri-oraux
Les joues suivent actuellement principalement les déformations expressives et le champ de tissu.
Il manque un composant indépendant capable de contrôler :
- Compression des joues;- Gonflement;- Creusement;- Déplacement des volumes graisseux;- Sillons nasogéniens;- Plis mentolabiaux;- Tension des muscles péri-oraux;- Asymétrie musculaire;- Relation entre sourire, lèvres, joues et mâchoire.
C'est nécessaire pour obtenir des expressions qui ressemblent à des constructions anatomiques plutôt qu'à des modifications isolées de la bouche.
# Chantier 6 — Animation et phonétique
Les 11 visèmes constituent une base, mais il manque :
- Transitions entre phonèmes;- Coarticulation;- Interpolation temporelle;- Synchronisation avec le son;- Déformation progressive des lèvres;- Déplacement de la langue;- Contact entre dents et lèvres;- Coordination avec la mâchoire.
Un moteur de poses statiques ne suffit pas à constituer un moteur de parole.
# Chantier 7 — Variété universelle et corrélations anatomiques
Il faut étendre la génération au-delà des variations indépendantes.
Exemples de relations à modéliser :
- Une lèvre très épaisse modifie la visibilité du vermillon;- Une bouche très ouverte modifie la visibilité de la langue et du palais;- La projection des lèvres influence leur ombrage;- Le serrage des dents modifie la tension labiale;- Certaines morphologies de dents doivent être cohérentes avec les autres dents;- Les asymétries doivent se propager aux composants qui leur sont réellement liés.
Le but n'est pas de multiplier les profils prédéfinis, mais de construire des combinaisons anatomiquement cohérentes à partir des propriétés atomiques.
# Chantier 8 Les gencives — système anatomique autonome
Le moteur doit distinguer :
Composant : Gencive marginale -	Propriétés à couvrir (Épaisseur, hauteur, contour, courbure, visibilité)
Composant : Gencive attachée -	Propriétés à couvrir (	Largeur, relief, texture, volume)
Composant : Papilles interdentaires -	Propriétés à couvrir (	Forme, hauteur, remplissage des espaces, asymétrie)
Composant : Sillon gingival -	Propriétés à couvrir (	Profondeur, largeur, ombrage, continuité)
Composant : Jonction dent-gencive -	Propriétés à couvrir (	Enfoncement, raccord, occlusion, transition de matière)
Composant : Gencive supérieure -	Propriétés à couvrir (	Arcade, exposition au sourire, déformation)
Composant : Gencive inférieure -	Propriétés à couvrir (	Exposition, rapport avec la lèvre et la langue)
Composant : Gencive autour des dents individuelles -	Propriétés à couvrir (	Contour local, variations, irrégularités)
Il faut aussi gérer les variations de couleur, de luminosité, de saturation, de transparence apparente, de texture et de relief.
Relations indispensables :
- Gencive ↔ dents : implantation, enveloppement, papilles et espaces interdentaires.
- Gencive ↔ lèvres : exposition et compression pendant les expressions.
- Gencive ↔ mâchoire : position et déformation.
- Gencive ↔ salive : humidification et reflets.
- Gencive ↔ lumière : ombres dans les sillons et zones de contact.
# Chantier 9. La salive — système de matière et de comportement
La salive ne doit pas être représentée par un simple paramètre wetness. Elle possède plusieurs formes physiques et plusieurs comportements.
Composant : Film salivaire - Propriétés à couvrir (	Épaisseur, couverture, continuité, brillance)
Composant : Gouttelettes - Propriétés à couvrir (Taille, forme, position, quantité, transparence)
Composant : Filaments - Propriétés à couvrir (	Longueur, épaisseur, courbure, tension, rupture)
Composant : Accumulation - Propriétés à couvrir (	Volume, localisation, gravité, écoulement)
Composant : Ponts salivaires - Propriétés à couvrir (	Connexion entre lèvres, langue, dents et palais)
Composant : Humidité localisée - Propriétés à couvrir (	Lèvres, langue, dents, gencives, cavité)
Composant : Reflets - Propriétés à couvrir (	Intensité, taille, direction, netteté)
Composant : Transparence - Propriétés à couvrir (	Opacité, transmission lumineuse, coloration)
Il faut également modéliser des états :
- Bouche sèche;- Humidité légère;- Surface humide;- Accumulation de salive;- Filaments salivaires;- Gouttes en formation;- Écoulement;- Rupture d'un filament;- Salive en mouvement sous l'effet de la gravité et des mouvements de la bouche.
Relations indispensables :
- Salive ↔ langue : film, accumulation, filaments.
- Salive ↔ dents : film et ponts interdentaires.
- Salive ↔ lèvres : humidité, gouttelettes et filaments.
- Salive ↔ gencives : humidification et reflets.
- Salive ↔ cavité : accumulation et écoulement.
- Salive ↔ gravité : direction et déformation.
- Salive ↔ mouvement : étirement, rupture et déplacement.
