import { bobToSleek as bobToSleekNow } from '../src/hair-grammar/bob/spec';
import { sampleSleek as sampleSleekNow, type SleekSpec } from '../src/hair-grammar/sleek/spec';

/**
 * RÉGIME DE LA PASSE 44 pour les tests des passes 30-44 (rejeu fidèle). La passe 45 ajoute deux descripteurs OPTIONNELS (`blade45`, `panel45`) tirés de leurs propres flux ; les passes précédentes décrivent ce que `sleek` / `bob` produisaient SANS eux (frange en blocs à bout franc de la réf. 60, rideaux à fuseau symétrique) : leurs empreintes et leurs bornes mesurées valent pour ce régime. Les exigences du régime de la passe 45 sont dans tests/hair-pass45.test.ts.
 */
export const legacy44 = <T extends SleekSpec>(S: T): T => ({ ...S, blade45: undefined, panel45: undefined, nape46: undefined });   // passe 46 : `nape46` (ourlet de nuque en lobes) est lui aussi absent du régime 44
export const sampleSleek = (seed: number): SleekSpec => legacy44(sampleSleekNow(seed));
export const bobToSleek = (...a: Parameters<typeof bobToSleekNow>): SleekSpec => legacy44(bobToSleekNow(...a));
