/** Contrôles d'épaule/main de body-09 sur tous les archétypes (diagnostic de l'itération 11). */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { armBodyChecks } from '../../src/verify/body-09';
import { bodyHost } from '../lib/body-host';
const H = bodyHost();
for (const n of Object.keys(ARCHETYPES)) { const raw = ARCHETYPES[n as keyof typeof ARCHETYPES] as BodyInput; for (const c of armBodyChecks(bodyVolumes(raw, H.a, {}), raw, H.a)) if (/deltoid|wrap/.test(c.id)) console.log(n.padEnd(13), c.ok ? 'OK ' : 'KO ', c.id, c.detail.slice(0, 110)); }
