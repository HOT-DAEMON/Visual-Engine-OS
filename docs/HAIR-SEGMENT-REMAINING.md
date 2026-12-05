# Passe 21 — ce qui reste à faire, par composant

Complète `HAIR-SEGMENT.md`. Rien ici n'est un oubli silencieux. Les manques de `HAIR-PASS20-REMAINING.md` et `HAIR-EXTRACTION-REMAINING.md` non cités ici sont **inchangés**.

## Images refusées (raison mesurée, voir `HAIR-SEGMENT.md`)

| Image | Refus | Ce qui la débloquerait |
|---|---|---|
| 32 | visage 3/4 (cheveux clairs sur rose : le fond, lui, serait désormais segmentable) | rotation 2D des masses (`ROTATION-STEP-04-HAIR-2D.md`) sur une extraction 3/4 |
| 33 | 3/4 + chevelure coupée par le cadre | idem + extrapolation marquée « déduit » |
| 13 | cheveux coupés (gauche, haut) ; peau bleue de teinte voisine des cheveux | cadrage complet, ou hauteur extrapolée et marquée « déduit » |
| 55 | cheveux coupés par le cadre, longues mèches sur le buste | idem ; séparation mèches / vêtement rayé |

## Par composant

| Composant | Manque | Piste |
|---|---|---|
| Segmentation — graines | polygones de graines lus à la main sur grille (± 5 px) ; un nouveau fond = nouvelles graines | segmentation interactive (clic) ou modèle open source de segmentation, avec cet extracteur comme contrôle |
| Segmentation — classe « autre » | n'existe que pour un bijou (41) ; sans graine, les accessoires tombent dans cheveux ou fond | graines « accessoire » systématiques |
| 16 — couronne et bord gauche | coupés par l'image : hauteur et largeur réelles inconnues (représentation sans `jawBacking`) | extrapoler et marquer « déduit » dans `structure/`, jamais « mesuré » |
| 16 — teinte du moteur | `deriveShadow` pousse l'ombre vers le rouge : blond → saumon (pré-existant, aussi sur 43) | modèle d'ombre à teinte conservée pour les blonds ; non touché ici (moteur partagé) |
| 16 — palette observée | non recolorable ; sourcils suivent `hair.color` (utiliser une couleur sombre type `#2a1a10`) | séparer albédo / éclairage pour recolorer une palette bi-tonale |
| 41 — bas des tresses | **tronquées** à y = 480 (col noir de même teinte que les cheveux) ; bas taillé en dents de scie, ce n'est pas la forme réelle | segmentation à 2 niveaux (cheveux / vêtement noir) par texture, ou `not_hair` dessiné au contour du col |
| 41 — espace derrière les joues | fond du moteur visible entre mèches et joues quand le visage du moteur est plus étroit que celui de la référence ; `jawBacking` essayé et **retiré** (bande noire dure) | anneau de fond plus étroit que le visage de référence, ou mèches de remplissage extraites |
| 41 — mèche pendante | bord vertical à < 1 px près : tolérance `straightEdgeMax` = 0,27 propre à la représentation | mesure de rectitude par pente locale plutôt que par pixels alignés |
| `trace-bands.py` | `masked_blur` / `edge_sigma` / `trace_ignore_face` sont opt-in ; les 4 références antérieures gardent le rééchantillonnage historique et leur liseré éventuel (non mesuré) | basculer les anciennes cellules et comparer avant / après |
| Pose | lacet 0° seulement ; pas de tangage ni de roulis (inchangé) | `ROTATION-STEP-04` |
| Vérification | bornes calibrées sur leur propre extraction (garde-fou de dérive, pas preuve de beauté) ; le test de rendu de 41 relâche une borne | bornes universelles sur l'ensemble des références |
| Tests | seul `tests/hair-refs-front.test.ts` rejoué (36 tests) ; suite complète non rejouée (> 10 min) | cache de rendu disque (`HAIR-PERF-PASS19.md`) |
| Moteur principal | pas de génération procédurale de ces coupes : restitution fidèle seulement | adaptateur `structure → LockSpec` (passe 19) |

## Sécurité

Un jeton GitHub a été collé en clair dans la conversation. Il n'a été écrit dans aucun fichier, commit ou mémoire ; il sert seulement à l'authentification du push. À révoquer après la session.
