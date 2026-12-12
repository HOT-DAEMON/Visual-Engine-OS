import { noseRaw, visibleDiff, type NoseCase } from './kit';
const base = { seed: 102, family: 'droit' };
const axes: [string, Record<string, unknown>, Record<string, unknown>][] = [
  ['tip.size', { morph: { tip: { size: -1 } } }, { morph: { tip: { size: 1 } } }],
  ['tip.point', { morph: { tip: { point: -1 } } }, { morph: { tip: { point: 1 } } }],
  ['tip.cleft', { morph: { tip: { cleft: 0 } } }, { morph: { tip: { cleft: 1 } } }],
  ['tip.deviation', { morph: { tip: { deviation: -0.9 } } }, { morph: { tip: { deviation: 0.9 } } }],
  ['alae.spread', { morph: { alae: { spread: -1 } } }, { morph: { alae: { spread: 1 } } }],
  ['alae.size', { morph: { alae: { size: -1 } } }, { morph: { alae: { size: 1 } } }],
  ['alae.asymmetry', { morph: { alae: { asymmetry: -1 } } }, { morph: { alae: { asymmetry: 1 } } }],
  ['bridge.width', { morph: { bridge: { width: -1 } } }, { morph: { bridge: { width: 1 } } }],
  ['nostrils.asym', { nostrils: { asymmetry: -1 } }, { nostrils: { asymmetry: 1 } }],
];
for (const [name, a, b] of axes) {
  const row: string[] = [];
  for (const lit of [false, true]) for (const yaw of [0, 30, 45]) {
    const o = { yaw, lit, w: 240, h: 200, zoom: 1.6 };
    row.push(`${lit ? 'L' : 'U'}${yaw}:${(100 * visibleDiff(noseRaw({ ...base, nose: a } as NoseCase, o), noseRaw({ ...base, nose: b } as NoseCase, o))).toFixed(1)}%`);
  }
  console.log(name.padEnd(16), row.join('  '));
}
