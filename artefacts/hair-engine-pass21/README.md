# Passe 21 — extraction par segmentation de teinte (références 16 et 41)

Doc : `docs/HAIR-SEGMENT.md` (+ `-REMAINING.md`). Régénérer : `python3 scripts/hair-grammar/artefacts-pass21.py`.

| Fichier | Contenu |
|---|---|
| `h16-planche-extraction.png`, `h41-planche-extraction.png` | référence · masque QA · gris d'extraction · **tête entière** restituée (palette observée) |
| `h16-trois-visages.png`, `h41-trois-visages.png` | 3 graines de visage (321, 1000, 42) : coiffure posée sur des têtes différentes |
| `h16-detail-bord-x2.4.png`, `h41-detail-bord-x2.4.png` | détail du bord ×2,4 (liseré crème et escalier de pixels corrigés) |
| `h16-palette-moteur-vs-observee.png`, `h41-…` | rampe du moteur (recolorable) contre palette observée (fidèle) |
| `h16-tete-entiere.png`, `h41-tete-entiere.png` | rendu 1000 px de la tête entière, graine 321 |
| `verification-GAS.txt` | vérification géométrie / anatomie / style, 4 graines × 2 références |

Entrées / sorties intermédiaires : `references/hair/extracted/` (`-prep`, `-alpha`, `-gray`, `-qa`, `-palette.json`).
Limites visibles sur les images : couronne 16 coupée par la source ; bas des tresses 41 tronqué en dents de scie ; fond du moteur visible entre mèches et joues (41).
