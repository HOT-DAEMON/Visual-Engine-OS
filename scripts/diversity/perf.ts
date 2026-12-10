import { generateRandomFace, composeNose, compileScene } from '../../src';
import { faceLandmarks, noseGeometry } from '../../src/face';

/**
 * COÛTS (NOSE-PERF-01) : médiane de plusieurs passes, ms. Compose = grammaire seule ; géométrie = `noseGeometry` ; scène = génération + `compileScene` (SVG, sans rastérisation).
 * Usage : `npx tsx scripts/diversity/perf.ts`
 */
const med = (f: () => void, reps = 7): number => { const t: number[] = []; for (let i = 0; i < reps; i++) { const a = performance.now(); f(); t.push(performance.now() - a); } return Math.round(t.sort((x, y) => x - y)[Math.floor(reps / 2)]! * 100) / 100; };
const N = 200;
const faces = (o: object): ReturnType<typeof generateRandomFace>[] => Array.from({ length: N }, (_, i) => generateRandomFace(i + 1, o));
const hist = faces({}), vari = faces({ variety: 'wide' });
const geo = (F: typeof hist): number => med(() => { for (const f of F) noseGeometry(f.params, faceLandmarks(f.params, f.width, f.height)); }) / N;
const scene = (o: object): number => med(() => { for (let i = 1; i <= 40; i++) { const F = generateRandomFace(i, { id: 'f', ...o }); compileScene({ width: 400, height: 520, background: '#ffffff', objects: F.objects } as never); } }, 3) / 40;
console.log(JSON.stringify({
  note: 'ms par visage, médiane',
  composeNose: med(() => { for (let s = 1; s <= 1000; s++) composeNose(s); }) / 1000,
  geometrieNezHistorique: geo(hist), geometrieNezSculpte: geo(vari),
  sceneHistorique: scene({}), sceneVarietyWide: scene({ variety: 'wide' }), sceneVarietyExtreme: scene({ variety: 'extreme' }),
}, null, 1));
