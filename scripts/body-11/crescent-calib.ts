import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { deltoidChecks11 } from '../../src/verify/body-11';
import { bodyHost } from '../lib/body-host';
const H = bodyHost();
for (const n of ['teenFemale', 'adultMale', 'muscular', 'veryMuscular']) { const raw = ARCHETYPES[n as keyof typeof ARCHETYPES] as BodyInput; for (const c of deltoidChecks11(bodyVolumes(raw, H.a, {}), raw, H.a)) console.log(n.padEnd(13), c.ok ? 'OK' : 'KO', c.detail); }
