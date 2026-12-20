# RENFORCEMENT DU MOTEUR DE BOUCHE COMPLET
> **Avancement** : voir [MOUTH-ENGINE.md](MOUTH-ENGINE.md) et le statut point par point [MOUTH-ENGINE-REMAINING.md](MOUTH-ENGINE-REMAINING.md) (T1, T2, T3 en grande partie, T5 partiel ; T4, T6, T7 non faits).
## TRES IMPORTANT
Ce moteur vise l'universalité par implémentation des composant atomiques puis la composition des composants atomique en variant les valeurs des parametres,
chaqu'une de leur visibilité, la combinaison de chaqu'une d'entre elle entre elles avec des contracts claires, des contraintes flexibles, des relations entre composant atomique claire et l'exploitation de toute la chaine de construction géométrique, anatomique, artistique..Tu dois ecrire un code propre, professionnel, maintenable..Tu ne dois pas codé des fonctionnalités qui existe déja donc tu dois t'assurer qu'ils existent avant de les implémenté ou de les renforcer s'ils existent deja..Le moteur doit être traité avec toute la rigeur possible et dans une véritable chef d'oeuvre
# Ce qui reste incomplet dans la bouche
C'est ici que l'audit devient plus intéressant.
La documentation FACE-STRUCTURE-STATUS.md est relativement honnête : elle distingue déjà ce qui est terminé de ce qui reste partiel.
## A. Anatomie des lèvres : plusieurs structures manquent (À compléter)
Le moteur actuel représente les lèvres comme deux polygones.
Il possède leur épaisseur, leur plénitude, leur courbure et leur arc de Cupidon. Mais cela ne signifie pas qu'il maîtrise toute leur anatomie.
Voici les éléments à ajouter ou approfondir : le Vermillon supérieur (présent),Vermillon inférieur(présent), l'arc de cupidon (présent), Tubercule médian (présent), les Sillons des lèvres ne sont pas explicitement individualité, le Bord du vermillon n'a aucune structure indépendante, il reste a approfondir véritablement la Jonction peau / vermillon, le Philtrum gauche et droit ne sont pas encore intégré comme anatomie complète de la bouche, les colonnes philtrales sont absentes comme structure autonomes,le Relief des commissures n'a que qu'une ombre simplifié au lieu d'avoir des ombres complexe et bien explicites, les Lèvres roulées vers l'intérieur ne sont pas implémenté par le moteur, les Lèvres retroussées vers l'extérieur ne sont pas implémenté par le moteur, la Lèvre fendue n'est pas implémenté par le moteur.
Le document reconnaît notamment trois absences : lèvres roulées, dents de travers et lèvre fendue.Il faut aller plus loin que ces trois éléments.
Une bouche doit pouvoir être construite à partir de structures anatomiques indépendantes, puis composée.
Par exemple, une lèvre supérieure ne devrait pas être uniquement un polygone dont on modifie l'épaisseur. Elle devrait pouvoir posséder :
- Une région centrale;- Deux régions latérales;- Des volumes tuberculaires;- Des transitions vers les commissures;- Un bord vermillon;- Une surface interne;- Des variations de relief et de tension.Même principe pour la lèvre inférieure.Et surtout on doit varier les valeurs de ses parametres dans leurs plages et entre elles avec de la combinaison et la visibilité de chaque parametre pour créer de la richesse visuelle et cohérante..
## Morphologie et volume des lèvres
un moteur universel ne doit pas seulement savoir produire plusieurs tailles de lèvres. Il doit pouvoir produire des identités visuelles très différentes, depuis des lèvres anatomiquement détaillées jusqu'à une représentation minimaliste typique du manga.
Il faut distinguer les paramètres suivants :
Paramètre	Variations nécessaires
Paramètre	: Épaisseur supérieure - Variations nécessaires (Très fine, fine, moyenne, épaisse, très épaisse)
Paramètre	: Épaisseur inférieure	- Variations nécessaires (Très fine à extrêmement volumineuse)
Paramètre	: Rapport supérieur / inférieur - Variations nécessaires (	Supérieure dominante, équilibre, inférieure dominante)
Paramètre	: Densité volumétrique - Variations nécessaires (	Plate, légèrement volumétrique, bombée, très charnue)
Paramètre	: Largeur des lèvres - Variations nécessaires (	Étroite, moyenne, large, extrême)
Paramètre	: Hauteur du vermillon - Variations nécessaires (	Faible, moyenne, importante)
Paramètre	: Projection - Variations nécessaires (	Rentrée, neutre, projetée)
Paramètre	: Asymétrie - Variations nécessaires (	Faible à extrême)
Paramètre	: Affaissement inférieur - Variations nécessaires (	Aucun, léger, modéré, prononcé)
Paramètre	: Relief sous-labial - Variations nécessaires (	Absent, discret, bilatéral, fortement marqué)
Il faut notamment pouvoir générer des combinaisons comme :
- Lèvre supérieure très fine et lèvre inférieure volumineuse.
- Lèvre supérieure volumineuse et lèvre inférieure fine.
- Deux lèvres fines, presque plates.
- Deux lèvres épaisses avec un volume inférieur dominant.
- Lèvre inférieure légèrement affaissée.
- Lèvres asymétriques, avec un côté plus volumineux.
- Lèvres projetées vers l'avant ou au contraire rentrées.
La variation doit être perceptible sur les rendus, pas seulement enregistrée dans les paramètres.
## Commissures et ouverture de la fente labiale
Les commissures méritent leur propre système géométrique.
Paramètres à contrôler :- Courbure positive : commissures relevées;- Courbure négative : commissures abaissées;- Commissures neutres;- Commissures horizontales.
- Courbure asymétrique gauche/droite;- Commissures pincées, étirées ou relâchées;- Profondeur des plis aux extrémités.
La fente labiale doit également être indépendante de la largeur globale de la bouche.
Il faut pouvoir régler :
- Sa largeur;- Sa hauteur centrale;- Sa hauteur latérale;- Son ouverture locale;- Sa courbure;- Son épaisseur apparente;- Son irrégularité;- Sa visibilité.
Cela permettra de créer des bouches très étroites, des sourires étirés, des ouvertures triangulaires, des ouvertures en ellipse ou des ouvertures asymétriques.
### 3. Visibilité et intensité à tous les niveaux
C'est une exigence fondamentale : chaque élément ne doit pas être simplement activé ou désactivé.
Je recommande un système de visibilité à plusieurs niveaux.
Échelle de visibilité
0 % :Invisible
10–20 % :À peine perceptible
30–40 % : Très discret
50–60 % : Modérément visible
70–80 % : Clairement visible
90–100 % :Très marqué à extrême
Échelle conceptuelle de contrôle, à adapter selon le paramètre concerné.
Il faut distinguer trois notions :
1. Visibilité géométrique : présence et importance du relief.
2. Visibilité graphique : intensité du trait, du contour ou de la séparation.
3. Visibilité lumineuse : perception par les contrastes, reflets et ombres.
Chaque composant doit avoir son propre contrôle : contour supérieur, contour inférieur, vermillon, sillons, commissures, relief sous-labial, brillance, pigmentation, etc.L'intensité doit aussi être indépendante de la visibilité. Un relief peut être présent mais très subtil, ou présent et fortement accentué.
### 4. Représentation graphique des lèvres : du réalisme au manga minimaliste
Il faut intégrer plusieurs modes de représentation, sans les confondre avec la morphologie réelle.
Mode	Représentation
Mode	: Minimaliste -  Représentation :Un seul trait
Mode	: Minimaliste asymétrique -  Représentation :	Un trait long et un trait court inférieur
Mode	: Ligne de fermeture -  Représentation :	Une ligne sans contour complet des lèvres
Mode	: Contour partiel -  Représentation :	Quelques segments seulement
Mode	: Contour complet -  Représentation :	Lèvre supérieure et inférieure dessinées
Mode	: Volumétrique -  Représentation :	Relief, ombres, dégradés et reflets
Mode	: Illustratif -  Représentation :	Traits stylisés, accentuations et simplifications
Mode	: Hybride -  Représentation :	Géométrie volumétrique avec représentation graphique réduite
La règle importante : la géométrie anatomique et sa représentation graphique doivent être deux couches distinctes.
Une lèvre peut avoir un volume réel important, tout en étant représentée par un seul trait dans un style manga. Inversement, une lèvre peu volumineuse peut recevoir un contour graphique très marqué.
### 5. Reliefs sous la lèvre inférieure
Il faut ajouter une région anatomique spécifique sous la lèvre inférieure :
- Sillon mentolabial;- Relief central sous-labial;- Deux reliefs latéraux pouvant apparaître comme deux petites bosses;- Transition entre lèvre inférieure et menton;- Ombres de contact;- Variations selon la projection du menton et la contraction des muscles.
Les deux reliefs latéraux doivent pouvoir être indépendants : absents, discrets, asymétriques, arrondis ou fortement bombés.
Ils ne doivent pas être confondus avec une simple ombre peinte : le moteur doit pouvoir produire une variation géométrique et ensuite lui appliquer un traitement lumineux.
### 6. Surface, textures et matériaux des lèvres
C'est un sous-système à part entière.
#### A. Microstructure et texture
- Surface lisse;- Surface légèrement granuleuse;- Texture fine et régulière;- Texture irrégulière;- Sillons verticaux fins;- Sillons profonds;- Sillons courts ou longs;- Sillons denses ou espacés;- Reliefs et petites irrégularités;- Zones plus sèches ou plus humides.
Les sillons doivent posséder leur propre intensité, profondeur, largeur, orientation, densité et visibilité.
#### B. Finitions et matériaux (non exhaustifs a compléter)
Finition	:Naturelle - Propriétés:	Brillance modérée, texture visible
Finition	:Mate - Propriétés:	Réflexion spéculaire faible
Finition	:Satinée - Propriétés:Reflets doux et diffus
Finition	:Gloss - Propriétés:Reflets intenses et larges
Finition	:Très brillante - Propriétés:	Points lumineux concentrés
Finition	:Humide - Propriétés:	Reflets localisés et surface irrégulière
Finition	:Veloutée - Propriétés:	Réflexion douce, contraste modéré
Finition	:Métallisée / fantaisie - Propriétés:	Réflexion stylisée, effets de couleur
#### C. Pigmentation et rouges à lèvres
Le système de couleur doit permettre :
- Rose pâle, rose naturel, rose soutenu.
- Rouge clair, rouge vif, rouge profond.
- Bordeaux, grenat, prune.
- Corail, pêche, orange.
- Brun, chocolat, nude.
- Violet, bleu, noir et couleurs fantastiques.
- Dégradés entre plusieurs couleurs.
- Contours plus foncés ou plus clairs.
- Pigmentation centrale ou périphérique.
- Couleur différente entre lèvre supérieure et inférieure.
Il faut distinguer la couleur de base, la pigmentation, le matériau, la luminosité et la brillance. Modifier la brillance ne doit pas automatiquement modifier la couleur de base.
#### 7. Architecture proposée pour le moteur des lèvres (tu dois critiquer sa pertinence avant d'implémenter auquel cas tu peux choisir une autre architecture
Je recommande une architecture qui sépare les responsabilités plutôt que de multiplier les paramètres dans un seul objet.
LipSystem:Composition et contraintes globales
LipMorphologySpec:Épaisseur, largeur, densité, projection, asymétrie
LipContourSpec :Bords, commissures, courbures, fente labiale
LipVisibilitySpec :Visibilité et intensité de chaque élément
LipReliefSpec : Vermillon, tubercules, sillons, reliefs sous-labiaux
LipSurfaceSpec:Texture, microrelief, rugosité et humidité
LipMaterialSpec:Pigmentation, couleur, brillance, luminosité
LipStyleSpec : Trait manga, contour partiel, rendu détaillé, hybride
Ces contrats sont des propositions d'architecture, pas des noms de fichiers dont l'existence serait vérifiée.
### Variations combinatoires : le véritable enjeu d'un moteur universel
Tu as particulièrement raison sur ce point. Il ne suffit pas d'avoir 20 paramètres réglables. Il faut que leurs combinaisons produisent une diversité réellement visible.
Par exemple :
- Lèvres fines + commissures relevées + trait minimaliste.
- Lèvres épaisses + lèvre inférieure dominante + finition mate.
- Lèvres asymétriques + commissures abaissées + sillons visibles.
- Lèvres volumineuses + fente étroite + brillance élevée.
- Lèvres peu volumineuses + contour marqué + pigmentation sombre.
- Lèvres naturelles + relief sous-labial bilatéral + lumière latérale.
- Lèvres très détaillées anatomiquement + représentation manga minimaliste.
Il faut aussi tester des combinaisons extrêmes, des combinaisons inhabituelles et des combinaisons contradictoires en apparence, afin de vérifier que le moteur ne s'autolimite pas à quelques archétypes.
Je propose trois niveaux de génération :
1. Variation contrôlée : les paramètres restent dans des plages cohérentes.
2. Variation combinatoire : les paramètres indépendants sont recombinés pour produire de nouvelles identités.
3. Variation expérimentale : le moteur explore les limites, puis les contraintes anatomiques et visuelles détectent les résultats incohérents.
Il faudra mesurer la diversité obtenue dans les images, pas uniquement le nombre de valeurs distinctes dans les objets de configuration.
#### Une dernière exigence importante : ne pas appliquer une variation uniforme à tous les paramètres. Les lèvres doivent pouvoir avoir une épaisseur très différente entre le haut et le bas, une brillance localisée, des sillons irréguliers, une asymétrie indépendante et des contours partiellement visibles. C'est cette indépendance combinée à des relations anatomiques cohérentes qui donnera la richesse recherchée.
# B. Dents : représentation beaucoup trop simplifiée
C'est une limitation importante.Actuellement, les dents supérieures et inférieures sont essentiellement représentées par des bandes polygonales.
Le moteur ne possède pas une véritable anatomie dentaire.
Il manque notamment :
1. Incisives centrales individualisées.
2. Incisives latérales.
3. Canines.
4. Prémolaires.
5. Molaires.
6. Formes et tailles indépendantes.
7. Espacement et chevauchement.
8. Inclinaison des dents.
9. Dents manquantes.
10. Dents cassées ou irrégulières.
11. Variations de teinte et de transparence.
12. Gencive individualisée autour des dents.
Cela limite fortement les expressions où la dentition est très visible.
Un grand sourire anime, une grimace, un sourire asymétrique ou une bouche de personnage âgé ne devraient pas tous afficher une simple bande blanche.
## 4. Morphologie des dents : une grammaire à part entière
C'est probablement l'une des lacunes les plus importantes. Les dents ne doivent pas être générées comme une simple bande blanche uniforme.Le moteur doit permettre de construire des dentitions très différentes, y compris des dentitions humaines stylisées typiques de l'anime.
### A. Les grandes familles morphologiques
Famille	Caractéristiques
Famille	: Dents humaines naturelles -	Caractéristiques (	Incisives, canines, prémolaires et molaires différenciées)
Famille	: Dents carrées -	Caractéristiques (Incisives larges, angles marqués, aspect géométrique)
Famille	: Dents arrondies -	Caractéristiques (Couronnes douces, angles peu marqués)
Famille	: Dents triangulaires -	Caractéristiques (Couronnes pointues ou effilées)
Famille	: Dents de requin -	Caractéristiques (Plusieurs dents très pointues, souvent canines exagérées)
Famille	: Dents continues -	Caractéristiques (Dentition serrée, sans espaces visibles entre les dents)
Famille	: Dents espacées -	Caractéristiques (Diastèmes et espaces irréguliers ou réguliers)
Famille	: Dents irrégulières -	Caractéristiques (Inclinaisons, chevauchements, tailles et hauteurs différentes)
Famille	: Dents exagérées -	Caractéristiques (Canines démesurées, incisives dominantes, proportions caricaturales)
Il faut pouvoir également varié les valeurs de leurs parametres avec une large plage et combiner ca entre eux pour créer une veritable richesse visuellement réellement original et varié..
### B. Les paramètres indépendants de chaque dent
Chaque dent devrait posséder une géométrie et une identité propres.
Paramètres morphologiques d'une dent
Dimensions :- Hauteur de couronne;- Largeur mésio-distale;- Épaisseur / profondeur;- Longueur visible
Forme:- Carrée, ronde, triangulaire;- Pointue ou plate;- Bords droits ou arrondis;- Courbure de la couronne
Implantation:- Position sur l'arcade;- Inclinaison;- Rotation locale;- Enfoncement dans la gencive
Relations:- Espacement;- Chevauchement;- Contact avec les voisines;- Occlusion avec l'arcade opposée
Paramètres à l'échelle de la dentition:- Densité générale et nombre de dents visibles;- Largeur et profondeur des arcades;- Régularité ou irrégularité;- Continuité visuelle entre les dents;- Différence de taille entre les incisives, canines et dents postérieures;- Symétrie ou asymétrie;- Proportion de dents visibles selon l'ouverture et l'angle.
Il faut surtout éviter de confondre trois paramètres :
1. La densité anatomique : nombre et disposition des dents sur l'arcade.
2. L'espacement géométrique : distance entre deux couronnes.
3. La continuité visuelle : présence ou absence de lignes séparant les dents dans le style graphique.
Une dentition sans espace visible ne signifie pas nécessairement que les dents sont fusionnées géométriquement. Le moteur peut conserver des dents indépendantes et contrôler la manière dont leurs contours, leurs ombres et leurs séparations sont rendus.
### C. Une architecture hiérarchique pour les dentitions
Je recommande de distinguer :
- DentalArchSpec : forme globale de l'arcade supérieure ou inférieure.
- ToothSpec : géométrie d'une dent individuelle.
- ToothFamilySpec : règles morphologiques partagées par une famille de dents.
- DentalSpacingSpec : espaces, contacts et chevauchements.
- DentalStyleSpec : style graphique, continuité des contours et exagération.
- DentalOcclusionSpec : relation entre les deux arcades.
Ainsi, un profil « dents de requin » serait une combinaison de règles réutilisables, et non un générateur spécial qui dessine une bouche différente.
### 5. Les interactions entre dents, mâchoire, ouverture et expressions
Les dents ne peuvent pas être évaluées indépendamment de la cavité.
Il faut notamment vérifier :
- Que les dents supérieures restent rattachées au maxillaire;- Que les dents inférieures suivent la mandibule;- Que les dents ne traversent pas les lèvres, les gencives ou les arcades opposées de manière incohérente;- Que les canines restent visibles ou disparaissent correctement selon l'expression et l'orientation;- Que l'ouverture progressive révèle progressivement la cavité, la langue et les dents;- Que les dents ne deviennent pas de simples bandes blanches lorsque la bouche est vue de trois-quarts ou de profil.
Une expression de colère avec dents serrées, un sourire carnassier, un rire avec bouche largement ouverte et une expression de surprise ne doivent pas seulement changer la forme extérieure des lèvres : ils doivent modifier la visibilité et les relations internes de la cavité.
# C. Langue et cavité buccale sont partiellement implémenté
La langue est actuellement une ellipse.La cavité est un polygone sombre.C'est fonctionnel pour une première représentation, mais insuffisant pour une bouche expressive et riche.
Il manque :- La pointe de la langue;- Le corps de la langue;- Les bords latéraux;- Le dos de la langue;- Le sillon médian;- La courbure;- La torsion;- Les positions contre les dents et le palais;- La relation langue / mandibule;- La profondeur de la cavité;- Le palais dur et le voile du palais;- Les transitions entre gencives et cavité.Il faut également éviter que la langue ressemble systématiquement à une forme rose posée au fond de la bouche.Il faut créer dans le systeme de composition de la richesse visuelle en variant les valeurs des parametres et leur combinaison entre elles ...
## Relation anatomique entre la bouche, la mâchoire, le menton et le visage
La bouche ne doit pas être un objet simplement posé sur la tête. Elle doit être intégrée à une structure anatomique avec des dépendances réciproques.
Élément	Relations à prendre en charge
Élément	:Maxillaire supérieur - Relations à prendre en charge (Position des dents supérieures, arcade, palais, lèvre supérieure)
Élément	:Mandibule - Relations à prendre en charge (	Dents inférieures, lèvre inférieure, ouverture et fermeture)
Élément	:Menton - Relations à prendre en charge (	Projection, largeur, hauteur, plis mentonniers, déformation à l'ouverture)
Élément	:Joues - Relations à prendre en charge (	Compression, étirement, sillons nasogéniens, volume lors du sourire)
Élément	:Région péribuccale - Relations à prendre en charge (	Philtrum, commissures, plis, transitions vers les joues)
Élément	:Visage - Relations à prendre en charge (	Largeur, hauteur, profondeur, asymétrie, position de la bouche)
Il faut notamment tester ces comportements :
- Une mâchoire qui s'ouvre doit entraîner la partie inférieure de la bouche, mais pas déplacer artificiellement la lèvre supérieure.
- Le menton doit suivre la mandibule tout en conservant sa propre morphologie.
- Un sourire large doit modifier les commissures, les joues, les lèvres et les plis environnants.
- Une bouche très ouverte doit modifier la silhouette du bas du visage.
- Une mâchoire avancée, reculée ou asymétrique doit avoir des conséquences visibles sur la bouche.
- Une bouche doit rester correctement intégrée à des mentons courts, longs, larges, étroits, projetés ou reculés.
Critère d'acceptation : générer des têtes entières, pas uniquement des bouches isolées, avec différentes morphologies et différentes expressions. Vérifier que les transitions anatomiques restent cohérentes.
# Rotation sur les trois axes : X, Y et Z
Tu demandes une véritable couverture angulaire, et non une simple simulation visuelle de rotation.
Pour chaque axe, il faut pouvoir tester les angles positifs et négatifs, avec des incréments de 10°.
Matrice de rotation exigée
Chaque ligne représente une rotation indépendante, les deux autres axes restant à 0°.
### Axe X : −90° à +90°
Inclinaison verticale : haut / bas
−90, −80, −70, −60, −50, −40, −30, −20, −10, 0, +10, +20, +30, +40, +50, +60, +70, +80, +90°
### Axe Y : −90° à +90°
Orientation horizontale : gauche / droite
−90, −80, −70, −60, −50, −40, −30, −20, −10, 0, +10, +20, +30, +40, +50, +60, +70, +80, +90°..
### Axe Z : −90° à +90°
Inclinaison latérale de la tête
−90, −80, −70, −60, −50, −40, −30, −20, −10, 0, +10, +20, +30, +40, +50, +60, +70, +80, +90°..
Mais il ne suffit pas de tourner la tête. Il faut vérifier les déformations et les relations de la bouche à chaque angle.
La matrice doit combiner :
- rotation de la tête ;- ouverture de la mâchoire ;- sourire, grimace, colère, surprise, tristesse, mépris, peur, douleur ;- bouche fermée, entrouverte, largement ouverte ;- morphologies différentes ;- asymétries et déformations.
Il faut aussi vérifier les rotations composées : X+Y, X+Z, Y+Z et X+Y+Z. Les rotations indépendantes ne suffisent pas à démontrer que le système fonctionne correctement dans l'espace.
Point architectural important : une rotation de tête ne doit pas être confondue avec une rotation locale de la bouche. La bouche doit suivre le référentiel du visage, tandis que la mandibule, les lèvres, la langue et les dents conservent leurs propres transformations relatives.
## 3. Lumière et ombrage de toute la cavité buccale
C'est un point que mon précédent audit n'a pas suffisamment approfondi.
Il faut considérer la cavité buccale comme un environnement visuel complet, pas comme une surface sombre sur laquelle on dessine des dents.
Zone	Comportement visuel attendu
Zone	: Cavité profonde - Comportement visuel attendu(Ombre intérieure, profondeur et occlusion)
Zone	: Palais - Comportement visuel attendu(	Variation lumineuse et ombrage selon l'ouverture)
Zone	: Langue - Comportement visuel attendu(	Volume, humidité, reflets, ombres de contact)
Zone	: Gencives - Comportement visuel attendu(	Transition de couleur, relief et ombres)
Zone	: Dents supérieures - Comportement visuel attendu(	Lumière, ombre portée et occlusion)
Zone	: Dents inférieures - Comportement visuel attendu(	Lumière et ombres dépendant de leur position)
Zone	: Lèvres - Comportement visuel attendu(	Dégradés, relief, brillance et ombre de contact)
Zone	: Commissures - Comportement visuel attendu(	Ombres de fermeture et plis)
Zone	: Menton et mâchoire - Comportement visuel attendu(	Ombres induites par l'ouverture et la position de la mandibule)
## Il faut tester deux états distincts et leurs transitions :
- Bouche fermée : lèvres en contact, ligne de fermeture, ombre de contact, disparition de la cavité visible, cohérence des commissures.
- Bouche ouverte : profondeur intérieure, dents, langue, palais, gencives, ombres portées et occlusions.
Il faut aussi tester plusieurs conditions d'éclairage : frontal, latéral, supérieur, inférieur, contre-jour et lumière dramatique.

Un point essentiel : les ombres doivent évoluer avec la géométrie. Une cavité qui change d'ouverture sans que ses ombres et ses occlusions changent n'est pas un système de rendu suffisamment intégré.
## D. Expressions : le système est encore trop limité
C'est probablement l'un des chantiers les plus importants.
Le système possède plusieurs déformations expressives, mais il ne dispose pas encore d'une grammaire complète de la bouche.
Il faut notamment distinguer :
Famille	Variations à supporter
Famille : Sourire - Variations à implémenter (Léger, large, asymétrique, forcé, retenu)
Famille : Rire - Variations à implémenter (	Ouverture, tension, remontée des joues, exposition dentaire)
Famille : Tristesse - Variations à implémenter (	Commissures descendantes, lèvre inférieure tendue)
Famille : Colère - Variations à implémenter (	Compression, tension, dents serrées)
Famille : Mépris - Variations à implémenter (	Commissure unilatérale, asymétrie)
Famille : Surprise - Variations à implémenter (	Ouverture verticale, lèvres étirées)
Famille : Peur - Variations à implémenter (	Étirement horizontal et vertical)
Famille : Dégoût - Variations à implémenter (	Lèvre supérieure relevée, asymétrie)
Famille : Défiance - Variations à implémenter (	Compression et tension localisée)
Famille : Parole - Variations à implémenter (	Formes articulatoires distinctes)
Famille : Douleur - Variations à implémenter (	Contraction, étirement, tremblement)
Famille : Caricature - Variations à implémenter (	Exagération contrôlée de toutes ces structures)
Il existe aussi une dette technique identifiée dans FACE-STRUCTURE-STATUS.md :
Les anciens systèmes mouthFor et les nouvelles déformations structurées coexistent sans être complètement reliés.

Cela signifie que les expressions de l'ancien générateur et celles du nouveau moteur ne constituent pas encore une grammaire expressive unifiée.
## E. Liberté artistique : le générateur n'exploite pas encore suffisamment les possibilités
C'est un problème différent de l'anatomie.
Le document FACE-VARIETY.md indique que la génération aléatoire ne tire volontairement pas certains paramètres :- mouth.fit;- mouth.gums;- mouth.tongue.
Les deux derniers sont écartés parce que leur visibilité n'a pas été suffisamment démontrée dans la campagne de mesure.
La couverture de variété de la bouche passe néanmoins de 12 axes figés historiquement à 3 axes figés dans le mode wide.C'est une amélioration réelle.
Mais il faut distinguer trois niveaux :
1. Un paramètre possède une plage.
2. Le générateur explore cette plage.
3. Le résultat produit une différence artistique réellement visible et intéressante.
Le troisième niveau n'est pas démontré par le simple rapport de couverture.
Il faut notamment vérifier que le moteur peut produire des bouches réellement différentes : très charnues, extrêmement fines, larges, étroites, asymétriques, exagérées, anguleuses, douces, etc.
Pas seulement des variations de quelques pixels.
## 3. Le problème majeur : la véritable 3D de la bouche
Le projet possède un moteur head-turntable qui utilise les moteurs anatomiques existants.C'est une bonne chose : face-model.ts appelle effectivement mouthGeometry().Cependant, il faut regarder ce qui arrive ensuite.
Dans HEAD-TURNTABLE.md, la bouche est décrite comme un ensemble de bosses demi-elliptiques placées sur la surface de la tête.
Dans face-tex.ts, la cavité, les dents, la langue et les lèvres sont peintes comme des textures sur la surface frontale.
Cela permet de faire tourner une tête complète, mais ce n'est pas encore une véritable bouche volumétrique en 3D.
Les limitations sont importantes :
- Les lèvres ne possèdent pas encore un volume 3D anatomique complet;- La cavité n'est pas véritablement creusée dans la tête;- Les dents ne sont pas des objets 3D indépendants;- La langue ne possède pas une géométrie volumétrique;- Les interactions entre les lèvres et les dents ne sont pas démontrées sous toutes les perspectives;- Les déformations articulatoires ne constituent pas encore un rig 3D complet.
Le document HEAD-TURNTABLE-REMAINING.md confirme d'ailleurs plusieurs défauts visuels :
- Lèvre inférieure trop épaisse;- Sourire en croissant trop étroit;- Dents insuffisamment visibles;- Cavité peinte sur les lèvres plutôt que creusée;- Absence d'expressions sur les têtes tournantes;- Bouche fermée trop simplifiée sur les têtes générées.
C'est un point essentiel : la rotation de la tête ne prouve pas la rotation anatomiquement cohérente de tous les composants de la bouche.
Il faut construire cette capacité au niveau du moteur de bouche, pas simplement corriger les textures du turntable.
## 4. Vérification : les tests prouvent-ils réellement la qualité de la bouche ?
Pas complètement.
Les tests existants sont intéressants, mais ils vérifient surtout les relations mathématiques et géométriques.Le problème des tests actuels est qu'une bouche peut satisfaire toutes les contraintes numériques et rester visuellement médiocre.
Par exemple, les tests peuvent confirmer que :
- Les deux lèvres sont présentes;- La lèvre inférieure descend correctement;- Les dents restent dans la cavité;- Le volume est conservé.
Mais ils ne prouvent pas que la bouche ressemble à une véritable bouche, que les lèvres sont belles, que le sourire est convaincant ou que les expressions sont suffisamment variées.
C'est exactement la distinction entre fonctionnalité mathématique et fonctionnalité artistique que nous devons préserver dans Visual-Engine-OS.
# 5. Ce qu'il faut concrètement construire pour compléter le moteur
Je recommande de ne pas recommencer le moteur. Il faut conserver mouthGeometry(), MouthGeo, le schéma existant et les relations mandibulaires, puis les étendre.
Voici les chantiers que je considère nécessaires.
## T1 — Anatomie avancée des lèvres (À construire)
- Régions anatomiques indépendantes des lèvres;- Bord vermillon et transition peau/vermillon;- Sillons, tubercules et reliefs;- Philtrum et colonnes philtrales;- Lèvres roulées, retroussées et fendues;- Asymétrie locale et épaisseur variable.
## T2 — Système dentaire (À construire)
- Dents individuelles et anatomiquement différenciées;- Position, rotation, taille et inclinaison;- Espacement, chevauchement et irrégularités;- Gencives individualisées;- Dents manquantes, cassées et déformées;- Interactions avec les lèvres et la mâchoire.
## T3 — Cavité et langue (À construire)
- Langue anatomiquement décomposée;- Palais et plancher buccal;- Profondeur réelle de la cavité;- Déformations et positions articulatoires;- Occlusion cohérente avec les dents.
## T4 — Grammaire expressive (À approfondir)
- Expressions combinables;- Déformations locales et asymétriques;- Intensité et exagération contrôlées;- Corrélation bouche, joues, menton et mandibule;- Formes phonétiques et préparation au lip-sync.
## T5 — Matériaux et rendu (À approfondir)
- Pigmentation par région;- Dégradés et variations de couleur;- Humidité et brillance localisées;- Rugosité et relief;- Ombres entre les lèvres;- Occlusion et ombres de contact;- Reflets dépendant de l'éclairage.
## T6 — Géométrie volumétrique 3D (À construire)
- Lèvres avec véritable épaisseur;- Cavité creusée;- Dents et langue volumétriques;- Rotation X/Y/Z;- Vues frontales, 3/4, profil et angles extrêmes;- Déformations cohérentes avec la tête.
## T7 — Articulation et animation (À construire)
- Rotation de la mandibule autour du condyle;- Ouverture et fermeture temporelles;- Compression et étirement des lèvres;- Interpolation entre expressions;- Visèmes et synchronisation labiale.
# 6. Les planches visuelles qu'il faut produire
Je ne voudrais surtout pas que nous considérions ces tâches comme terminées simplement parce que les tests unitaires passent.
Il faut construire un véritable banc de validation visuelle.
01. Anatomie (Lèvres, philtrum, tubercules, reliefs et transitions).
02. Dentition (Chaque dent, ses variations et ses rapports).
03. Expressions (Variations naturelles, extrêmes et caricaturales).
04. Volume 3D (Front, trois-quarts, profil et rotation).
# Les planches à produire devraient comprendre :
Campagne : Anatomie - Couverture (48 morphologies)
Campagne : Variété - Couverture (	1 000 graines fixes)
Campagne : Expressions - Couverture (	20 familles et combinaisons)
Campagne : Dentition - Couverture (	100 configurations)
Campagne : Matériaux - Couverture (	Différents pigments, brillances et éclairages)
Campagne : Rotation - Couverture (	0°, 15°, 30°, 45°, 60°, 75°, 90° et angles supplémentaires)
Campagne : Intégration - Couverture (	Plusieurs visages complets)
Campagne : Régression - Couverture (	Toutes les anciennes morphologies)...
Les nombres sont des objectifs de validation proposés, pas des fonctionnalités déjà présentes.Les couvertures doivent être explicitement pris en charge.
# 6. La matrice de validation visuelle à ajouter
Il faut maintenant une campagne qui croise les systèmes plutôt que de les tester séparément.
Dimension	Cas à générer
Dimension: Morphologie faciale - Cas à générer (Menton court/long, mâchoire étroite/large, visage rond/anguleux)
Dimension: Articulation - Cas à générer (	Fermeture, ouverture faible, moyenne, maximale)
Dimension: Expressions - Cas à générer (	Sourire, rire, colère, peur, surprise, douleur, mépris, grimace)
Dimension: Rotation	X, Y, Z de −90° à +90° par pas de 10°)
Dimension: Dentition - Cas à générer (	Naturelle, carrée, requin, continue, espacée, irrégulière)
Dimension: Lumière - Cas à générer (	Frontale, latérale, supérieure, inférieure, dramatique)
Dimension: Rendu - Cas à générer (	Face entière, trois-quarts, profil et vues intermédiaires)
Il faut des rendus avec des seeds fixes et des identifiants reproductibles. Les tests doivent pouvoir détecter les régressions, les collisions, les dents qui disparaissent, les cavités qui se déforment mal et les expressions qui deviennent illisibles.
