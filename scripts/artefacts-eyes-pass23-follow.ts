import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace, SceneSpec } from '../src';
import { placedEyesByHost } from '../src/anatomy/placed';
import { checkHeadEyesFollow } from '../src/verify/head-eyes-follow';
import type { HostSpec } from '../src/schema';
import { makeKit } from './lib/artefacts-kit';

/**
 * PASSE 23 — preuves de la règle `follow` dans la tête 3D : visage de face (à gauche de la scène) et tête en rotation (lacet 25°, à droite), `follow` 0 / 1 × lumière de scène 0,15 / 1.
 * Sortie : artefacts/eyes-pass23/ — `03-follow-tete-entiere.png` (têtes entières), `04-follow-yeux.png` (gros plan des yeux de la tête tournée), `rapport-follow.json` (valeurs de `checkHeadEyesFollow`).
 */
const OUT = process.env.P23_OUT ?? 'artefacts/eyes-pass23'; mkdirSync(OUT, { recursive: true });
const { BG, sheet, cropPng } = makeKit(OUT);
const f = generateRandomFace(12, { id: 'f0', transform: { x: 250, y: 470, scale: 1.4 } } as never);
const withFollow = (follow: number) => (f.objects as any[]).map((o) => (o.kind === 'eye' ? { ...o, archetype: null, pupil: { ...o.pupil, shape: 'round', size: 0.3, response: { model: 'circular', light: 0.5, follow } } } : o));
const whole: { img: Buffer; label: string }[] = [], eyes: { img: Buffer; label: string }[] = [], rapport: Record<string, unknown> = {};
for (const follow of [0, 1]) for (const I of [0.15, 1]) {
  const sc = SceneSpec.parse({ width: 1000, height: 800, background: BG, light: { azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: I }, objects: [...withFollow(follow), { kind: 'head_3d', id: 't0', host: 'f0', resolution: 1, yaw: 25, transform: { x: 760, y: 470, scale: 1.4 } }] });
  const host = sc.objects.find((o) => o.kind === 'host') as HostSpec;
  rapport[`follow${follow}_scene${I}`] = checkHeadEyesFollow(host, placedEyesByHost(sc).get('f0') ?? [], I).map((c) => ({ id: c.id, layer: c.layer, ok: c.ok, value: +c.value.toFixed(5) }));
  const r: any = compileScene(sc as never); if (!r.ok) throw new Error(r.issues.join('\n'));
  const label = `follow ${follow}, scène ${I}`;
  whole.push({ img: cropPng(r.svg, 0.9, 40, 200, 920, 600), label: `tête de face et tête tournée 25° — ${label}` });
  eyes.push({ img: cropPng(r.svg, 3, 600, 605, 200, 90), label: `yeux de la tête tournée — ${label}` });
}
sheet('03-follow-tete-entiere.png', whole, 828, 540, 2);
sheet('04-follow-yeux.png', eyes, 600, 270, 2);
writeFileSync(`${OUT}/rapport-follow.json`, JSON.stringify(rapport, null, 2));
console.log('ok');
