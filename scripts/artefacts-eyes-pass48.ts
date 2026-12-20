import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { renderEyePng } from './lib/eye-iris-atoms';

/**
 * Artefacts de la passe 48 : têtes entières (eyePreset 'full'), gros plans, bord supérieur (avant / après), planche iris-fleur + trame de points,
 * têtes en rotation (yeux de l'hôte avec iris-fleur), statistiques de vérification. Sortie : artefacts/eyes-pass48/.
 */
const OUT = 'artefacts/eyes-pass48'; mkdirSync(OUT, { recursive: true });
const png = (svg: string, w: number): Buffer => new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng();
const solo = (o: any): any => { const c = JSON.parse(JSON.stringify(o)); delete c.transform; delete c.place; return { ...c, id: 'a' }; };
const face = (s: number, extra: Record<string, unknown> = {}): any => generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1.0 }, eyePreset: 'full', ...extra } as never);

// 1. têtes entières et gros plans
for (const s of [1, 2, 3, 5, 7, 8, 12]) {
  const f = face(s); const r: any = compileScene({ width: 800, height: 900, background: '#f4ede6', objects: f.objects } as never);
  writeFileSync(`${OUT}/tete-${s}.png`, png(r.svg, 900));
  writeFileSync(`${OUT}/gros-${s}.png`, renderEyePng(solo(f.objects.find((o: any) => o.kind === 'eye')), 3.2).png);
}
// 2. bord supérieur : historique / canthus interne dégagé / + tarse renflé / combiné avec convergence
const e3 = solo(face(3).objects.find((o: any) => o.kind === 'eye'));
const mk = (edge: any): any => ({ ...e3, lids: { ...e3.lids, edge: { upperSharpness: 1, lowerProfile: 0, lowerContrast: 0.55, upperTaper: 0, ...edge } } });
for (const [n, edge] of [['historique', {}], ['dégagé', { innerClear: 1 }], ['dégagé-tarse', { innerClear: 1, tarsalPeak: 1 }], ['combiné', { innerClear: 0.8, tarsalPeak: 0.8, upperTaper: 0.5, upperSharpness: 0.6 }]] as const)
  writeFileSync(`${OUT}/bord-${n}.png`, renderEyePng(mk(edge), 3.2).png);
// 3. planche iris-fleur / trame de points (une même base d'œil, pupille petite)
const base = solo(face(12).objects.find((o: any) => o.kind === 'eye'));
const eye = (detail: any, pup: any = { size: 0.13 }): any => ({ ...base, pupil: { ...base.pupil, response: { model: 'fixed', light: 0.5, follow: 0 }, ...pup }, iris: { ...base.iris, detail: { density: 0.4, contrast: 0.4, ...detail } } });
const PL: [string, any][] = [
  ['fleur-5-bleue', eye({ flower: { count: 5, tint: '#dcefff', core: '#2a3f8f', coreSize: 0.05 } })], ['fleur-cerisier', eye({ flower: { count: 5, notch: 1, tint: '#ffe3ec', core: '#e0709a', width: 1.05, vein: 0.8 } })],
  ['fleur-6-turquoise', eye({ flower: { count: 6, width: 1.2, tint: '#58e0e4', gap: 0.9, core: '#c040d0', stamens: 12, twist: 15 } })], ['trame-points', eye({ halftone: { pitch: 0.08, size: 0.34, falloff: 0.9 } })],
  ['trame-losanges', eye({ halftone: { pitch: 0.1, angle: 0, shape: 'diamond', size: 0.4, falloff: 0.7, color: '#ffffff', opacity: 0.8 } })], ['fleur-et-trame', eye({ flower: { count: 5, tint: '#fff0f5' }, halftone: { pitch: 0.07, size: 0.25, falloff: 0.6, axisDeg: 90 } })]];
for (const [n, e] of PL) writeFileSync(`${OUT}/iris-${n}.png`, renderEyePng(e, 3.2).png);
// 4. têtes en rotation : l'hôte reçoit la fleur ; lacets 0 / 35 / 70
// fini ombré imposé : un œil `flat` (encre) ne dessine volontairement aucun atome d'iris, ni de face ni sur la tête en rotation
const host = face(11, { eyeFinish: 'shaded', transform: { x: 150, y: 220, scale: 0.8 } }).objects.map((o: any) => o.kind === 'eye' ? { ...o, pupil: { ...o.pupil, size: 0.14, response: { model: 'fixed', light: 0.5, follow: 0 } }, iris: { ...o.iris, detail: { density: 0.4, contrast: 0.4, flower: { count: 5, tint: '#ffe3ec', core: '#e0709a' } } } } : o);
for (const yaw of [0, 35, 70]) { const r: any = compileScene({ width: 700, height: 460, background: '#ece6dc', objects: [...host, { kind: 'head_3d', id: 't0', host: 'f0', resolution: 1, transform: { x: 380, y: 30, scale: 0.8 }, yaw }] } as never); writeFileSync(`${OUT}/rotation-yaw${yaw}.png`, png(r.svg, 1100)); }
// 5. statistiques
const fails: Record<string, number> = {}; let n = 0, fl = 0, ht = 0, clear = 0, peak = 0;
for (let s = 1; s <= 40; s++) for (const o of face(s).objects.filter((o: any) => o.kind === 'eye')) {
  n++; const e = EyeSpec.parse({ ...o, id: 'e' }); if (e.iris.detail?.flower) fl++; if (e.iris.detail?.halftone) ht++; if (e.lids.edge && e.lids.edge.innerClear > 0) clear++; if (e.lids.edge && e.lids.edge.tarsalPeak > 0) peak++;
  for (const c of verifyEye(e).checks.filter((c) => !c.ok && /^(flower|halftone|iris48|upper-profile|inner-clear|caruncle-exposed|tarsal)/.test(c.id))) { const k = `${c.severity}:${c.id}`; fails[k] = (fails[k] ?? 0) + 1; }
}
writeFileSync(`${OUT}/verification-pass48.json`, JSON.stringify({ yeux: n, irisFleur: fl, trameDePoints: ht, bordDegage: clear, tarseRenfle: peak, reglesPasse48EnEchec: fails }, null, 1));
console.log('artefacts ok', n, fl, ht, clear, peak, fails);
