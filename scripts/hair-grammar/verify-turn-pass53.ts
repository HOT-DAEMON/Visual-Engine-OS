/**
 * Passe 53 — balayage de vérification de la rotation, au pas de 10° : chaque axe sur 360°, les trois paires d'axes (grille complète), la plongée / contre-plongée, l'orbite, et des triplets.
 * Usage : npx tsx scripts/hair-grammar/verify-turn-pass53.ts <part> <parts> <sortie.json> [graine]
 * Reprise : si <sortie.json> existe, les poses déjà jugées sont gardées (le supprimer après toute modification du code).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { sweepShape } from '../../src/hair-grammar/sweep/shape';
import { sampleSweepHair } from '../../src/hair-grammar/sweep/spec';
import type { HeadPose } from '../../src/hair-grammar/sweep/turn/space';
import { checkPose } from '../../src/hair-grammar/sweep/turn/verify';

const [part, parts, out, seed] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 1), process.argv[4]!, Number(process.argv[5] ?? 2)];
const S = sampleSweepHair(seed), H = sweepShape(S);
const turn = Array.from({ length: 37 }, (_, i) => -180 + 10 * i);
const poses: { set: string; pose: HeadPose }[] = [];
for (const axis of ['yaw', 'pitch', 'roll'] as const) for (const a of turn) poses.push({ set: axis, pose: { [axis]: a } });
for (const [u, v] of [['yaw', 'pitch'], ['yaw', 'roll'], ['pitch', 'roll']] as const) for (const a of turn.slice(1)) for (const b of turn.slice(1)) poses.push({ set: `${u}×${v}`, pose: { [u]: a, [v]: b } });
for (let e = -90; e <= 90; e += 10) for (let z = -180; z < 180; z += 30) poses.push({ set: 'camera', pose: { elevation: e, azimuth: z, persp: 5 } });
let x = 12345; const rnd = (): number => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return turn[1 + (x % 36)]!; };
for (let i = 0; i < 300; i++) poses.push({ set: 'triple', pose: { yaw: rnd(), pitch: rnd(), roll: rnd() } });

type Row = { i: number; [key: string]: unknown };
const rows: Row[] = existsSync(out) ? (JSON.parse(readFileSync(out, 'utf8')) as Row[]) : []; const done = new Set(rows.map((r) => r.i)); const t0 = Date.now();
for (let i = part; i < poses.length; i += parts) {
  if (done.has(i)) continue;
  const { set, pose } = poses[i]!; rows.push({ i, set, pose, ...checkPose(S, H, pose) });
  if (rows.length % 50 === 0) { writeFileSync(out, JSON.stringify(rows)); console.log(`${i}/${poses.length} ${Math.round((Date.now() - t0) / 1000)} s`); }
}
writeFileSync(out, JSON.stringify(rows)); console.log('fini', rows.length);
