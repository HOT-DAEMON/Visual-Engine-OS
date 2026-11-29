import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { backReliefChecks } from '../../src/verify/back-relief';
import { bodyHost } from '../lib/body-host';
const H = bodyHost(), only = process.argv.slice(2);
for (const n of (only.length ? only : Object.keys(ARCHETYPES))) { const raw = ARCHETYPES[n as keyof typeof ARCHETYPES] as BodyInput; const cs = backReliefChecks(bodyVolumes(raw, H.a, {}), raw, H.a); const g = (id: string) => cs.find((c) => c.id === id)!; const bad = cs.filter((c) => !c.ok).map((c) => c.id);
  console.log(n.padEnd(13), (g('back.sty.relief-visible').detail.match(/= ([\d.]+) %/) ?? [])[1], '% |', (g('back.sty.relief-soft').detail.match(/: ([\d.]+)\/255/) ?? [])[1], '/255 |', bad.length ? 'KO ' + bad.join(',') : 'ok'); }
