import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace, lightVector, SceneSpec } from '../src';
import { pupilKeepOut } from '../src/geometry/eye';
import { EyeSpec } from '../src/schema';
import { highlightOffsets, irisRadii } from '../src/render/eye/helpers';
import { placedEyesByHost } from '../src/anatomy/placed';
import { hostEyesOf } from '../src/render/head-3d';
import type { HostSpec } from '../src/schema';
import { makeKit } from './lib/artefacts-kit';

/**
 * PASSE 22 — preuves : (01) reflet primaire sur les grandes pupilles non rondes (repli au limbe) ; (02) pupille liée à la lumière de scène dans la TÊTE EN ROTATION ;
 * (03) tête entière de la graine 12 (pupille ronde : reflet à cheval sur le bord = convention, mesurée) ; rapport.json : chiffres. Sortie : artefacts/eyes-pass22/.
 */
const OUT = 'artefacts/eyes-pass22'; mkdirSync(OUT, { recursive: true });
const { BG, sheet, cropPng } = makeKit(OUT);
const L = lightVector({ azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: 1 });

// ── 01 grandes pupilles non rondes : le reflet (disque) est rendu à sa position calculée, repère du disque matérialisé en contour
const big: [string, number][] = [['star', 0.7], ['cross', 0.6], ['cross', 0.7]];
const cells1: { svg: string; label: string }[] = [];
const rapport: Record<string, unknown> = { reflet: [] as unknown[] };
for (const [shape, size] of big) {
  const r: any = compileScene({ width: 420, height: 300, background: BG, objects: [{ kind: 'eye', id: 'z', transform: { x: 210, y: 154, scale: 1.9 }, shape: { width: 240, height: 130 }, pupil: { shape, size }, eyebrow: null }] } as never);   // reflet primaire PAR DÉFAUT (une famille d'iris à reflets ancrés à l'iris ne passe pas par la règle)
  if (!r.ok) throw new Error(r.issues.join('\n'));
  cells1.push({ svg: r.svg, label: `${shape} ${size} — après` });
  const e = EyeSpec.parse({ kind: 'eye', id: 'e', shape: { width: 240, height: 130 }, pupil: { shape, size } }), { rx, ry } = irisRadii(e), o = highlightOffsets(e, L).primary;
  (rapport.reflet as unknown[]).push({ shape, size, reflet: { x: +o.x.toFixed(1), y: +o.y.toFixed(1) }, iris: { rx: +rx.toFixed(1), ry: +ry.toFixed(1) }, keepOut: !!pupilKeepOut(e, rx, ry) });
}
sheet('01-grandes-pupilles-apres.png', cells1, 300, 214, 3);   // 00-…-avant.png : même scène rendue sur le commit précédent (fe2548f), voir docs/EYES-PASS-22.md § 2

// ── 02 pupille liée à la scène, TÊTE EN ROTATION seule (lacet 25°), placée à droite du visage de face : follow 0 / 1 × scène 0,15 / 1
const f = generateRandomFace(12, { id: 'f0', transform: { x: 250, y: 470, scale: 1.4 } } as never);
const withFollow = (follow: number) => (f.objects as any[]).map((o) => (o.kind === 'eye' ? { ...o, archetype: null, pupil: { ...o.pupil, shape: 'round', size: 0.3, response: { model: 'circular', light: 0.5, follow } } } : o));
const cells2: { img: Buffer; label: string }[] = []; const reach: Record<string, number> = {};
for (const follow of [0, 1]) for (const I of [0.15, 1]) {
  const sc = SceneSpec.parse({ width: 1000, height: 800, background: BG, light: { azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: I }, objects: [...withFollow(follow), { kind: 'head_3d', id: 't0', host: 'f0', resolution: 1, yaw: 25, transform: { x: 760, y: 470, scale: 1.4 } }] });
  const host = sc.objects.find((o) => o.kind === 'host') as HostSpec, e = hostEyesOf(host, placedEyesByHost(sc).get('f0') ?? [], I)!;
  reach[`follow${follow}_scene${I}`] = +Math.max(...e.left.pupil.contours[0]!.map((q) => Math.abs(q.x))).toFixed(5);
  const r: any = compileScene(sc as never); if (!r.ok) throw new Error(r.issues.join('\n'));
  cells2.push({ img: cropPng(r.svg, 3, 600, 605, 200, 90), label: `tête 3D (lacet 25°) — follow ${follow}, scène ${I}` });
}
rapport.pupille_tete_3d_u = reach;
sheet("02-tete-3d-follow.png", cells2, 600, 270, 2);
writeFileSync(`${OUT}/rapport.json`, JSON.stringify(rapport, null, 2));
console.log(JSON.stringify(rapport));
