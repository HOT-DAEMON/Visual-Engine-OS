# Vérification de rendu PAR PIXELS des familles générées (passe 26)

Généralise `verify-render-braid.ts` (passe 25, tresse seulement). **Complète, ne remplace pas** `repr/render-verify.ts` (`HAIR-RENDER-VERIFY.md`, passe 15 : contrôle le *tracé* restitué, en coordonnées) : ici on contrôle l'**image rendue** par le moteur complet, visage compris. Code : `scripts/hair-grammar/lib-render-verify.ts` (mesures + seuils), CLI `verify-render.ts`.
`npx tsx scripts/hair-grammar/verify-render.ts <puff|twin|braid|all> [graines=1..24] [visage=321] [largeur=700] [dossier-png]` ; `TIP=#hex` rend en dégradé. Code de sortie 1 si défaut.

Chaque graine est rendue **deux fois** sur le même visage (coiffure / crâne nu) ; masque = pixels qui diffèrent. Repères = ceux du moteur (menton projeté) : **indépendant de la couleur de peau** (la première version lisait la peau et échouait sur les peaux pâles). Les visages aléatoires tirent aussi un `look`, une `appearance` et des reflets : ils sont **neutralisés** (couleur unie), sinon on jugerait le tirage du visage.

| Famille de contrôles | Contrôle | Seuil |
|---|---|---|
| **Géométrie** | trous (fond enclos) | ≤ max(3 px ; part × surface) — puff 0,2 % (boucles ouvertes), twin/braid 0,03 % |
| | composantes ; emprise | ≤ 3 (puff) / 4 ; ≤ 3,2 × la largeur de peau |
| **Anatomie** | rien sur le centre du visage (yeux → bouche) | ≤ 1 % |
| | sommet couvert (colonnes centrales) | ≥ 70 % (puff, braid) |
| | tresses sous le menton | ≥ 0,15 H (braid) |
| | symétrie de la masse | asymétrie ≤ 0,45 (puff), 0,4 (twin) ; libre pour la tresse (lean) |
| **Style** | blanc (> 215) | ≤ 0,5 % (max mesuré 0,33 % sur 4 visages × 24 graines) |
| | niveaux de luminance ; contraste | ≥ 6 ; σ ≥ 8 |
| | **accord de teinte** (écart-type circulaire) | ≤ 14° en couleur unie ; levé en dégradé |

Seuils fixés **après mesure** (graines 1-24 × visages 321, 7, 900, 55). Résultat : **72/72 par visage (288/288)**, ; dégradé or : 24/24 (graines 1-8 × 3 familles).
Ce que la vérification a déjà trouvé : encre de dégradé non définie (`HAIR-COLOR-RENDER.md`) ; seuil de « blanc » trop serré (0,3 %) ; détecteur de peau fragile.
Limites : pas de contrôle de **symétrie 3/4** ni d'épaisseur de trait vs visage ; le « style » est un accord de luminance/teinte, pas un jugement de gout ; les trous sont comptés, pas localisés par composant.

## `bob` (passe 31)
Seuils mesurés sur les graines 1-40 (visage 321) puis contrôlés sur 1-12 (visage 900) : `maxComps 4` (sourcils comptés, comme `sleek`), `maxAsym 0,2` (mesuré ≤ 0,113), `minCrown 0,9`, `maxWidthRatio 2,2` (≤ 1,70), `maxHoleShare 0,001`, `maxAcc 0,9` (≤ 0,76), `maxWhite 1 %` (≤ 0,4 %). Détail : `HAIR-BOB-FAMILY.md` § 4.
