# Yeux — audit des enveloppes 01 et 02 contre `TODO-EYES-SYSTEMS.md` (passe 25)

Méthode. Pour CHAQUE contrôle nommé par la spec (lignes 43 à 95), je cherche la feuille du schéma qui le porte. Une feuille est « consommée » si l'audit des paramètres (`scripts/lib/eye-param-audit.ts`, `tests/eye-pass20-audit.test.ts`) a vu le SVG changer quand on la fait varier : preuve en rendu, pas lecture du code. Corpus ≥ 4 yeux par galerie : 0 orphelin sur 278 feuilles (défaut 20). Avec un corpus de 3, 24 faux orphelins apparaissent, tous `iris.detail.*` (facettes, arc-en-ciel, fentes) : le corpus ne contient pas ces familles, sans rapport avec 01 / 02.

Légende. ✅ feuille dédiée, consommée · 🟡 approximé par une ou des feuilles voisines (JUGEMENT, précisé) · ⬜ aucune feuille. « p25 » = ajouté cette passe.

Limite de la méthode. Le relevé est fait par lecture du schéma et de l'audit : un 🟡 ou un ⬜ est un jugement sur le sens du contrôle, pas une mesure. Les rotations 3D, les expressions et la vérification ne sont pas ré-auditées ici.

## 01 — Enveloppe palpébrale

| Sous-composant | Contrôle | État | Feuille(s) / remarque |
|---|---|---|---|
| 01A Ouverture | Largeur · Hauteur · Inclinaison | ✅ | `shape.width` · `shape.height` · `shape.tiltDeg` |
| | Courbure | 🟡 | `shape.style` (12 styles discrets) + `upperFraction`, `lowerPeak` ; pas de courbure continue unique |
| | Asymétrie | 🟡 | `shape.upperFraction`, `lowerPeak`, `outerSide` |
| 01B Paupière sup. | Visibilité · Bombement | ⬜ | aucune feuille |
| | Épaisseur | ✅ | `lids.thickness` (bord libre ; anisotrope p25) |
| | Descente · Tension · Courbure | 🟡 | `shape.openness` ; `expression.kind/intensity` ; `upperFraction`, `style` |
| Paupière inf. | Gonflement | ✅ p25 | `lids.lower.bulge` |
| | Visibilité · Courbure | 🟡 | `lids.waterline` ; `shape.lowerPeak` |
| | Épaisseur | 🟡 | dérivée (0,35 × `lids.thickness`), pas de feuille propre |
| | Tension | ⬜ | |
| Bord sup. | Épaisseur · Continuité | ✅ | `lids.thickness` ; `microdetail.edge.irregularity`, `grain` |
| | Visibilité · Profil | 🟡 | `lids.thickness` ; aile `lids.wing`, `lids.liner.*` (aile, pas profil du bord) |
| | Netteté | ⬜ | |
| Bord inf. | Visibilité · Épaisseur · Transition | 🟡 | `lids.waterline` ; dérivée ; `lids.liner.lowerReach` |
| | Profil · Contraste | ⬜ | |
| Pli sup. | Profondeur · Hauteur | ✅ | `lids.crease.depth` · `lids.crease.height` |
| | Visibilité | 🟡 | profondeur / hauteur à 0 |
| | Longueur · Continuité | ⬜ | |
| Pli inf. | Visibilité · Courbure · Douceur · Segmentation | ✅ p25 | `lids.lower.crease.{visibility, curvature, softness, segments}` |
| Peau périoculaire | Visibilité · Volume · Transitions · Plis · Raccords | ⬜ | seul le bourrelet inférieur (p25) y touche, 🟡 |
| Épicanthus | Présence · Extension | ✅ | `epicanthicFold.amount` · `reach` |
| | Recouvrement | 🟡 | porté par `amount` | 
| | Courbure | ⬜ | |
| Tension des paupières | Contraction · Relâchement · Compression | 🟡 | seulement via `expression.kind/intensity` ; aucune feuille directe |
| Sillons secondaires | Densité · Irrégularité | ✅ / 🟡 | `canthusLines.count` ; `spread` (étalement, pas irrégularité stricte) |
| | Profondeur · Longueur | 🟡 | `canthusLines.inner/outer` (force : longueur et opacité liées) |

## 02 — Canthi et raccords

| Sous-composant | Contrôle | État | Feuille(s) / remarque |
|---|---|---|---|
| 02A Canthus interne | Forme | ✅ | `canthi.inner.roundness` |
| | Angle · Visibilité | 🟡 | `shape.tiltDeg` ; `canthi.inner.caruncle` |
| | Position · Profondeur | ⬜ | position imposée par `shape.width` / `tiltDeg` |
| 02B Canthus externe | Forme | ✅ | `canthi.outer.roundness` |
| | Position · Orientation | 🟡 | `shape.outerSide` ; `shape.tiltDeg`, `lids.wing` |
| | Visibilité · Tension | ⬜ | |
| 02C Caroncule | Volume · Coloration | ✅ | `canthi.inner.caruncle` · `canthi.inner.color` |
| | Relief | ⬜ | |
| 02D Plica semilunaris | Présence · Courbure · Extension | ✅ p25 | `canthi.inner.plica.{amount, curvature, reach}` ; absente du code avant (la mention « plica » de `EYES-REMAINING.md` était inexacte) |
| 02E Raccord paupière-joue | Transition · Volume · Pli · Ombre · Visibilité | ⬜ | `canthusLines.inner` (pli naso-jugal) et `lids.lower.*` (p25) y touchent, 🟡 |
| 02F Raccord paupière-sourcil | Distance · Volume | ✅ | `eyebrow.gap` · `eyebrow.thickness` |
| | Séparation · Visibilité | 🟡 | `eyebrow.gap`, `pinch` ; `eyebrow: null` |
| 02G Bord lacrymal | Humidité apparente | ✅ | `microdetail.tearFilm.wetness`, `meniscus` |
| | Reflets | ✅ | schéma `highlights` (hors 01 / 02) |
| | Relief · Visibilité | ⬜ / 🟡 | |

## Bilan

- Contrôles qui n'avaient AUCUN équivalent et en ont un (p25) : plica (3), paupière inférieure (gonflement, pli ×4), projection cornéenne (03G, hors 01 / 02).
- Encore ⬜ (à créer, chacun doit être branché au rendu ET prouvé en pixels, jamais un paramètre décoratif) : bombement et visibilité de la paupière supérieure ; tension de la paupière inférieure ; netteté du bord supérieur ; profil et contraste du bord inférieur ; longueur et continuité du pli supérieur ; enveloppe périoculaire (volume, transitions, raccords) ; courbure de l'épicanthus ; position et profondeur du canthus interne ; visibilité et tension du canthus externe ; relief de la caroncule ; raccord paupière-joue ; relief du bord lacrymal.
- Les contrôles « tension / contraction / relâchement / compression » ne se règlent aujourd'hui que par l'expression : si la spec veut des feuilles directes pour le volet émotions, c'est un chantier d'enveloppe (touche la géométrie partagée par tous les yeux), à traiter avec `regress` sous la main.
- Constat à vérifier : ce relevé ne refute ni n'applique ligne à ligne chaque phrase de la spec ; il dit pour chaque contrôle s'il existe une feuille et si elle agit.
