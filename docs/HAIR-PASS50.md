# Passe 50 — `gen:sweep` (réf. 05) : fond modelé, oreille, ourlet, reflet de masse

Reste à faire : `HAIR-PASS50-REMAINING.md`. Preuves : `artefacts/hair-pass50/` (`planche-avant-apres.png`).

## Défauts visés (côte à côte avec la référence)
- La masse arrière, presque noire autour des joues et des oreilles, se lisait comme un trou.
- L'oreille flottait dans une cavité cernée d'un trait gras, sans mèche derrière elle.
- Ourlet arrière déchiqueté ; dôme sans large reflet (atlas 05 §4.4).

## Changements (famille `sweep` seulement)
| Changement | Fichier |
|---|---|
| Valeurs de la masse arrière (`BACK_STOPS`) | `back.ts` |
| Ombre du cou resserrée sur la mâchoire et le cou | `back.ts` |
| Mèches et interstices derrière joues et oreilles | `back.ts` |
| Creux adoucis, pointes plus effilées | `back.ts` |
| Trait affiné au pourtour de l'oreille | `profile.ts` |
| Reflet de masse `mass-light` des deux côtés de la raie | `paint.ts` |
| Contrôles : trou noir, mèches arrière, reflet de masse | `verify.ts` |

## Mesures (part des pixels de cheveux)
| Palier | Référence | 49 | 50 |
|---|---|---|---|
| lumière | 54,7 % | 43,9 % | 43,9 % |
| reflet | 7,0 % | 3,9 % | 3,8 % |
| ombre | 9,1 % | 20,4 % | 29,7 % |
| ombre profonde | 23,7 % | 27,9 % | 18,6 % |

Distance OKLab à la palette : médiane 0,0359 → 0,0398 (moins bon), p90 0,0758 → 0,0699 (mieux).
Lecture : le fond est passé de l'ombre profonde à l'ombre moyenne. C'est un choix de lisibilité, pas un rapprochement
chiffré de la référence : la lumière n'a pas progressé et le reflet de masse ne change pas les paliers.
