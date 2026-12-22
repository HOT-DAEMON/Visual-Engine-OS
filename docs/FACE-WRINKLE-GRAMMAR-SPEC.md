# Grammaire universelle des rides périoculaires et glabellaires

> Statut : spécification fonctionnelle et géométrique. Ce document n'affirme pas que ces grammaires sont déjà implémentées.
> Cible : système facial universel de Visual-Engine-OS, intégré à l'anatomie de la tête et au pipeline de personnage.

## 1. Objectif

Créer une grammaire de composition réutilisable pour les rides et plis d'expression autour des yeux et à la racine du nez.

Les rides ne doivent pas être des traits décoratifs indépendants. Elles doivent être des structures de peau dont la forme dépend :
- de l'anatomie locale ;
- de l'âge apparent ;
- de la morphologie ;
- des tensions musculaires ;
- de l'expression ;
- de l'orientation de la tête ;
- de la lumière ;
- du niveau de stylisation ;
- de la résolution et du LOD.

Les deux régions prioritaires sont :

1. **Région latérale périoculaire** : espace entre le canthus externe et la tempe, en direction de la région pré-auriculaire et de l'oreille. Comprend les rides en éventail, plis latéraux, sillons, rides courtes et longues, rides dynamiques et plis de relâchement.
2. **Région glabellaire** : espace entre les deux sourcils et au-dessus de la racine du nez. Comprend les rides du lion verticales, obliques, centrales, multiples, courtes, longues, ramifiées, asymétriques et les plis transversaux associés.

Ces grammaires doivent partager un socle commun de primitives, de relations et de règles de rendu, mais garder des contraintes anatomiques propres à chaque région.

## 2. Distinction des phénomènes

Ne pas confondre :

- pli dynamique : apparaît ou s'accentue sous contraction ;
- ride statique : reste visible au repos ;
- sillon : dépression de surface avec ombre et transition ;
- pli de compression : peau comprimée entre deux zones ;
- ligne de texture : variation superficielle sans sillon profond ;
- cassure de volume : changement de forme plus large ;
- pli de relâchement : conséquence d'une perte de tension ;
- marque pigmentaire : variation de couleur, sans relief obligatoire.

Un même individu peut combiner plusieurs catégories. Le moteur doit permettre leur superposition contrôlée.

## 3. Grammaire commune des rides

### 3.1 Atome de ride

Chaque ride doit être décrite par un objet canonique contenant au minimum :

- identifiant stable et seed ;
- région anatomique et sous-région ;
- points d'ancrage ;
- trajectoire centrale ;
- courbe et nombre de segments ;
- longueur ;
- profondeur apparente ;
- largeur ;
- profil transversal ;
- contraste d'ombre ;
- liseré de lumière ;
- opacité et visibilité ;
- irrégularité ;
- continuité ;
- ramifications ;
- terminaisons ;
- orientation ;
- courbure ;
- asymétrie ;
- état statique/dynamique ;
- réponse à l'expression ;
- réponse à la pose ;
- réponse au LOD ;
- matériau et teinte ;
- priorité de profondeur et règles d'occlusion.

Ces paramètres doivent être dimensionnés dans un repère anatomique local, puis convertis vers le repère monde et les pixels.

### 3.2 Morphologie d'une ride

La grammaire doit composer les variations suivantes sans multiplier les générateurs spécialisés :

- droite, courbe, arquée, ondulée, brisée ;
- courte, moyenne, longue ;
- fine, moyenne, large ;
- superficielle, modérée, profonde ;
- continue, segmentée, interrompue ;
- régulière, irrégulière ;
- parallèle, divergente, convergente ;
- simple, ramifiée, bifurquée ;
- effilée aux deux extrémités, effilée à une extrémité, blunt ;
- isolée, en groupe, en faisceau ;
- symétrique, asymétrique ;
- statique, dynamique, mixte.

La variation ne doit pas être uniquement aléatoire. Les relations anatomiques et la cohérence d'ensemble doivent contraindre les combinaisons.

### 3.3 Profil de surface

Une ride ne doit pas être seulement une ligne sombre.

Elle doit pouvoir être composée de :
- dépression centrale ;
- ombre du versant ;
- crête cutanée adjacente ;
- liseré de lumière ;
- transition diffuse ;
- texture et irrégularité ;
- pigmentation éventuelle.

Le profil doit pouvoir être simplifié en rendu anime ou manga, sans imposer une représentation réaliste à tous les styles.

### 3.4 Composition en groupes

Un groupe de rides comprend :
- une ride dominante ;
- des rides secondaires ;
- des ramifications ;
- des segments courts ;
- des lignes de transition ;
- des zones de peau sans ride.

Les groupes doivent posséder une silhouette et une hiérarchie visuelle. L'espace négatif entre les rides est aussi important que les traits eux-mêmes.

## 4. Grammaire latérale périoculaire : canthus externe → tempe → oreille

### 4.1 Repères anatomiques

Le système doit définir des repères paramétriques :
- canthus externe ;
- bord latéral de l'orbite ;
- région temporale antérieure ;
- région temporale latérale ;
- zone pré-auriculaire ;
- repères de l'oreille ;
- pommette et limite malaire ;
- axe local de l'œil ;
- surface du crâne.

La région doit suivre la surface de la tête. Une simple translation 2D des rides ne suffit pas pour une tête tournée.

La zone ne doit pas être traitée comme une bande rectangulaire fixe. Sa largeur, son inclinaison, sa profondeur et sa visibilité dépendent du crâne et de la pose.

### 4.2 Familles morphologiques à composer

La grammaire doit couvrir, au minimum :

1. éventail classique à 2–3 lignes dominantes ;
2. éventail fin à nombreuses lignes courtes ;
3. éventail large à lignes longues ;
4. éventail asymétrique ;
5. éventail compact proche du canthus ;
6. éventail étendu vers la tempe ;
7. rides supérieures ascendantes ;
8. rides inférieures descendantes ;
9. rides presque horizontales ;
10. rides obliques divergentes ;
11. rides croisées ou irrégulières ;
12. plis latéraux profonds ;
13. rides fines de surface ;
14. plis de relâchement ;
15. rides statiques visibles au repos ;
16. rides dynamiques accentuées au sourire ;
17. plis liés au plissement de l'œil ;
18. motifs mixtes avec peau lisse entre les traits.

Cette liste définit des configurations de la grammaire, pas 18 générateurs séparés.

### 4.3 Relations et limites

- Les origines doivent être liées à la zone du canthus externe et aux tissus latéraux, sans toutes converger sur un seul pixel.
- Les lignes doivent se répartir dans un éventail contrôlé.
- Les trajectoires peuvent s'étendre vers la tempe, mais ne doivent pas traverser arbitrairement les cheveux ou l'oreille.
- Les rides inférieures doivent tenir compte de la pommette.
- Les rides supérieures doivent tenir compte de l'arcade et de la tempe.
- Les plis doivent suivre la surface locale et se raccourcir/projeter avec la rotation de tête.
- Les rides dynamiques doivent être liées à l'expression (sourire, plissement, fermeture), tandis que les rides statiques restent présentes au repos.
- La densité ne doit pas augmenter sans limite : préserver des espaces négatifs et une hiérarchie dominante/secondaire.

### 4.4 Vieillissement

Le vieillissement ne doit pas être un multiplicateur global de rides. Il doit composer :
- apparition progressive de rides statiques ;
- augmentation possible de profondeur et de contraste ;
- variation de longueur et de densité ;
- irrégularité ;
- changement de tension cutanée ;
- plis de relâchement ;
- asymétrie individuelle ;
- coexistence de régions peu ridées et de régions fortement marquées.

L'âge apparent n'est pas une fonction déterministe unique. Le moteur doit permettre une variation morphologique et individuelle, sans imposer une caricature uniforme.

## 5. Grammaire glabellaire : rides du lion entre les sourcils et au-dessus du nez

### 5.1 Repères

- tête des deux sourcils ;
- espace inter-sourcilier ;
- glabelle ;
- racine du nez ;
- dorsum nasal supérieur ;
- arcade sourcilière médiale ;
- axes de contraction locaux.

La grammaire doit être ancrée à la peau et aux mouvements de la région glabellaire, pas aux seuls traits graphiques des sourcils.

### 5.2 Familles à composer

Au minimum :

1. une ride verticale centrale ;
2. deux rides verticales parallèles ;
3. deux rides verticales divergentes ;
4. rides verticales asymétriques ;
5. ride centrale courte ;
6. rides longues remontant entre les sourcils ;
7. rides descendantes vers la racine du nez ;
8. rides obliques médiales ;
9. rides en V ;
10. rides en Y ou bifurquées ;
11. rides multiples fines ;
12. plis profonds dominants avec secondaires fins ;
13. rides discontinues ;
14. sillons glabellaires larges ;
15. plis transversaux supérieurs ;
16. combinaisons verticales et transversales ;
17. reliefs de compression entre les sourcils ;
18. variantes stylisées manga/anime à traits minimaux.

Les familles sont des compositions paramétriques. Chaque motif doit pouvoir être déformé et combiné dans les limites de la grammaire.

### 5.3 Réponse à l'expression

Les rides glabellaires doivent réagir notamment à :
- colère ;
- concentration ;
- suspicion ;
- douleur ;
- effort ;
- tristesse dans certaines configurations ;
- neutralité ;
- relâchement.

Il faut distinguer contraction active et vieillissement statique. Une personne jeune peut produire un pli dynamique profond sans présenter une ride statique permanente.

Les sourcils et les rides doivent partager des contraintes de mouvement, mais ne doivent pas être fusionnés en un seul composant.

### 5.4 Invariants

- les rides ne doivent pas être ancrées aux positions arbitraires des pixels ;
- leur base doit suivre la glabelle et la racine du nez ;
- elles ne doivent pas couper les sourcils de façon incohérente ;
- elles ne doivent pas traverser le nez ;
- les branches doivent rejoindre leur ride mère de manière continue ;
- les plis doivent se comprimer ou s'étendre avec l'expression ;
- les transitions expression → neutre doivent être continues ;
- la pose de tête doit transformer leur surface et leur visibilité.

## 6. Variation et plage perceptuelle

Pour chaque paramètre des deux grammaires, mesurer séparément :
- domaine déclaré ;
- domaine généré ;
- domaine géométrique ;
- domaine perceptuellement visible ;
- domaine visible à chaque résolution ;
- domaine encore lisible après pose et occlusion.

Grille minimale :
- longueur : 0, 10, 25, 50, 75, 90, 100 % de la portée locale ;
- largeur : valeurs extrêmes et seuils en pixels ;
- profondeur : absence, légère, moyenne, forte, extrême ;
- densité : sparse, moyenne, dense, très dense ;
- spread : parallèle à très divergent ;
- courbure : droite à fortement arquée ;
- visibilité : 0 à 1 ;
- asymétrie : nulle à forte ;
- contraste : subtil à très marqué.

Ces catégories doivent être matérialisées par des mesures, pas par des adjectifs seulement.

## 7. Styles et rendu

Les rides doivent fonctionner avec :
- trait manga minimal ;
- cel shading ;
- anime détaillé ;
- rendu peint ;
- rendu semi-réaliste ;
- peau réaliste ;
- stylisation caricaturale.

Le style doit sélectionner la représentation, pas supprimer la grammaire.

Représentations possibles :
- ligne simple ;
- double ligne ;
- ombre + liseré ;
- sillon en dégradé ;
- surface déformée ;
- combinaison de traits et de volume.

Les effets ne doivent pas tous être activés simultanément. La grammaire doit sélectionner une composition cohérente selon le style et la résolution.

## 8. LOD et visibilité

À tester à 16, 24, 32, 48, 64, 96, 128 et 256 px de largeur de tête, puis aux dimensions réelles de sortie du personnage.

À petite résolution :
- conserver la silhouette du groupe ;
- fusionner les micro-rides de façon contrôlée ;
- préserver les rides dominantes ;
- éviter le bruit et les lignes qui scintillent ;
- ne pas faire disparaître toute l'identité du vieillissement d'un coup.

La suppression LOD doit être progressive et stable, avec hystérésis ou seuils déterministes si nécessaire pour l'animation.

## 9. Pipeline et intégration

La grammaire doit être intégrée au pipeline de visage/personnage existant, sans être dessinée comme une couche indépendante non informée de la pose.

Contrat attendu :
1. résoudre les repères anatomiques ;
2. construire les zones de surface ;
3. résoudre l'âge apparent et l'état expressif ;
4. composer les groupes de rides ;
5. projeter sur la surface de tête ;
6. appliquer pose et transformations ;
7. calculer masques, profondeur et occlusions ;
8. résoudre lumière et matériau ;
9. appliquer LOD selon pixels finaux ;
10. dessiner dans l'ordre de couches approprié.

L'audit doit d'abord établir le point d'intégration réel du dépôt. Si aucun pipeline de personnage complet n'existe, documenter explicitement le contrat d'intégration manquant.

## 10. Tests et planches obligatoires

### Région latérale
- visage jeune sans ride statique ;
- jeune avec plis dynamiques au sourire ;
- âge intermédiaire, rides fines ;
- âge avancé, rides longues et profondes ;
- asymétrie marquée ;
- éventail compact ;
- éventail étendu vers la tempe ;
- trois-quarts et profil ;
- oreille partiellement visible ;
- cheveux recouvrant partiellement la région.

### Glabelle
- neutre sans ride statique ;
- contraction avec ride dynamique ;
- ride centrale unique ;
- double ride ;
- rides asymétriques ;
- motif en V/Y ;
- rides profondes et fines combinées ;
- expression forte ;
- tête inclinée et tournée ;
- variations de résolution.

Chaque planche doit montrer les paramètres utilisés et les sorties PNG/SVG. Toute planche doit être reproductible par script.

## 11. Critères d'acceptation

- les deux régions possèdent une grammaire commune et des contraintes locales ;
- les familles sont obtenues par composition, pas par générateurs indépendants ;
- les variations sont visibles et mesurées ;
- les rides dynamiques et statiques sont distinguées ;
- les rides suivent la surface du crâne ;
- elles réagissent aux expressions ;
- elles respectent les occlusions ;
- elles sont cohérentes aux différentes résolutions ;
- elles fonctionnent dans le pipeline réel du personnage ;
- les paramètres possèdent une traçabilité complète ;
- les preuves de rendu sont conservées.

## 12. Relation avec les capacités existantes

Le schéma courant `src/schema/eye-microdetail.ts` contient déjà `microdetail.canthusLines` :
- `outer` : force des ridules externes ;
- `count` : 1 à 6 ;
- `spread` : ouverture de l'éventail ;
- `inner` : force des plis internes.

Il contient également `skinRelief.lines`, documenté comme des ridules fines le long de la paupière supérieure et sous la paupière inférieure.

Le schéma `src/schema/eye-periocular.ts` décrit l'orbite, la joue et les transitions périoculaires.

Ces mécanismes doivent être audités et réutilisés lorsqu'ils correspondent réellement à la géométrie attendue. Ils ne prouvent pas que la grammaire latérale complète ni la grammaire glabellaire soient déjà disponibles.

La grammaire nouvelle doit éviter les doublons : avant toute implémentation, comparer les atomes existants, leurs consommateurs, leur visibilité et leurs coordonnées.
