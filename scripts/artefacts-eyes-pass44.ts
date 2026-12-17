/** Artefacts de la passe 44 : `npx tsx scripts/artefacts-eyes-pass44.ts <avant|apres> [dossier]` puis `python3 scripts/eye-refs/compare_pass44.py [dossier]`.
 * « avant » = à lancer depuis un `git worktree` du commit précédent (rendus et mesures de l'ancien comportement), « apres » = arbre courant. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { dominantColor } from '../src/materials';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { generateExtraEye } from '../src/generation/eye-gallery-ext';
import { renderEyePng } from './lib/eye-iris-atoms';

const MODE = process.argv[2] === 'avant' ? 'avant' : 'apres'; const OUT = process.argv[3] ?? 'artefacts/eyes-pass44'; mkdirSync(OUT, { recursive: true });
const OPT = { eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as never;
const face = (seed: number, scale: number): any => generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale }, ...(OPT as object) } as never);
const png = (objects: unknown[], px: number): Buffer => new Resvg((compileScene({ width: 800, height: 800, background: '#f4ede6', objects } as never) as any).svg, { fitTo: { mode: 'width', value: px } }).render().asPng() as Buffer;

// 1. têtes entières (échelle 1,6, tout le visage) et gros plans (échelle 3, recadrés par compare_pass44.py) : cils clairs (12, 8, 23, 36) et un visage à cils sombres (1)
for (const seed of [12, 8, 23, 36, 1]) { writeFileSync(`${OUT}/tete-${seed}-${MODE}.png`, png(face(seed, 1.6).objects, 1000)); writeFileSync(`${OUT}/gros-${seed}-${MODE}.png`, png(face(seed, 3).objects, 1600)); }

// 2. mesure d'encre des cils sur 200 visages (400 yeux) : clarté CIE L* haut / bas, règle lash-rows-same-pigment
const lum = (h: string): number => { const c = (i: number): number => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * c(1) + 0.7152 * c(3) + 0.0722 * c(5); };
const Ls = (h: string): number => { const y = lum(h); return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y; };
const d: number[] = []; const worst: unknown[] = []; let flagged = 0; let n = 0;
for (let s = 1; s <= 200; s++) for (const o of face(s, 1).objects.filter((x: any) => x.kind === 'eye')) {
  const e = EyeSpec.parse({ ...o, eyebrow: null }); const lid = dominantColor(e.lids.material.base); n++;
  const up = e.lashes.upper.material ? dominantColor(e.lashes.upper.material.base) : lid; const lo = e.lashes.lower.material ? dominantColor(e.lashes.lower.material.base) : lid;
  const dl = Math.abs(Ls(up) - Ls(lo)); d.push(dl); if (dl > 20) worst.push({ seed: s, id: o.id, haut: up, bas: lo, dL: +dl.toFixed(1) });
  const c = verifyEye(e).checks.find((x) => x.id === 'lash-rows-same-pigment'); if (c && !c.ok) flagged++;
}
d.sort((a, b) => a - b); const q = (p: number): number => +(d[Math.min(d.length - 1, Math.floor(p * d.length))] as number).toFixed(1);
writeFileSync(`${OUT}/mesure-cils-${MODE}.json`, JSON.stringify({ mode: MODE, yeux: n, deltaLStar: { mediane: q(0.5), p90: q(0.9), max: q(1) }, auDessusDe20: worst.length, regleLashRowsSamePigmentEnAvertissement: flagged, exemples: worst.slice(0, 12) }, null, 1));

// 3. largeur des anneaux d'arcs qui suit la pupille (après seulement : « avant » n'a pas followScale) : position seule vs suivi complet à CENTRE identique
if (MODE === 'apres') {
  const eyeOf = (light: number, follow: number, ringRho: number): any => { const e: any = generateExtraEye(6); e.finish = 'shaded'; e.microdetail = null; e.eyebrow = null; delete e.transform; e.lashes = { upper: { count: 0 }, lower: { count: 0 } }; e.highlights = { list: [] };
    e.iris = { ...e.iris, layers: [{ color: '#000000', mask: 'full', opacity: 1, feather: 0 }], detail: { arcs: { ringRho, width: 0.1, count: 48, duty: 1, color: '#ffffff', opacity: 1 } }, fibers: 0, glow: null, limbalRing: 0, pupilFollow: follow };
    e.pupil = { ...e.pupil, size: 0.3, response: { model: 'circular', light, follow: 0 } }; return e; };
  const { resolveEye } = await import('../src/render/eye/eye'); const info: Record<string, unknown> = {};
  for (const light of [0, 0.5, 1]) { const full = resolveEye(EyeSpec.parse(eyeOf(light, 1, 0.6))).iris.detail!.arcs!; const centre = full.ringRho;
    writeFileSync(`${OUT}/arcs-${light}-position-seule.png`, renderEyePng(eyeOf(light, 0, centre), 3.2).png); writeFileSync(`${OUT}/arcs-${light}-suivi-complet.png`, renderEyePng(eyeOf(light, 1, 0.6), 3.2).png);
    info[`lumiere-${light}`] = { anneau: +centre.toFixed(3), largeurPositionSeule: 0.1, largeurSuiviComplet: +full.width.toFixed(4), pente: +(full.width / 0.1).toFixed(3) }; }
  writeFileSync(`${OUT}/arcs-largeur.json`, JSON.stringify(info, null, 1));
}
console.log(MODE, 'ok', n, 'yeux');
