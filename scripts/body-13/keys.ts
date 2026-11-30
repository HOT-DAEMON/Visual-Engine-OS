/** Cotes de la clé de base du cou du tronc par hôte (en hauteurs de tête). */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { bodyHost } from '../lib/body-host';
for (const sd of [3, 5, 7, 11, 42]) { const H = bodyHost(sd), set = bodyVolumes((ARCHETYPES as Record<string, unknown>)['adultMale'] as BodyInput, H.a, {}), tr = set.byId.get('trunk')!; const q = tr.stations.slice(0, 3).map((s) => (s.a / H.a.h).toFixed(3)); console.log('graine', sd, 'baseHalf/h', (H.a.baseHalf / H.a.h).toFixed(3), '×1,15 =', (1.15 * H.a.baseHalf / H.a.h).toFixed(3), 'demi-largeurs des 3 premières sections du tronc /h :', q.join(' ')); }
