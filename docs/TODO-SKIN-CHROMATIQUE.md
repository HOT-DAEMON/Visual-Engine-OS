> **État d'avancement** : [traçabilité](SKIN-CHROMA-TRACABILITE.md) · [architecture](SKIN-CHROMA-ARCHITECTURE.md) · [reste à faire](SKIN-CHROMA-RESTE.md).

## TRES IMPORTANT
Ce document sert de renfort au moteur de peau qui existe déja dans le projet pas pour développer un moteur séparé de ce qui existe deja!Cette partie du projet doit être traité avec la plus grande rigeur et la plus grande richesse de composition chromatique de peau tres universel et assez complet..Aucun bricolage ne sera toléré..Tous les instructions présentes dans ce document doivent être disséqué et traiter avec la plus grande rigeur possible
# Les véritables manquements artistiques
Je vais maintenant dépasser les paramètres existants pour examiner ce qui manque à une grammaire universelle de la peau.
## A. La pigmentation : le manque le plus fondamental
Le moteur doit pouvoir représenter plusieurs phénomènes indépendants :
Phénomène : Mélanine - Ce qu'il faut pouvoir représenter :Distribution, concentration, variations spatiales
Phénomène : Pigmentation épidermique - Ce qu'il faut pouvoir représenter :	Couleur et profondeur apparente
Phénomène : Pigmentation dermique - Ce qu'il faut pouvoir représenter :	Colorations plus profondes et diffuses
Phénomène : Hétérogénéité naturelle - Ce qu'il faut pouvoir représenter :	Variations locales sans uniformité artificielle
Phénomène : Hyperpigmentation - Ce qu'il faut pouvoir représenter :	Zones plus foncées localisées ou diffuses
Phénomène : Hypopigmentation - Ce qu'il faut pouvoir représenter :	Zones moins pigmentées
Phénomène : Taches de rousseur - Ce qu'il faut pouvoir représenter :	Formes, densités, distributions, tailles
Phénomène : Lentigos - Ce qu'il faut pouvoir représenter :	Taches pigmentaires liées notamment à l'âge et au soleil
Phénomène : Taches de naissance - Ce qu'il faut pouvoir représenter :	Variations pigmentaires congénitales
Il faut éviter de confondre ces phénomènes.
Par exemple (c'est un exemple parmi tant d'autres que le moteur doit absolument parfaitement maitrisé), les taches de rousseur ne sont pas simplement des petits points marron dessinés sur un visage. Leur densité, leur contraste, leur distribution, leur taille et leur relation avec les régions anatomiques déterminent leur apparence.Le moteur doit aussi pouvoir générer des peaux très homogènes, légèrement hétérogènes ou fortement marquées.Et surtout, il doit couvrir tout le continuum des carnations, sans enfermer les morphologies ou les origines humaines dans des palettes prédéfinies.
###1 La mélanine ne doit pas être un simple paramètre d'intensité
Il faut distinguer au minimum :
- La quantité de mélanine;- Sa distribution spatiale;- Sa distribution entre les couches cutanées;- Sa variation locale;- Sa concentration relative;- Son influence sur l'absorption spectrale;- Sa relation avec la profondeur apparente;- Son hétérogénéité à plusieurs échelles.
Le point sous-estimé est la différence entre une variation de couleur et une variation de pigmentation.Deux zones peuvent avoir une couleur similaire à l'écran sans avoir la même composition pigmentaire.Une zone rougeâtre causée par la vascularisation ne doit pas être assimilée à une zone présentant une pigmentation rougeâtre.Le moteur doit conserver cette distinction même si les deux phénomènes produisent parfois des couleurs proches.
### 2 Les familles de marques pigmentaires sont insuffisamment couvertes
Il manque notamment :
#### Éphélides et lentigines 
Distinguer les taches de rousseur, leur variation saisonnière et les lentigos persistants. Leur distribution, leur contraste et leur évolution ne sont pas identiques.
#### Mélasma et hyperpigmentations diffuses
Motifs irréguliers, nappes pigmentaires, bords progressifs, distribution anatomique et variations de profondeur.
#### Dépigmentation et hypopigmentation
Vitiligo, hypopigmentation post-inflammatoire et autres pertes localisées de pigmentation. Elles ne doivent pas être modélisées comme de simples taches blanches.
#### Nævus et marques congénitales
Différencier les marques pigmentaires planes, les lésions en relief et les variations de coloration congénitales.
#### Macules café-au-lait et autres macules
Forme, étendue, homogénéité, bordure, contraste et relation avec la carnation environnante.
Il faut également prévoir les pigmentations post-inflammatoires, les marques de pression, les zones de friction, les marques solaires, les pigmentations liées aux cicatrices et les variations pigmentaires autour des articulations.
Il ne faut surtout pas créer un générateur indépendant pour chaque famille. Il faut des primitives communes capables de représenter leurs différences.
### 2.3 Les paramètres atomiques des marques sont insuffisants
Dimension manquante	Pourquoi elle est importante
Dimension manquante : Topologie - Pourquoi elle est importante :Une marque peut être continue, fragmentée, annulaire, ramifiée ou constituée d'îlots.
Dimension manquante : Orientation - Pourquoi elle est importante :	Certaines distributions suivent les plis, les axes anatomiques ou les directions de tension.
Dimension manquante : Échelle fractale - Pourquoi elle est importante :	Les variations peuvent exister simultanément à plusieurs tailles.
Dimension manquante : Densité locale - Pourquoi elle est importante :	Une distribution peut être concentrée dans une région et clairsemée ailleurs.
Dimension manquante : Corrélation spatiale - Pourquoi elle est importante :	Les marques peuvent former des groupes ou des motifs non indépendants.
Dimension manquante : Transparence optique - Pourquoi elle est importante :	Une marque peut avoir des bords diffus sans devenir translucide au sens physique.
Dimension manquante : Variation d'épaisseur - Pourquoi elle est importante :	Certaines marques possèdent un relief associé.
Dimension manquante : Persistance temporelle - Pourquoi elle est importante :	Une marque peut être permanente, fluctuante ou évolutive.
Dimension manquante : Occlusion - Pourquoi elle est importante :	Elle doit être masquée par les éléments qui passent devant elle.
Dimension manquante : Déformation - Pourquoi elle est importante :	Elle doit suivre la surface anatomique sans se détacher.
Autre point important : la génération aléatoire doit être déterministe par identité et par région. Sinon, les taches risquent de changer entre deux images d'une même animation.
## B. Les sous-tons et la complexité chromatique
Il ne suffit pas de proposer une échelle allant du clair au foncé.
Deux personnes ayant une luminosité cutanée comparable peuvent présenter des compositions chromatiques très différentes.
Le moteur doit distinguer :- Sous-tons chauds;- Sous-tons froids;- Sous-tons neutres;- Sous-tons olive;- Dominantes jaunes;- Dominantes rouges;- Dominantes rosées;- Dominantes dorées;- Dominantes cuivrées;- Dominantes brunes;- Dominantes grisâtres ou violacées dans certaines conditions; Dominantes pêche;- Dominantes abricot;- Dominantes beige rosé;- Dominantes caramel;- Dominantes acajou;- Dominantes bronze;- Dominantes ambrées;- Dominantes cendrées;- Dominantes terreuses.
- Dominantes jaunâtres désaturées;- Dominantes rouge-brun;- Dominantes violacées;- Dominantes gris-olive..
Ces propriétés doivent être indépendantes de la luminosité.Il faut également permettre les variations locales : une personne peut avoir une dominante globale chaude, mais des zones périoculaires plus froides et des joues plus rouges.Le moteur actuel sait dériver une ombre bleutée et une lumière chaude. C'est utile pour l'éclairage artistique, mais ce n'est pas un système de sous-tons cutanés.Attention : ce catalogue n'est pas destiné à devenir une collection de presets.
Ces termes doivent servir à décrire des régions de l'espace chromatique, pas à enfermer les personnages dans des catégories.
### B.1 Il faut séparer cinq dimensions
Je recommande de distinguer :1. Teinte intrinsèque dominante : orientation chromatique générale;2. Sous-ton perceptuel : impression chaude, froide, neutre, olive, etc.;3. Composition pigmentaire : contribution des différents pigments;4. Coloration physiologique : contribution du sang, de l'oxygénation et des tissus sous-jacents;5. Réponse spectrale : manière dont les différentes longueurs d'onde sont absorbées, réfléchies et diffusées.
Ces cinq dimensions ne sont pas interchangeables.Par exemple, une peau peut avoir une dominante olive, une légère coloration vasculaire rougeâtre au niveau des joues et une zone périoculaire plus violacée.Un système qui traduit tout cela par une seule teinte globale ne pourra pas reproduire cette complexité.
### B.2 Grammaire de sous-tons 
Il faut pouvoir composer :
- Une dominante globale;- Des sous-tons régionaux;- Des transitions progressives;- Des variations asymétriques;- Des variations dépendantes de l'âge;- Des variations liées à l'exposition solaire;- Des variations physiologiques temporaires;- Des différences entre peau exposée et peau protégée.
Il faut également éviter une erreur fréquente : utiliser une couleur d'ombre froide pour simuler un sous-ton froid.Un sous-ton est une propriété intrinsèque de la peau. Une ombre bleue est une conséquence possible de l'éclairage et de la direction artistique.
Les deux peuvent coexister, mais ne doivent jamais être confondus.
### B.3 3.4 Critique de l'utilisation d'OKLCH
Le choix d'OKLCH est intéressant, mais la prescription est trop rapide.
OKLCH peut être utile pour manipuler la couleur de manière perceptuelle. Toutefois :
- Il ne représente pas directement la composition biologique de la peau.
- Une variation de luminosité perceptuelle ne correspond pas nécessairement à une variation physique de pigmentation.
- Le gamut disponible dépend de l'espace RGB de destination.
- Les teintes peuvent devenir instables lorsque le chroma est très faible.
- Les interpolations doivent gérer correctement les passages circulaires de teinte.
- Une opération naïve sur les canaux peut produire des couleurs hors gamut ou des transitions artificielles.
Il faut donc distinguer trois espaces :
Espace de description:Identité chromatique et paramètres artistiques
Espace de calcul:	Composition physique ou perceptuelle des phénomènes
Espace de sortie:	Conversion vers RGB, SVG, raster et autres formats
Ma recommandation : ne pas faire d'OKLCH le modèle universel de la peau. En faire un outil de transformation et de contrôle perceptuel au sein d'une architecture colorimétrique plus rigoureuse.
Le document devrait également imposer une gestion explicite de la lumière linéaire, des conversions, des gamuts et des erreurs de quantification.
## C. La vascularisation et les colorations physiologiques
Il faut une grammaire propre aux phénomènes vasculaires :- Rougeur des joues;- Rougeur du nez;- Rougeur des ailes du nez;- Rougeur des oreilles;- Coloration des lèvres et de leur périphérie;- Rougeurs diffuses;- Flush émotionnel;- Coloration liée à la température;- Variations vasculaires selon les zones du visage;- Apparence des vaisseaux superficiels;- Translucidité des tissus fins.
La différence entre ces phénomènes et la diffusion sous-cutanée actuelle est fondamentale.Le subsurface actuel est essentiellement un réglage global de transition lumière/ombre. Il ne représente pas une carte anatomique de vascularisation.Il faut pouvoir avoir une peau naturellement peu rouge, une peau avec des joues fortement vascularisées, une peau présentant une rougeur localisée au nez, etc., sans modifier la couleur de base de tout le visage.
Phénomène : Pigmentation sanguine - Fonction :Absorption spectrale liée au sang et à son état
Phénomène : Distribution vasculaire - Fonction :Répartition spatiale des vaisseaux
Phénomène : Coloration tissulaire - Fonction :Couleur apparente des tissus sous-jacents
Phénomène : Transmission - Fonction :Passage de lumière à travers les tissus
Phénomène : Diffusion multiple - Fonction :Redistribution de la lumière dans les tissus
Phénomène : Réflexion de surface - Fonction :Réflexion à l'interface peau-environnement
Il faut également prévoir la profondeur des vaisseaux, leur diamètre apparent, leur orientation, leur densité et leur visibilité.
### C.1 Les phénomènes vasculaires oubliés
Le document parle de rougeurs, mais ne couvre pas suffisamment :
- Érythème localisé;- Érythème diffus;- Flush;- Télangiectasies;- Capillaires superficiels visibles;- Marbrures cutanées;- Cyanose;- Pâleur physiologique;- Coloration liée à la congestion;- Colorations périoculaires;- Colorations des lèvres et des extrémités;- Variations liées à la température.
Il faut aussi différencier les vaisseaux réellement visibles des simples variations de coloration.
### C.2 Le sang ne doit pas être représenté par une simple couleur rouge
C'est une erreur de modélisation à éviter.Le résultat visuel dépend de plusieurs variables :
- Profondeur du vaisseau;- Diamètre;- Densité;- Épaisseur des tissus qui le recouvrent;- Pigmentation de la peau;- État d'oxygénation;- Éclairage;- Angle d'observation.
Un même réseau vasculaire ne doit donc pas avoir le même contraste sur toutes les carnations.
La visibilité d'un phénomène vasculaire doit émerger de sa composition avec les propriétés des tissus environnants.
### C.3 La diffusion sous-cutanée doit être beaucoup mieux définie
Il faut notamment différencier :
- Diffusion de courte distance;- Diffusion de longue distance;- Transmission à travers les tissus fins;- Transmission dans les zones épaisses;- Diffusion chromatique dépendante de la longueur d'onde;- Atténuation selon la profondeur;- Diffusion sous différents angles;- Interaction avec les structures anatomiques internes.
Il doit aussi définir les limites de simulation.
Il n'est pas nécessaire de développer un simulateur biomédical complet. Il faut en revanche une abstraction optique suffisamment expressive pour produire des résultats crédibles dans les différents styles.
## D. La distribution des couleurs sur l'anatomie
Un moteur universel doit comprendre que la peau ne possède pas la même apparence partout.
Il faut couvrir :
Région	Variations chromatiques à prendre en charge
Région: Front - Variations chromatiques à prendre en charge:Pigmentation, brillance, rougeurs, zones de soleil
Région: Tempes - Variations chromatiques à prendre en charge:	Transitions de pigmentation et ombres
Région: Joues - Variations chromatiques à prendre en charge:	Rougeurs, taches, variations de sous-ton
Région: Nez - Variations chromatiques à prendre en charge:	Rougeurs, pigmentation, brillance
Région: Paupières - Variations chromatiques à prendre en charge:	Transparence, coloration vasculaire
Région: Contour des yeux - Variations chromatiques à prendre en charge:	Cernes, pigmentation, vascularisation
Région: Menton - Variations chromatiques à prendre en charge:	Rougeurs, pigmentation, ombres
Région: Oreilles - Variations chromatiques à prendre en charge:	Translucidité, rougeurs, différences de pigmentation
Région: Cou - Variations chromatiques à prendre en charge:	Transitions, plis, ombres portées
Région: Décolleté - Variations chromatiques à prendre en charge:	Variations pigmentaires et exposition solaire
Région: Mains - Variations chromatiques à prendre en charge:	Pigmentation, articulations, vascularisation
Région: Coudes et genoux - Variations chromatiques à prendre en charge:	Épaississement, rugosité, hyperpigmentation
Région: Pieds - Variations chromatiques à prendre en charge:	Variations régionales, callosités
Région: Articulations - Variations chromatiques à prendre en charge:	Plis, zones de pression, pigmentation

Le moteur possède déjà des régions nommées pour le visage. Mais sa grammaire chromatique n'exploite pas encore l'ensemble de ces possibilités.
Il faut étendre la représentation des régions à l'ensemble du corps, avec des relations spatiales et anatomiques.
### D.1 Le problème des régions anatomiques prédéfinies
Supposons que le moteur possède :- Front;- Joues,- Nez;- Menton;- Cou;- Mains;- Genoux.
Que se passe-t-il lorsqu'on veut représenter une pigmentation qui traverse la joue, passe près de l'oreille et descend vers le cou ? Que se passe-t-il lorsqu'une rougeur suit une articulation dont la position change ? Une collection de régions indépendantes ne suffit pas.
Il faut des régions anatomiques capables de se chevaucher, de communiquer, de partager des frontières et d'être subdivisées.
### D.2 Il manque une véritable topologie anatomique
Je recommande de prévoir :
- Régions principales;- Sous-régions;- Régions de transition;- Régions de chevauchement;- Frontières anatomiques;- Zones de jonction;- Zones de plis;- Zones de compression;- Zones de tension;- Zones de contact;- Zones de frottement.
Chaque région doit disposer d'un identifiant stable et de relations spatiales avec les autres.
### D.3 L'inventaire corporel est très incomplet
Il faut notamment examiner :
Région : Front et cuir chevelu - Phénomènes à couvrir:Pigmentation, sébum, exposition, vascularisation
Région : Oreilles - Phénomènes à couvrir:	Translucidité, rougeurs, reliefs, pigmentation
Région : Nuque - Phénomènes à couvrir:	Transitions, plis, frottements
Région : Aisselles - Phénomènes à couvrir:Pigmentation, humidité, friction
Région : Épaules - Phénomènes à couvrir:Exposition solaire, marques, cicatrices
Région : Poitrine - Phénomènes à couvrir:	Variations pigmentaires, vascularisation
Région : Dos - Phénomènes à couvrir:Marques, cicatrices, pigmentation diffuse
Région : Abdomen - Phénomènes à couvrir:Plis, étirement, cicatrices
Région : Coudes - Phénomènes à couvrir:Épaississement, sécheresse, hyperpigmentation
Région : Avant-bras - Phénomènes à couvrir:Taches, vaisseaux, exposition
Région : Poignets - Phénomènes à couvrir:	Plis, compression, vascularisation
Région : Mains - Phénomènes à couvrir:	Articulations, ongles, plis, callosités
Région : Hanches - Phénomènes à couvrir:Pression, plis, variations pigmentaires
Région : Cuisses - Phénomènes à couvrir:Frottement, pigmentation, cicatrices
Région : Genoux - Phénomènes à couvrir:Épaississement, plis, rugosité
Région : Jambes - Phénomènes à couvrir:Vascularisation, marques, coloration
Région : Chevilles - Phénomènes à couvrir:Pression, pigmentation, reliefs
Région : Pieds	Callosités, plis, sécheresse, variations pigmentaires
Il faut aussi considérer les zones de transition entre les muqueuses et la peau externe, les lèvres, les paupières et les jonctions anatomiques.
### 5.4 La géométrie déformable est un angle critique
La peau n'est pas un objet rigide.
Quand le personnage :
- Plie le coude;- Ferme le poing;- Sourit;- Gonfle les joues;- Plisse les yeux;- Tourne la tête;- Contracte le cou;- S'accroupit.
Les régions cutanées changent de forme.
Les champs pigmentaires doivent suivre ces transformations.
Il faut donc distinguer les coordonnées UV, les coordonnées anatomiques locales, les coordonnées de surface et les coordonnées de déformation.
Une simple position 3D initiale ne suffit pas.
## E. La texture chromatique et la microstructure de surface
Le paramètre pores existe, mais la richesse de la surface cutanée dépasse largement les pores.
Il faut pouvoir composer :
- Pores fins, moyens et dilatés;- Densité variable selon les régions;- Microrelief irrégulier;- Plis superficiels;- Ridules;- Rides profondes;- Zones sèches;- Zones grasses;- Zones mixtes;- Peau satinée;- Peau mate;- Peau humide;- Peau mouillée;- Peau transpirante;- Peau écailleuse;- Peau rugueuse;- Peau cicatricielle.
- Cicatrices hypertrophiques et atrophiques.
Il faut aussi différencier la couleur du relief et la couleur du matériau.
Une ride peut produire une ombre géométrique, une variation de pigmentation, une variation de rugosité ou plusieurs de ces phénomènes simultanément.
Le moteur ne doit pas transformer systématiquement chaque irrégularité en trait sombre.
### E.1 La microstructure cutanée doit être décomposée
Il manque notamment :
Structure des pores
- Diamètre;- Profondeur;- Densité;- Forme;- Orientation;- Distribution régionale;- Variabilité;- Visibilité selon la distance de caméra;
Relief cutané
- Microrelief;- Sillons;- Crêtes;- Plis fins;- Plis profonds;- Relief irrégulier;- Zones épaissies;- Zones amincies.
Texture superficielle
- Granularité;- Rugosité;- Desquamation;- Fissures;- Surface poudreuse;- Surface satinée;- Surface collante;- Surface humide.
### E.2 Les rides ne sont pas uniquement des lignes
Une ride doit être représentée comme une combinaison potentielle de :
1. Déformation géométrique;2. Variation de normales;3. Variation de rugosité;4. Modification de pigmentation;5. Ombre propre;6. Ombre portée;7. Modification de réflexion.
Et toutes ces composantes ne sont pas obligatoires.
Il faut également différencier :
- Ridules;- Rides d'expression;- Rides permanentes;- Plis de compression;- Plis gravitationnels;- Rides de déshydratation;- Plis anatomiques;- Rides liées à la cicatrisation.
### E.3 Les cicatrices méritent une véritable grammaire
Le document mentionne les cicatrices hypertrophiques et atrophiques, mais il manque :
- Cicatrices planes;- Cicatrices rétractiles;- Cicatrices linéaires;- Cicatrices étendues;- Cicatrices irrégulières;- Cicatrices anciennes et récentes.
- Cicatrices pigmentées;- Cicatrices dépigmentées;- Cicatrices avec vascularisation visible;- Cicatrices avec relief et changement de rugosité.
Une cicatrice doit pouvoir être construite avec plusieurs champs indépendants : couleur, relief, texture, vascularisation et évolution.
### E.4 L'angle très sous-estimé : le niveau de détail dépend de la distance
La peau doit rester crédible en :
- Très gros plan;- Portrait;- Plan taille;- Plan américain;- Plein pied;- Plan très éloigné.
Un pore qui paraît naturel à 20 cm peut devenir un bruit visuel désastreux à 10 mètres.
Il faut une véritable grammaire multi-échelle :
- Microdétail;- Détail local;- Structure régionale;- Variation globale.
Avec filtrage, transition entre niveaux de détail, stabilité temporelle et prévention du scintillement.
## F. Les états temporaires de la peau
C'est une dimension particulièrement importante pour ton objectif d'animation.
Il faut une véritable grammaire d'états complet:
État : Normal - Transformations:État cutané de référence
État : Fatigué - Transformations:	Variations périoculaires et de fraîcheur
État : Échauffé - Transformations:	Rougeurs et vascularisation
État : Transpirant - Transformations:	Film humide, reflets, gouttelettes
État : Mouillé - Transformations:	Film d'eau, transparence et réflexion
État : Déshydraté - Transformations:	Aspect plus sec, texture et rugosité
État : Refroidi - Transformations:	Modifications de coloration et de vascularisation
État : Blessé - Transformations:	Ecchymoses, plaies, rougeurs
État : Cicatrisé - Transformations:	Texture et pigmentation cicatricielles
État : Vieillissant - Transformations:Pigmentation, rides, texture, relâchement
Chaque état doit être indépendant et composable.
Une personne peut être simultanément fatiguée, transpirante, blessée et éclairée par une lumière froide.
Le moteur doit pouvoir combiner ces états sans que les paramètres se détruisent mutuellement.
### F.1 Il faut une architecture causale
Exemple :
Événement : effort physique
Augmentation de l'activité physiologique
Réponse thermique : Échauffement des tissus
Réponse sudorale : Production de sueur
Réponse vasculaire : Modification des rougeurs
Réponse de surface : Film humide et gouttelettes
Composition visuelle finale : Interaction avec la pigmentation, la géométrie, le matériau, l'éclairage et le style.
Cette architecture permet de produire des états visuellement proches à partir de causes différentes, sans confondre leur origine.
### F.2 États supplémentaires oubliés
- Frissons;- Pâleur temporaire;- Flush émotionnel;- Stress;- Peur;- Effort intense;- Fièvre;- Refroidissement extrême;- Déshydratation;- Transpiration localisée.
- Transpiration abondante;- Peau collante;- Peau couverte de poussière;- Peau couverte de boue;- Contact avec de l'eau;- Contact avec des substances colorantes.
- Irritation;- Inflammation;- Ecchymose en formation;- Ecchymose en évolution;- Plaie ouverte;- Croûte;- Cicatrisation progressive.
### F.3 La temporalité doit être atomique
Pour chaque phénomène animé, il faut définir :
- État initial;- Déclencheur;- Intensité;- Durée;- Latence;- Temps de montée;- Temps de décroissance;- Persistance;- Seuil d'activation;- Seuil de disparition.
- Réversibilité;- Historique;- Interaction avec les autres phénomènes.
Exemple : une rougeur qui apparaît rapidement après un effort ne doit pas nécessairement disparaître aussi rapidement.
La génération d'animation doit pouvoir représenter cette différence.
### F.4 Il manque la notion de continuité entre les images
Un système qui recalcule indépendamment la peau à chaque frame risque de produire :
- Des taches qui scintillent.
- Des pores qui changent de position.
- Des gouttelettes qui apparaissent et disparaissent.
- Des rougeurs qui varient arbitrairement.
- Des textures qui glissent sur le visage.
Il faut des identifiants persistants pour les phénomènes, une simulation déterministe, une mémoire d'état et des trajectoires temporelles cohérentes.
# 3. La véritable architecture chromatique à construire
Je ne recommande pas d'ajouter cinquante paramètres directement à SkinMaterial.
Cela reproduirait un problème que nous avons précisément cherché à éviter dans les autres composants : un catalogue de propriétés sans véritable grammaire de composition.
Je recommande une architecture à plusieurs couches indépendantes.
Architecture cible de la peau
## 01 — Chromatic Identity
Nature réelle : Identité chromatique fondamentale et propriétés intrinsèques
- Couleur de base;- Luminosité;- Chroma;- Teinte;- Sous-tons;- Variabilité naturelle;- Identité chromatique permanente;- Variation régionale permanente;- Variation liée à l'âge;- Variation liée à l'environnement;- Variation physiologique temporaire;- Variation artistique.
Une identité doit pouvoir rester stable pendant que les autres propriétés évoluent.
Je recommande également un mécanisme de référence permettant de comparer l'apparence du personnage avant et après une transformation.
Exemple : un personnage peut être fatigué, transpirant, blessé et éclairé par une lumière violette. Le moteur doit pouvoir retrouver son identité chromatique initiale en retirant ces transformations.
## 02 — Pigmentation Field
Nature réelle : Distribution spatiale de la pigmentation et de phénomènes
- Mélanine;- Taches;- Zones hyperpigmentées;- Zones hypopigmentées;- Freckles;- Marques congénitales
## 03 — Vascular & Subsurface Field
Nature réelle : Coloration physiologique profonde et Propriétés tissulaires et phénomènes optiques
- Vascularisation;- Rougeurs;- Translucidité;- Diffusion sous-cutanée;- Variations de température
## 04 — Surface Appearance
Nature réelle : Apparence de la surface et Propriétés physiques et microgéométriques
- Rugosité;- Pores;- Sébum;- Humidité;- Cicatrices;- Relief et microtexture
## 05 — Lighting & Environment
Nature réelle : Interaction avec le monde extérieur et Conditions externes de calcul
- Lumières directes;- Lumières indirectes;- Rebonds colorés;- Ombres;- Réflexions;- Lumières de contour;- Atmosphère
## 06 — Artistic Translation
Nature réelle : Traduction visuelle selon le style et Transformation de représentation
- Réalisme;- Semi-réalisme;- Anime;- Manga;- Illustration peinte;- Cel shading;- Styles graphiques expérimentaux.
Ce sont des catégories différentes. Les traiter comme six couches successives risque d'induire une architecture de rendu artificiellement linéaire.

### 1.1 Ce qui manque : une architecture de composition multidimensionnelle
Prenons une joue avec :
- une pigmentation naturellement plus foncée ;- une légère rougeur vasculaire ;- des pores visibles ;- une cicatrice ancienne ;- une humidité superficielle ;- une lumière bleue venant de la gauche ;- une lumière chaude indirecte venant du bas.
Ces phénomènes ne doivent pas simplement être dessinés les uns après les autres.Ils doivent interagir selon leur nature.La lumière affecte la réponse optique de la peau, mais ne doit pas réécrire sa pigmentation intrinsèque. La cicatrice peut modifier le relief, la rugosité, la pigmentation et la diffusion sous-cutanée. L'humidité modifie les réflexions de surface sans transformer la couleur intrinsèque des tissus.
Recommandation : conserver les six domaines comme classification fonctionnelle, mais remplacer l'idée implicite de six couches successives par un graphe de composition typé.
Chaque phénomène doit préciser :
- Sa source : intrinsèque, anatomique, physiologique, environnementale ou artistique;- Son domaine spatial;- Sa profondeur;- Sa nature : chromatique, géométrique, optique, matérielle ou temporelle;- Son espace de calcul;- Ses producteurs et consommateurs;- Son ordre de composition;- Ses interactions autorisées;- Ses interactions interdites;- Sa règle de transformation selon le style.
Cette distinction est fondamentale pour empêcher qu'une fonctionnalité soit techniquement présente mais mal composée.
# 4. Ce que chaque couche doit réellement savoir faire
## 01 — Chromatic Identity
Je recommande de représenter la couleur de base dans un espace perceptuel tel que OKLCH, avec des paramètres distincts pour :
- L : luminosité;- C : chroma;- H : teinte.
Cela permettra de faire varier indépendamment la profondeur du teint, sa saturation et son sous-ton.Le projet possède déjà des fonctions OKLab dans src/relief/oklab.ts. Il faut étudier leur généralisation au moteur cutané, plutôt que créer un deuxième système de calcul colorimétrique.Mais il manque une distinction entre :
- Identité chromatique permanente;- Variation régionale permanente;- Variation liée à l'âge;- Variation liée à l'environnement;- Variation physiologique temporaire;- Variation artistique.
Une identité doit pouvoir rester stable pendant que les autres propriétés évoluent.
Je recommande également un mécanisme de référence permettant de comparer l'apparence du personnage avant et après une transformation.
Exemple : un personnage peut être fatigué, transpirant, blessé et éclairé par une lumière violette. Le moteur doit pouvoir retrouver son identité chromatique initiale en retirant ces transformations.
## 02 — Pigmentation Field
La pigmentation doit être une distribution spatiale, et non une simple liste de couleurs.
Chaque zone pigmentaire doit posséder :
- Une position anatomique;- Une étendue;- Une forme;- Une intensité;- Une couleur ou une transformation chromatique;- Une profondeur apparente;- Une transition périphérique;- Une irrégularité contrôlée;- Une asymétrie;- Une relation avec les régions voisines.
Les formes ne doivent pas être codées séparément comme des générateurs de taches. Elles doivent émerger de primitives réutilisables : champs, masques, gradients, formes organiques et relations.
Il faut notamment distinguer :
Primitive: Scalar field - Responsabilité :Intensité d'un phénomène
Primitive: Vector field - Responsabilité :Direction et orientation
Primitive: Mask - Responsabilité :Délimitation spatiale
Primitive: Distance field - Responsabilité :	Distance à une frontière ou une structure
Primitive: Gradient field - Responsabilité :	Transition progressive
Primitive: Shape - Responsabilité : primitive	Contour et topologie
Primitive: Noise field - Responsabilité :	Irrégularité contrôlée
Primitive: Density field - Responsabilité :	Concentration locale
Primitive: Depth field - Responsabilité :	Distribution selon la profondeur
Primitive: Temporal field - Responsabilité :	Évolution dans le temps
Il faut également définir comment ces primitives se composent.
Par exemple, une tache de pigmentation peut être produite par un masque organique, modulé par un champ de densité, déformé par l'anatomie et affecté par une variation d'intensité.
Ce système est beaucoup plus puissant qu'un catalogue de générateurs de taches.
## 03 — Vascular & Subsurface Field
Il faut séparer trois choses :1. La coloration vasculaire intrinsèque;2. La diffusion optique sous-cutanée;3. La réponse à la lumière.
Ce sont des phénomènes différents, même lorsqu'ils produisent des couleurs rouges ou rosées proches.Le moteur doit pouvoir les calculer indépendamment et les composer.
Elle devrait contenir des sous-domaines indépendants :
- Vascular distribution;- Blood-related absorption;- Tissue coloration;- Subsurface scattering;- Transmission;- Anatomical translucency.
Ces sous-domaines doivent partager des informations anatomiques sans nécessairement dépendre les uns des autres.
## 04 — Surface Appearance
Le matériau doit pouvoir évoluer sans changer l'identité chromatique de la personne.Par exemple, rendre une peau humide ne doit pas modifier artificiellement sa pigmentation.L'humidité agit principalement sur le comportement optique de la surface : réflexion, rugosité apparente, gouttelettes et film liquide.
Mais il faut étendre ce principe à toutes les transformations.
Exemples :
- Une augmentation de rugosité ne doit pas automatiquement assombrir la peau.
- Une cicatrice ne doit pas nécessairement être plus claire.
- Une ride ne doit pas nécessairement être noire.
- Une transpiration ne doit pas nécessairement produire des gouttelettes partout.
- Une peau mouillée ne doit pas automatiquement devenir entièrement brillante.
- Une peau grasse ne doit pas être confondue avec une peau mouillée.
Il faut donc définir des contrats d'indépendance entre couleur, géométrie et réponse matérielle.
## 05 — Lighting & Environment
Il faut unifier les deux systèmes de rendu existants.La tête, le cou et le corps doivent partager le même modèle de matériau et la même logique de composition, tout en conservant leurs propres géométries, normales, occlusions et méthodes de rasterisation.Il ne faut surtout pas imposer le même algorithme de rendu à toutes les surfaces. Il faut imposer un contrat commun et garantir des résultats cohérents.
Il manque notamment :
- Lumières multiples;- Lumières de différentes températures;- Lumières colorées;- Éclairage indirect;- Occlusion ambiante;- Ombres douces et dures;- Rebonds chromatiques;- Réflexions d'environnement;- Intensité et distance;- Atténuation;- Contre-jour;- Translucidité sous contre-jour;- Adaptation à l'exposition;- Gestion des hautes lumières;- Adaptation au gamut;- Exposition et tone mapping.
Il faut également séparer la lumière de la caméra.
La peau peut avoir une réponse physiquement correcte dans la scène, puis être déformée par l'exposition, le contraste ou le traitement final de l'image.
Le moteur doit pouvoir diagnostiquer cette différence.
## 06 — Artistic Translation
C'est une dimension trop souvent oubliée.Un moteur universel ne doit pas produire une peau réaliste puis simplement appliquer un filtre anime.
Il doit pouvoir traduire la même identité chromatique dans différentes grammaires artistiques :
- Réalisme : transitions fines, variations locales et subtilité;- Semi-réalisme : volumes lisibles et richesse chromatique contrôlée;- Anime : aplats, ombres colorées, reflets graphiques;- Manga : valeurs, trames et contrastes;- Peinture : mélanges chromatiques, coups de pinceau et transitions expressives.
L'identité du personnage doit rester reconnaissable à travers ces traductions.Il faut que chaque style dispose de sa propre grammaire de traduction :
Réalisme	Anime	Peinture	Manga
Dimension : Pigmentation - Réalisme	:Diffuse et détaillée - Anime:Aplats et variations contrôlées-Peinture:	Mélanges picturaux-Manga:Trames et contrastes
Dimension : Rougeurs- Réalisme	:	Progressives - Anime:Accentuées localement-Peinture:	Brossées-Manga:Valeurs et hachures
Dimension : Microtexture- Réalisme	:	Détaillée - Anime:Sélective-Peinture:Gestuelle-Manga:Trames
Dimension : Ombres- Réalisme	: Continues - Anime:	Formes graphiques-Peinture:Mélanges-Manga:Zones de valeurs
Dimension : Reflets- Réalisme	:	Physiques - Anime:	Stylisés-Peinture:Coups de lumière-Manga:	Blancs et réserves
Dimension : Cicatrices- Réalisme	:	Relief et matière - Anime:	Simplification expressive-Peinture:	Texture picturale-Manga:Trait et contraste
Mais surtout, il faut ajouter une dimension : la traduction doit être sélective et hiérarchisée.

Un style anime sophistiqué ne représente pas nécessairement tous les pores. Il choisit les informations qui contribuent à la beauté, à la lisibilité et à l'expression du personnage.Le moteur doit donc pouvoir simplifier un phénomène sans le supprimer arbitrairement.
Par exemple, une peau avec des pores, des rougeurs, des taches et des cicatrices doit pouvoir être traduite en anime avec seulement certaines de ces caractéristiques visibles, mais sans perdre l'identité du personnage.
Il faut aussi prévoir les styles hybrides : anime réaliste, anime pictural, semi-réalisme cinématographique, cel-shading sophistiqué, illustration éditoriale et styles graphiques expérimentaux.
# 5. Les relations et interactions qui manquent
Une architecture universelle ne se juge pas uniquement à ses paramètres individuels. Elle se juge à sa capacité à combiner ces paramètres.
Voici des exemples de combinaisons que le moteur devra maîtriser :
Combinaison: Peau foncée + lumière chaude - Résultat attendu :Éclairement riche sans décoloration artificielle
Combinaison: Peau foncée + lumière froide - Résultat attendu :Ombres et reflets froids sans disparition du sous-ton
Combinaison: Peau claire + rougeurs localisées - Résultat attendu :	Rougeurs visibles sans changer tout le teint
Combinaison: Peau olive + vascularisation - Résultat attendu :Conservation du sous-ton olive
Combinaison: Peau humide + peau grasse - Résultat attendu :	Deux comportements de surface distincts
Combinaison: Vieillissement + hyperpigmentation - Résultat attendu :Rides et taches indépendantes mais coordonnées
Combinaison: Peau mouillée + cicatrices - Résultat attendu :Réflexions adaptées aux différentes surfaces
Combinaison: Transpiration + animation - Résultat attendu :Évolution temporelle des reflets et gouttelettes
Combinaison: Trois-quarts + pigmentation asymétrique - Résultat attendu :	Conservation de la distribution spatiale
Combinaison: Rotation complète + lumière mobile - Résultat attendu :Réponse cohérente des couleurs et des reliefs
Combinaison: Pigmentation × vascularisation - Risque examiné :Confusion entre coloration intrinsèque et physiologique
Combinaison: Pigmentation × cicatrice - Risque examiné :	Superposition et déformation incorrectes
Combinaison: Sous-ton × lumière colorée - Risque examiné :Perte de l'identité chromatique
Combinaison: Sous-ton × vieillissement - Risque examiné :Modification non maîtrisée de la couleur
Combinaison: Mélanine × translucence - Risque examiné :Transmission visuelle incohérente
Combinaison: Épaisseur × vascularisation - Risque examiné :	Contraste vasculaire incorrect
Combinaison: Pores × rugosité - Risque examiné :Double représentation du relief
Combinaison: Pores × résolution - Risque examiné :	Aliasing et scintillement
Combinaison: Sébum × humidité - Risque examiné :Confusion entre deux matériaux
Combinaison: Humidité × lumière - Risque examiné :	Reflets incohérents
Combinaison: Eau × cicatrice - Risque examiné :	Réflexion incorrecte sur les reliefs
Combinaison: Rides × animation - Risque examiné :Déformation et déplacement des textures
Combinaison: Expression × vascularisation - Risque examiné :Mauvaise localisation des changements
Combinaison: Déformation × pigmentation - Risque examiné :Glissement des champs
Combinaison: Cheveux × peau - Risque examiné :Ombres et occlusions
Combinaison: Vêtements × peau - Risque examiné :Contacts, pressions et zones masquées
Combinaison: Caméra × microtexture - Risque examiné :	Disparition ou scintillement des détails
Combinaison: Style × profondeur - Risque examiné :	Perte de hiérarchie visuelle
Attention : les relations ne doivent pas toutes être des dépendances obligatoires.
Il faut pouvoir activer une hyperpigmentation sans activer une vascularisation particulière, par exemple.
Le graphe doit distinguer :- Les dépendances nécessaires;- Les influences facultatives;- Les compensations;- Les incompatibilités;- Les interactions temporelles.
# 3.2 Il faut distinguer cinq types de relations
Le document en cite cinq, mais ne les définit pas assez.
Je recommande les contrats suivants :
1. Dépendance obligatoire : un phénomène nécessite une information ou une structure particulière;2. Influence facultative : deux phénomènes peuvent interagir sans dépendance;3. Compensation : une transformation peut neutraliser partiellement un effet;4. Incompatibilité : deux configurations ne peuvent pas coexister dans certaines conditions;5. Interaction temporelle : un phénomène modifie l'évolution d'un autre.
Il faut ajouter deux catégories :
6. Corrélation anatomique : deux phénomènes peuvent partager une distribution anatomique sans être causalement dépendants;7. Contrainte de conservation : certaines propriétés doivent rester cohérentes pendant une transformation.
Exemple : la pigmentation doit suivre une joue qui se déforme, mais sa quantité intrinsèque ne doit pas être arbitrairement modifiée par cette déformation.
9.3 Les relations doivent être testées dans les deux sens
C'est un angle souvent négligé.Si augmenter la rugosité modifie les reflets, c'est normal.
Mais si modifier les reflets modifie la rugosité, ce n'est pas nécessairement normal.
Il faut donc tester :
- A influence B.
- B influence A.
- A et B indépendants.
- A et B combinés avec C.
- A et B sous transformation temporelle.
- A et B sous transformation artistique.
Cela permet de détecter les dépendances accidentelles et les paramètres qui se contaminent mutuellement.
# 7. Comment démontrer que le moteur est véritablement complet ?
Je recommande de reprendre exactement la discipline de couverture que nous avons retenue pour les yeux, le nez et la bouche.
Pas de programmation supplémentaire avant d'avoir terminé la spécification.
## Phase 1 — Inventaire chromatique exhaustif
Inventorier les phénomènes qui influencent réellement l'apparence de la peau :
- Pigmentation;- Sous-tons;- Vascularisation;- Diffusion sous-cutanée;- Translucidité;- Réflexion;- Microtexture;- Vieillissement;- États physiologiques;- Marques cutanées;- Influence environnementale.
## Phase 2 — Inventaire des paramètres atomiques
Pour chaque paramètre :
1. Définition;2. Domaine de valeurs;3. Bornes minimales et maximales;4. Unité ou convention;5. Consommateur réel;6. Influence géométrique;7. Influence chromatique.
8. Influence matérielle;9. Influence temporelle;10. Interactions avec les autres paramètres.
Un paramètre sans consommateur réel doit être identifié comme incomplet.
## Phase 3 — Traçabilité du rendu
Il faut suivre chaque paramètre depuis son contrat jusqu'aux pixels.
Par exemple :
pigmentation.intensity
→ champ pigmentaire;→ masque anatomique;→ composition avec l'albédo;→ transformation artistique;→ rendu de la tête, du cou et du corps.
Il faut démontrer que le paramètre change effectivement le résultat visuel.
## Phase 4 — Matrice combinatoire
Tester les combinaisons significatives, notamment :
- Carnations × sous-tons;- Carnations × éclairages;- Pigmentation × âge;- Vascularisation × température;- Rugosité × humidité;- Pigmentation × style;- Asymétrie × rotation;- États cutanés × animation.
Il ne faut pas simplement tester quelques presets.
Il faut vérifier que les paramètres restent indépendants lorsqu'ils doivent l'être et interagissent correctement lorsqu'ils le doivent.
## Phase 5 — Validation par les rendus
Je voudrais notamment des planches de validation qui montrent :
1. Une même personne dans 20 variations d'éclairage;2. Une même identité chromatique dans plusieurs styles artistiques;3. Une collection de carnations avec différentes compositions de sous-tons;4. Une même peau avec différents états physiologiques;5. Des variations anatomiques sur le visage et le corps;6. Des rotations de tête et de corps avec conservation des champs pigmentaires;7. Des animations de transpiration, rougeurs et humidité.
Les rendus doivent être accompagnés de mesures : différences perceptuelles, conservation des sous-tons, continuité des régions, stabilité temporelle et absence d'artefacts.
# 8. Mon ordre de priorité pour Visual-Engine-OS
Je ne commencerais pas par les rides, les taches de rousseur ou les cicatrices.Je commencerais par l'architecture fondamentale qui permettra de les représenter correctement.
## 1. P0 — Universal Skin Chromatic Model
   Définir l'identité chromatique, les sous-tons, la pigmentation et les champs spatiaux.
## 2. P1 — Skin Pigmentation Grammar 
   Construire les primitives et relations de pigmentation, d'hétérogénéité et de marques cutanées.
## 3. P2 — Vascular & Subsurface Grammar  
   Séparer vascularisation, diffusion, translucence et coloration physiologique.
## 4. P3 — Skin Surface & Microtexture 
   Développer rugosité, pores, sébum, humidité, rides et cicatrices.
## 5. P4 — Unified Skin Composition Pipeline 
   Unifier tête, cou et corps sur un contrat commun de matériau et de composition.
## 6. P5 — Artistic Translation
   Assurer la traduction dans les styles réaliste, semi-réaliste, anime, manga et peinture.
## 7. P6 — Temporal Skin Engine
   Préparer les transformations temporelles, les états physiologiques et l'animation.

# 9. Une décision architecturale importante pour l'avenir
Je voudrais insister sur un point.Le moteur ne doit pas considérer la peau comme une simple couleur appliquée sur une géométrie.
Il doit considérer la peau comme un système vivant de propriétés chromatiques, optiques, anatomiques et temporelles.
Cela implique de préparer dès maintenant :
- Des champs 3D attachés à la surface anatomique;- Des coordonnées stables dans l'espace local de la peau;- Des masques et champs pigmentaires indépendants;- Des relations entre les régions anatomiques;- Des normales et profondeurs permettant les interactions lumineuses;- Des états évolutifs pour l'animation.- Une composition indépendante du moteur de rendu final.
C'est particulièrement important pour éviter qu'une rotation de tête, une déformation de joue ou une animation faciale fasse glisser les taches et les variations de pigmentation comme si elles étaient simplement peintes sur une image 2D.
La pigmentation doit suivre la surface anatomique, se déformer avec elle et conserver sa cohérence.
# Exemple de composition chromatique de peau
Composition chromatique de la peau
## Couche 1 : Identité chromatique intrinsèque
Teinte de base, luminosité, saturation, sous-tons et variations régionales.
## Couche 2 : Pigmentation et coloration locale
Rougeurs, blush, coloration des oreilles, taches, variations pigmentaires.
## Couche 3:Réponse vasculaire et sous-cutanée
Rougeurs physiologiques, transparence, diffusion sous-cutanée et coloration des tissus.
## Couche 4: Éclairage et volume
Ombres de forme, ombres portées, occlusions, lumière directe et indirecte.
## Couche 5: Réponse de surface
Reflets, brillance, douceur des transitions, rugosité et microtexture.
## Couche 6: Traduction artistique
Simplification des couleurs, contours des ombres, accentuation des rougeurs, aplats et dégradés propres au style.
