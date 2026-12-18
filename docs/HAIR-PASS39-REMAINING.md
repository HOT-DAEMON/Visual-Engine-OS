# Passe 39 — ce qui reste (par composant)

## 1. Frange
- **Bout franc** : `makeLock` n'a pas de largeur de bout ; la queue minimale (0,012 H) laisse une denture régulière de petites pointes (visible sur `03`, fond rouge). À faire : option `tipW` (bout tronqué) + bord plat par groupe, puis re-mesurer les fentes.
- cv de profondeur 0,4 (obs. ~0,9) ; frange rideau (`sweep`) et ondulés non touchés.
- Peu de mèches fines isolées (« wisps ») devant le front : non mesurées.

## 2. Calotte
- Plage de gain du reflet étroite (cv 0,04-0,21 vs 0,40 obs.) : le gain dépend aussi du modelé aval.
- Un seul angle de vue mesuré (face) ; 3/4 et dos : inconnus.
- Graine 86 : reflet désaligné (défaut connu, avant la passe 38).

## 3. Rideaux et silhouette
- Balancement du bord extérieur peu visible ; « carré 7 : bord vertical ~60 % » **non chiffré** (statistique de part verticale quasi inchangée). Extraire d'autres bords lisses (pas 06, ondulée) avant d'ajuster l'amplitude.
- Pas de bord de DESSUS (épaule) ni de séparation en strates des longs.

## 4. Profondeur
- Ombre entre mèches (`castOnto`) activée mais quasi invisible sur cheveux sombres ; à mesurer sur 06/35 pour valider ses plages.
- Ombre de la frange sur la peau : 2 couches (léger palier visible) ; un dégradé continu demanderait un filtre ou 3-4 couches.

## 5. Non fait (faute de références mesurées — pas d'invention)
Familles **pixie** et **ébouriffé** ; migration des familles **hime / chignons / puff** vers `p39` ; **rotation de la tête** (3/4 : ancrage dans le repère de tête, parties « inconnu ») ; coloris au-delà de 4 × 6-9 graines ; relecture indépendante (les images ont été relues par l'auteur seul ; le « beau » n'est pas mesuré).

## 6. Vérification
`verify39` borne les descripteurs sur 120-200 graines ; pas de couche « style » mesurant le rendu pixel (pas de comparaison au rendu de référence). Suite `tests/hair-*` complète non relancée d'un seul bloc (durée > 10 min).
