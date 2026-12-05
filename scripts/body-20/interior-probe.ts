/** Itération 20 : pixels d'intérieur du cou visibles selon le lacet, `neckTopFlat` = 0 contre la valeur automatique. Usage : tsx interior-probe.ts <arch> <graine> <lacet…> */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { neckRaiseFor, neckTopFlatFor } from '../../src/body/head-back';
import { bodyVolumes } from '../../src/body/volume';
import { gbufferOf } from '../../src/body/volume/pixel';
import { neckInterior } from '../../src/verify/neck-interior';
import { bodyHost } from '../lib/body-host';
const [arch = 'adultMale', seedS = '3', ...yaws] = process.argv.slice(2), seed = Number(seedS);
const ni = (yaw: number, flat: number) => { const H = bodyHost(seed), aB = { ...H.a, chinY: H.a.chinY - neckRaiseFor(yaw) * H.a.h }, set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, aB, { torso: { neckLean: 1, neckTopFlat: flat } } as never); return neckInterior(gbufferOf(set, { skin: H.skin, heightPx: 1400, camera: { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'ni' } as never)); };
for (const y of yaws.map(Number)) { const a = process.env.FLAT !== undefined ? Number(process.env.FLAT) : neckTopFlatFor(y), z = ni(y, 0), g = ni(y, a); console.log(JSON.stringify({ arch, seed, yaw: y, auto: a, sansRows: z.maxRows, sansInterior: z.interior, autoRows: g.maxRows, autoInterior: g.interior, autoOk: g.ok })); }
