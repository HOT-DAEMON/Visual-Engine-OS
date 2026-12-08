/** Passe 33 — artefacts : `MODE=before` (sur la base non modifiée) puis `MODE=after` ; composition des planches par scripts/py/compose_pass33.py. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { openingGeometry } from '../src/geometry/eye';
import { extra2Recipes, generateExtra2Eye, applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { mulberry32 } from '../src/core/prng';
import { EyeSpec } from '../src/schema';

const MODE = process.env.MODE ?? 'after'; const OUT = 'artefacts/eyes-pass33/raw'; mkdirSync(OUT, { recursive: true });
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const SKINS: Record<string, string> = { claire: '#eec9ad', mate: '#b07a52', foncee: '#6e4429' };
const eye = (malar: number, lift: number): any => {
  const e: any = generateExtra2Eye(baseIdx); e.microdetail = null; e.eyebrow = null; e.lashes = { upper: { count: 0 }, lower: { count: 0 } }; delete e.transform;
  e.lids = { ...(e.lids ?? {}), crease: { height: 0.25, depth: 0.7 }, thickness: 0.07, lower: { bulge: 0.3, crease: null } };
  e.periocular = { visibility: 1, volume: 0.7, transition: 0.5, orbit: { brow: 0.5, malar }, cheekJoin: { shadow: 0.55, lift } }; return e;
};
const scene = (e: any, skin: string, x = 150, y = 90, k?: number): string => {
  const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); const s = k ?? 140 / openingGeometry(p.shape, p.canthi).w;
  return (compileScene({ width: 300, height: 220, background: skin, objects: [{ kind: 'eye', ...e, id: 'e', transform: { x, y, scale: s } }] } as never) as any).svg;
};
const png = (svg: string, z: number, name: string): void => writeFileSync(`${OUT}/${MODE}-${name}.png`, new Resvg(svg, { fitTo: { mode: 'zoom', value: z } }).render().asPng());
// 1. zones claires isolées et combinées, 3 peaux ; avec / sans les zones (pour la différence amplifiée)
for (const [n, skin] of Object.entries(SKINS)) { png(scene(eye(0.6, 0.5), skin), 3, `zones-${n}`); png(scene(eye(0, 0), skin), 3, `bare-${n}`); }
// 2. caroncule d'ice : plafond historique (1) contre plage étendue — œil à iris standard et œil de galerie
const ice = (): any => { const e: any = generateExtra2Eye(baseIdx); delete e.transform; return applyIrisPreset(e, photoIrisFamily2('ice-star', mulberry32(5)), 'almond', false); };
const iceEye = ice(); const capped = { ...iceEye, canthi: { ...iceEye.canthi, inner: { ...iceEye.canthi.inner, caruncle: Math.min(1, iceEye.canthi.inner.caruncle) } } };
png(scene(MODE === 'before' ? capped : iceEye, '#eec9ad'), 6, 'ice-galerie');
// 3. tête entière (graines 7 et 23)
for (const s of [7, 23]) { const g: any = generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 400, scale: 1 }, eyeLidDetail: 'auto', expression: { kind: (s === 7 ? 'drowsy' : 'smiling') as never, intensity: 1 } } as never);
  const svg: string = (compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never) as any).svg; png(svg, 1, `tete-${s}`);
  png(svg.replace(/viewBox="[^"]*"/, 'viewBox="230 340 220 150"').replace(/width="800"/, 'width="220"').replace(/height="800"/, 'height="150"'), 4, `tete-${s}-oeil`); }
console.log('ok', MODE);
