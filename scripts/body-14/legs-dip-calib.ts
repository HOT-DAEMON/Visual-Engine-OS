/** Itération 14 : calibre `legDip` (creux de couverture d'une jambe, rangée par rangée) sur les archétypes sains et sur des fissures injectées. Usage : tsx legs-dip-calib.ts */
import { ARCHETYPES, legGeometry, type BodyInput } from '../../src/body';
import { bodyVolumes, renderVolumesPixel, type VolumeSet } from '../../src/body/volume';
import { legDip } from '../../src/verify/legs3d';
import { referenceAnchor } from '../../tests/body-helpers';
const A = referenceAnchor(), ARM = new Set(['shoulder', 'arm', 'forearm', 'hand']);
const legsOnly = (s: VolumeSet): VolumeSet => { const vs = s.volumes.filter((v) => !ARM.has(v.group)); return { ...s, volumes: vs, byId: new Map(vs.map((v) => [v.id, v])) }; };
const measure = (s: VolumeSet, lf: ReturnType<typeof legGeometry>['frame']) => { const m = renderVolumesPixel(s, { skin: '#c99a76', heightPx: 520, camera: { yaw: 0, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'l3h' }), py = m.pixels.h / (m.bounds.y1 - m.bounds.y0), px = m.pixels.w / (m.bounds.x1 - m.bounds.x0); return { ...legDip(m.pixels.rgba, m.pixels.w, m.pixels.h, Math.round((lf.y.crotch - m.bounds.y0) * py), Math.round((lf.axisX - m.bounds.x0) * px)), py }; };
const crack = (base: VolumeSet, gapUnits: number): VolumeSet => { const env = base.byId.get('leg.env.L')!, st = env.stations, m = Math.floor(st.length / 2), s = st[m]!;
  const A1 = { ...env, stations: st.slice(0, m + 1) }, B1 = { ...env, id: env.id + '.b', name: env.name + '.b', stations: [{ ...s, c: { x: s.c.x + s.t.x * gapUnits, y: s.c.y + s.t.y * gapUnits, z: s.c.z + s.t.z * gapUnits } }, ...st.slice(m + 1)] };
  const vs = [...base.volumes.filter((v) => v.id !== env.id), A1, B1]; return { ...base, volumes: vs, byId: new Map(vs.map((v) => [v.id, v])) }; };
for (const n of Object.keys(ARCHETYPES)) { const raw = ARCHETYPES[n as keyof typeof ARCHETYPES] as BodyInput, lf = legGeometry(raw, {}, A).frame, base = legsOnly(bodyVolumes(raw, A, {})), d0 = measure(base, lf);
  console.log(n.padEnd(14), 'sain  G', d0.L.toFixed(3), 'D', d0.R.toFixed(3), `(${d0.py.toFixed(3)} px/u)`);
  if (['adultMale', 'baby', 'toddler', 'child', 'obese', 'veryMuscular', 'elderFemale'].includes(n)) for (const g of [1, 2, 3, 4]) { const d = measure(crack(base, g / d0.py), lf); console.log(n.padEnd(14), `fissure ${g} px  G`, d.L.toFixed(3), 'D', d.R.toFixed(3)); } }
