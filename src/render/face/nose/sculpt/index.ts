import type { NoseCtx } from '../context';
import { sculptAlae, sculptColumella, sculptNostrils, sculptPhiltrum, sculptUnderside } from './base';
import { sculptBridge } from './bridge';
import { sculptJunctions } from './junctions';
import { sculptCtx } from './kit';
import { sculptLobule, sculptTipShadow } from './lobule';

/**
 * Fini `sculpted` du nez (`nose.finish`). Ordre de peinture, du plan du visage vers l'avant :
 * raccords (glabelle, naso-jugaux, nasolabial) → arête et parois → ombre portée de la pointe → dessous → philtrum → ailes → narines → columelle → lobule.
 */
export function renderSculptedNose(base: NoseCtx): string[] {
  const c = sculptCtx(base);
  return [...sculptJunctions(c), ...sculptBridge(c), ...sculptTipShadow(c), ...sculptUnderside(c), ...sculptPhiltrum(c), ...sculptAlae(c), ...sculptNostrils(c), ...sculptColumella(c), ...sculptLobule(c)].filter((s) => s !== '');
}
