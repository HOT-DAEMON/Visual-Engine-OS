# Moteur capillaire — vitesse des tests hair, passe 19

Demande : sous-ensemble hair « trop long (10 min) », caches très agressifs, **aucune fonctionnalité ni micro-composant retiré**.
Machine de mesure : 2 cœurs. Toutes les mesures ci-dessous sont des mesures, pas des estimations ; ce qui n'est pas mesuré proprement est dit.

## 1. Ce qui a été fait
| Levier | Détail | Effet mesuré |
|---|---|---|
| **Cache disque des transformations vitest** (`vitest.config.ts` : `fsModuleCache: true`) | les modules TypeScript transformés sont mémorisés dans `node_modules/.vitest-cache` (ignoré par git, invalidé par le contenu des sources et dépendances). Aucune incidence sur les résultats | **−54 %** sur un petit lot hair (la transformation y pesait 68 % du temps) |
| **Mémoïsation de la structure** (`buildStructure`, `WeakMap`) | un profil immuable → une seule construction par processus | ≤ 46 ms par profil, 0 ms ensuite ; les 14 profils en ≈ 0,3 s |
| **Registre explicite** (`HAIR-REPR-INIT.md`) | supprime l'import accidentel des profils (≈ 2,2 Mo) hors des environnements qui en ont besoin | bundle de `src/index.ts` sans profils (testé) |

## 2. Mesure de la sous-suite complète
| Run | Fichiers | Tests | Durée murale | Remarque |
|---|---|---|---|---|
| A (début de passe, 2 cœurs) | 77 | 1 525 verts | **458 s** | somme des durées de fichiers 399 s |
| B (fin de passe, `vitest run tests/hair`) | 74 | 1 477 verts | **541 s** | **non comparable** : sélection de fichiers différente, et la machine exécutait en même temps mes profils et sondes |

**Conclusion honnête : aucune amélioration de la sous-suite complète n'est démontrée par cette passe.** Le gain de −54 % vaut pour un petit lot ; la suite complète n'a pas été remesurée sur une machine au repos.
Les trois nouveaux fichiers de tests coûtent 2,3 s au total.

## 3. Où va le temps (profil, un sujet « bun » graine 9000)
45 tests dépassent 2 s et totalisent 209 s sur 399 s. Le plus lent (`hair-volume`, contrôles 3D, 19,6 s) est dominé par `HeadRenders` (moteur `head-turntable`) :
| Étape | Durée |
|---|---|
| construction du sujet | 0,57 s |
| couche géométrie (`headGeometry`) | 17,3 s |
| couche anatomie | 2,6 s |
| couche style | 4,8 s |
Profil CPU de ces 28 s : rastérisation 12 %, ramasse-miettes 9 %, `sectionAt` 8,7 % (+ 5,5 % d'enveloppe `__name` propre à tsx), peinture 8 %, resvg (appel natif) 4–7 %.
Les rendus **sont déjà mémoïsés par instance** (`HeadRenders.cache`) ; `sectionAt` utilise déjà une table précalculée par spécification. Le coût restant est du **rendu réel**, pas de la transformation.

## 4. Ce qui reste (non fait, par ordre d'espérance de gain)
1. **Mémoïsation sur disque des rendus `renderHead`**, clé = empreinte(spécification + arguments + sources de `src/head-turntable/**`) : un second run (ou un autre fichier de test avec le même sujet) ne rendrait rien.
   Risque : une clé incomplète sert une image périmée ; il faut un test qui compare un rendu mémoïsé et un rendu frais.
2. **Partage des rendus entre fichiers de test** (même sujet « graine 9000 » rendu par plusieurs fichiers dans des processus séparés) : exige 1., ou un processus unique (`isolate: false`) — non essayé, risque d'état partagé.
3. **Réduire la résolution de rendu des tests de contrôle** (`heightPx = 520`, `ss = 2`) : change ce qui est mesuré ; à n'envisager qu'avec une étude d'équivalence des contrôles.
4. Les 2 cœurs plafonnent le parallélisme : sur une machine à plus de cœurs, vitest répartit déjà les fichiers.

## 5. Reproduire
```
npx vitest run tests/hair --reporter=json --outputFile=/tmp/run.json   # puis somme des (endTime − startTime)
node --cpu-prof --import tsx <script>                                    # profil d'un sujet isolé
```
