/** Itération 21 : rendus complets (tête entière + corps) pour les planches. Usage : tsx shots.ts <dossier> '<[{"n":"nom","arch":"adultMale","seed":11,"yaw":135,"persona":{...},"neg":{...}}]>'. Réglages par défaut du pipeline de dos (skinAnchor seam, neckForward auto, neckLean 1). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
const out = process.argv[2] ?? '/tmp/w/shots', jobs: Array<{ n: string; arch: string; seed: number; yaw: number; persona?: unknown; neg?: Record<string, unknown> }> = JSON.parse(process.argv[3] ?? '[]');
mkdirSync(out, { recursive: true });
for (const j of jobs) {
  const f = backFigure(j.arch, j.seed, j.yaw, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1 } }, ...(j.persona ? { persona: j.persona as never } : {}), ...(j.neg ?? {}) } as never);
  writeFileSync(`${out}/${j.n}.png`, new Resvg(f.svg, { fitTo: { mode: 'width', value: 900 } }).render().asPng()); console.log(j.n);
}
