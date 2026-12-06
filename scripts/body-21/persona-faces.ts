/** Itération 21 : têtes de face des hôtes avec / sans persona (sexe, âge). Usage : tsx persona-faces.ts <dossier> '[graines]'. Écrit <dossier>/f-<graine>-<persona>.png (360×420 recadré sur la tête). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { bodyHost } from '../lib/body-host';
import type { Persona } from '../../src/generation/persona';
const out = process.argv[2] ?? '/tmp/w/pf', seeds: number[] = JSON.parse(process.argv[3] ?? '[3,11,42,7]');
mkdirSync(out, { recursive: true });
const PERS: Array<[string, Persona | undefined]> = [['base', undefined], ['f25', { sex: 'female', age: 25 }], ['m70', { sex: 'male', age: 70 }], ['f70', { sex: 'female', age: 70 }]];
for (const s of seeds) for (const [n, p] of PERS) {
  const H = bodyHost(s, undefined, p), r = new Resvg(H.svg, { fitTo: { mode: 'width', value: 760 }, background: '#3b4157' }).render();
  writeFileSync(`${out}/f-${s}-${n}.png`, r.asPng());
}
console.log('ok');
