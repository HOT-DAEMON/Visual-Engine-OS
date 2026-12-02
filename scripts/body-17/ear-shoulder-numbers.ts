/** Itération 17 : porion (conduit auditif) de la tête 3D et articulation de l'épaule du corps, en abscisse d'image à lacet 90°, sans rendu.
 * Usage : tsx ear-shoulder-numbers.ts [graines=3,11,42] [archétypes]. Le porion est à z_U = zPorion (repère tête, + = avant, l'avant du visage est à GAUCHE de l'image à 90°) ; 1 U = lm.H px d'hôte. */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { variedHead } from '../../src/head-turntable/engines/from-face';
import { bodyHost } from '../lib/body-host';
const seeds = (process.argv[2] ?? '3,11,42').split(',').map(Number), archs = (process.argv[3] ?? Object.keys(ARCHETYPES).join(',')).split(',');
for (const seed of seeds) {
  const H = bodyHost(seed), a = H.a, e = variedHead(seed).spec.engine!, zPor = (e.fit as { zPorion: number }).zPorion;
  for (const arch of archs) {
    const set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, a, {} as never);
    const acr = set.landmarks.get('acromion.R');
    console.log(JSON.stringify({ seed, arch, zPorion_U: +zPor.toFixed(3), porionZ_px: Math.round(zPor * a.h), acromionR: acr ? { x: Math.round(acr.x), y: Math.round(acr.y), z: Math.round(acr.z) } : null, landmarks: arch === archs[0] && seed === seeds[0] ? [...set.landmarks.keys()].filter((k) => /shoulder|acr|gleno|humer/.test(k)) : undefined }));
  }
}
