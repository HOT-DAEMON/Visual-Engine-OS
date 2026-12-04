import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';

/**
 * Inventaire du registre des représentations capillaires après chargement explicite (docs/HAIR-REPR-INIT.md) : à lancer dans chaque environnement réel (script de génération, CI) pour vérifier ce qui est chargé.
 * Usage : npx tsx scripts/hair-grammar/registry-inventory.ts   (code de sortie 1 si l'inventaire est incomplet)
 */
const inv = ensureBuiltinRepresentations();
const pad = (s: string | number, n: number): string => String(s).padEnd(n);
console.log(`${pad('id', 28)}${pad('vue', 15)}${pad('couches', 15)}${pad('rubans', 8)}${pad('pleins', 8)}${pad('bandes', 8)}source`);
for (const l of inv.loaded) console.log(`${pad(l.id, 28)}${pad(l.pose, 15)}${pad(l.layers.join('+'), 15)}${pad(l.hairRibbons, 8)}${pad(l.hairSolids, 8)}${pad(l.bands, 8)}${l.provenance}`);
console.log(`\n${inv.loaded.length} chargées, ${inv.missing.length} manquantes${inv.hostDeclared.length ? `, déclarées par l'hôte : ${inv.hostDeclared.join(', ')}` : ''}`);
process.exit(inv.complete ? 0 : 1);
