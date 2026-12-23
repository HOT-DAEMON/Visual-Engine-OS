import type { FamilyDef } from './types';
import { K } from './keys';

/**
 * PAROLE : formes articulatoires DISTINCTES (visèmes statiques ; la temporalité — interpolation, coarticulation, synchronisation — relève de T7, non faite).
 * Contrairement aux autres familles, un visème est une CIBLE (`to`) : la bouche y glisse depuis la morphologie selon l'intensité, sans que l'ouverture de départ ne fuie dans la forme.
 * MBP : lèvres closes, roulées ; AH : grande ouverture haute ; EE : fente large, dents ; OO : bec arrondi ; OH : ovale ouvert ; FV : dents supérieures sur la lèvre inférieure ;
 * TH : langue entre les dents ; L : pointe contre le palais ; SH : bec court, dents serrées ; SZ : dents serrées, fente étirée.
 */
export const speech: FamilyDef = {
  default: 'AH',
  variants: {
    rest: () => ({ to: { [K.open]: 0, [K.tension]: 0, [K.span]: 1, [K.roll]: 0 } }),
    MBP: () => ({ to: { [K.open]: 0, [K.tension]: 0.25, [K.roll]: 0.55, [K.span]: 1, [K.curve]: 0, [K.vermH]: 0.3 } }),
    AH: () => ({ to: { [K.open]: 0.78, [K.span]: 0.72, [K.tU]: 0.55, [K.tL]: 0.25, [K.tongue]: 0.4, [K.shape]: 0.1, [K.roll]: 0 }, add: { [K.surprise]: 0.2 } }),
    EE: () => ({ to: { [K.open]: 0.2, [K.tU]: 0.9, [K.tL]: 0.5, [K.shape]: 0.6, [K.tension]: 0.3, [K.span]: 1 }, add: { [K.smile]: 0.4, [K.curve]: 0.3 } }),
    OO: () => ({ to: { [K.open]: 0.3, [K.span]: 0.3, [K.proj]: 0.8, [K.roll]: -0.3, [K.tU]: 0.2, [K.tL]: 0.1 }, add: { [K.ooh]: 0.9, [K.pucker]: 0.45 } }),
    OH: () => ({ to: { [K.open]: 0.55, [K.span]: 0.5, [K.tU]: 0.3, [K.tL]: 0.15, [K.shape]: -0.05 }, add: { [K.ooh]: 0.55, [K.pucker]: 0.3 } }),
    FV: () => ({ to: { [K.open]: 0.18, [K.tU]: 1, [K.tL]: 0, [K.curve]: 0.05, [K.span]: 0.95, [K.tuck]: 0.9 } }),
    TH: () => ({ set: { [K.tPos]: 'teeth' }, to: { [K.open]: 0.42, [K.tU]: 0.85, [K.tL]: 0.25, [K.tOut]: 0.18, [K.tongue]: 0.9, [K.span]: 0.9 } }),
    L: () => ({ set: { [K.tPos]: 'palate' }, to: { [K.open]: 0.52, [K.tU]: 0.75, [K.tL]: 0.1, [K.tongue]: 0.95, [K.span]: 0.85 } }),
    SH: () => ({ to: { [K.open]: 0.25, [K.span]: 0.55, [K.proj]: 0.55, [K.tU]: 0.6, [K.tL]: 0.6 }, add: { [K.ooh]: 0.4 } }),
    SZ: () => ({ to: { [K.open]: 0.1, [K.tU]: 1, [K.tL]: 1, [K.curve]: 0.25, [K.shape]: 0.8, [K.span]: 1, [K.tension]: 0.4 } }),
  },
};
