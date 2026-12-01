/** Itération 14 : jambes seules, saines puis avec une fissure de 4 px, pixels RGBA + mesures (compteur de trous, creux de couverture). Usage : tsx legs-plate.ts <archétype> <dossier> */
import { mkdirSync, writeFileSync } from 'node:fs';
import { ARCHETYPES, legGeometry, type BodyInput } from '../../src/body';
import { bodyVolumes, renderVolumesPixel, type VolumeSet } from '../../src/body/volume';
import { interiorHoles, legDip } from '../../src/verify/legs3d';
import { referenceAnchor } from '../../tests/body-helpers';
import { crackLegEnvelope } from '../lib/leg-crack';
const [arch = 'adultMale', dir = '/tmp/legs'] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const A = referenceAnchor(), raw = ARCHETYPES[arch as keyof typeof ARCHETYPES] as BodyInput, lf = legGeometry(raw, {}, A).frame, ARM = new Set(['shoulder', 'arm', 'forearm', 'hand']);
const legsOnly = (s: VolumeSet): VolumeSet => { const vs = s.volumes.filter((v) => !ARM.has(v.group)); return { ...s, volumes: vs, byId: new Map(vs.map((v) => [v.id, v])) }; };
const full = bodyVolumes(raw, A, {}), render = (s: VolumeSet) => renderVolumesPixel(legsOnly(s), { skin: '#c99a76', heightPx: 520, camera: { yaw: 0, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'l3h' });
const m0 = render(full), py = m0.pixels.h / (m0.bounds.y1 - m0.bounds.y0), px = m0.pixels.w / (m0.bounds.x1 - m0.bounds.x0);
const env = full.byId.get('leg.env.L')!, crackY = env.stations[Math.floor(env.stations.length / 2)]!.c.y;
const m1 = render(crackLegEnvelope(full, 4 / py));
const meas = (m: typeof m0) => { const from = Math.round((lf.y.crotch - m.bounds.y0) * py), d = legDip(m.pixels.rgba, m.pixels.w, m.pixels.h, from, Math.round((lf.axisX - m.bounds.x0) * px)); return { holes: interiorHoles(m.pixels.rgba, m.pixels.w, m.pixels.h, from).holes, dipLeftImage: +d.L.toFixed(3), dipRightImage: +d.R.toFixed(3) }; };
for (const [n, m] of [['healthy', m0], ['cracked4px', m1]] as const) { writeFileSync(`${dir}/${n}.rgba`, Buffer.from(m.pixels.rgba.buffer, m.pixels.rgba.byteOffset, m.pixels.rgba.byteLength)); }
console.log(JSON.stringify({ arch, w: m0.pixels.w, h: m0.pixels.h, crackRow: Math.round((crackY - m0.bounds.y0) * py), healthy: meas(m0), cracked4px: meas(m1) }));
