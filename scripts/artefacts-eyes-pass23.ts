import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace, lightVector, SceneSpec } from '../src';
import { pupilContours } from '../src/geometry/eye/pupil-shape';
import { EyeSpec } from '../src/schema';
import { highlightOffsets, irisRadii } from '../src/render/eye/helpers';
import { makeKit } from './lib/artefacts-kit';

/**
 * PASSE 23 — preuves : le reflet SECONDAIRE hors de la pupille.
 *  (01) œil seul, 6 formes de pupille ; (02) deux visages entiers (graines choisies : les deux yeux ont un secondaire), têtes entières ; (03) rapport.json : recouvrement mesuré sur 60 visages générés.
 * Le même script tourne sur le commit précédent (P23_TAG=avant, dans un worktree) et sur le code courant (P23_TAG=apres) : les planches se comparent case à case.
 * Sortie : artefacts/eyes-pass23/ (surchargeable par P23_OUT).
 */
const TAG = process.env.P23_TAG ?? 'apres';
const OUT = process.env.P23_OUT ?? 'artefacts/eyes-pass23'; mkdirSync(OUT, { recursive: true });
const { BG, sheet, cropPng } = makeKit(OUT);
const L = lightVector({ azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: 1 });
const label = (s: string): string => `${s} — ${TAG === 'avant' ? 'avant' : 'après'}`;

// ── 01 œil seul : secondaire agrandi à 0,16 / opacité 1 pour qu'il se lise, pupille de forme variée
const cases: [string, number][] = [['round', 0.32], ['round', 0.5], ['star', 0.5], ['slit_vertical', 0.5], ['diamond', 0.45], ['cross', 0.5]];
const cells1: { svg: string; label: string }[] = [];
for (const [shape, size] of cases) {
  const r: any = compileScene({ width: 420, height: 300, background: BG, objects: [{ kind: 'eye', id: 'z', transform: { x: 210, y: 154, scale: 1.9 }, shape: { width: 240, height: 130 }, pupil: { shape, size }, highlights: { secondary: { size: 0.16, opacity: 1 } }, eyebrow: null }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  cells1.push({ svg: r.svg, label: label(`${shape} ${size}`) });
}
sheet(`01-oeil-seul-${TAG}.png`, cells1, 300, 214, 3);

// ── 02 visages entiers : gros plan des deux yeux (reflets par défaut des familles générées)
const cells2: { img: Buffer; label: string }[] = [];
// graines choisies par le script : les deux premières dont les DEUX yeux portent un reflet secondaire historique (sinon la planche ne prouve rien)
const seeds: number[] = [];
for (let s = 1; s <= 60 && seeds.length < 2; s++) {
  const eyes = (generateRandomFace(s, { id: 'f0' } as never) as any).objects.filter((o: any) => o.kind === 'eye').map((o: any) => EyeSpec.parse(o));
  if (eyes.length === 2 && eyes.every((e: any) => e.highlights.secondary && e.highlights.list.length === 0)) seeds.push(s);
}
for (const seed of seeds) {
  const f: any = generateRandomFace(seed, { id: 'f0', transform: { x: 250, y: 300, scale: 1.4 } } as never);
  const sc = SceneSpec.parse({ width: 500, height: 620, background: BG, objects: f.objects });
  const r: any = compileScene(sc as never); if (!r.ok) throw new Error(r.issues.join('\n'));
  cells2.push({ img: cropPng(r.svg, 1.2, 0, 0, 500, 620), label: label(`graine ${seed} (tête entière)`) });
}
sheet(`02-visages-${TAG}.png`, cells2, 600, 744, 2);

// ── 03 rapport : 60 visages générés, lumière de scène par défaut (le reflet secondaire par défaut de chaque œil, chemin historique)
let n = 0, over = 0; const frac: number[] = [];
for (let s = 1; s <= 60; s++) {
  const f: any = generateRandomFace(s, { id: 'f0' } as never);
  for (const o of f.objects) if (o.kind === 'eye') {
    const e = EyeSpec.parse(o), { rx, ry } = irisRadii(e), sec = e.highlights.secondary; if (!sec || e.highlights.list.length) continue;
    const off = highlightOffsets(e, L).secondary, R = sec.size * rx, d = Math.hypot(off.x, off.y), u = d > 1e-9 ? { x: off.x / d, y: off.y / d } : { x: 1, y: 0 };
    let reach = 0; for (const c of pupilContours(e.pupil, e.pupil.size, rx, ry, e.seed).contours) for (const q of c) reach = Math.max(reach, q.x * u.x + q.y * u.y);
    const ov = Math.max(0, reach + R - d) / (2 * R); n++; frac.push(ov); if (ov > 0.05) over++;
  }
}
frac.sort((a, b) => a - b);
const rapport = { tag: TAG, visages: 60, yeux_a_secondaire_historique: n, secondaire_sur_la_pupille: over, recouvrement_median: +frac[Math.floor(n / 2)]!.toFixed(2), recouvrement_max: +frac[n - 1]!.toFixed(2), note: 'recouvrement en fraction du diamètre du disque ; > 1 = le disque est entièrement dans la pupille' };
writeFileSync(`${OUT}/rapport-${TAG}.json`, JSON.stringify(rapport, null, 2));
console.log(JSON.stringify(rapport));
