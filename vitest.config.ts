import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Les tests de rendu resvg (premier test de engine.test.ts : initialisation native + analyse des
    // polices système) dépassent le délai par défaut de 5 s quand la machine n'a qu'un cœur et que
    // vitest exécute plusieurs fichiers en parallèle. Isolé, ce test passe en quelques secondes.
    testTimeout: 30_000,
    // Cache DISQUE des modules transformés (`node_modules/.vitest-cache`, ignoré par git, invalidé par le
    // contenu des sources et des dépendances) : la transformation représentait 68 % du temps d'un petit lot
    // hair (docs/HAIR-PERF-PASS19.md). Aucune incidence sur les résultats : seules les transformations sont mémorisées.
    fsModuleCache: true,
  },
});
