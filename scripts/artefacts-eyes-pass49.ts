import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { PHOTO3_IRIS_FAMILIES, photoIrisFamily3 } from '../src/generation/eye-iris-families-photo3';
import { renderEyePng } from './lib/eye-iris-atoms';

/**
 * Artefacts de la passe 49 : pupilles multiples organiques (avant / après sur la base de `gros-3`), planche des silhouettes, emblèmes soleil / lune (réf. 45),
 * têtes entières (eyePreset 'full'), statistiques de vérification. Sortie : artefacts/eyes-pass49/.
 */
const OUT = 'artefacts/eyes-pass49'; mkdirSync(OUT, { recursive: true });
const solo = (o: any): any => { const c = JSON.parse(JSON.stringify(o)); delete c.transform; delete c.place; return { ...c, id: 'a' }; };
const face = (s: number, extra: Record<string, unknown> = {}): any => generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1.0 }, eyePreset: 'full', ...extra } as never);

// 1. pupilles multiples : base = œil 3 (trois disques plats de la passe 48), puis les leviers de la passe 49
const e3 = solo(face(3).objects.find((o: any) => o.kind === 'eye'));
const mp = (multiple: any, pupil: any = {}): any => ({ ...e3, pupil: { ...e3.pupil, ...pupil, multiple: { ...e3.pupil.multiple, ...multiple } } });
const DEEP = { core: '#06231a', coreSize: 0.75, focus: 0.35, coreOpacity: 0.9, rim: '#9be8c0', rimWidth: 0.1, rimOpacity: 0.5, shade: 0.4 };
const RS = { model: 'fixed', light: 0.5, follow: 0 };
const PM: [string, any][] = [
  ['0-avant', mp({})],
  ['1-maitresse-satellites', mp({ count: 3, layout: 'orbit', scale: 0.75, spread: 0.42, taper: 0.5, scatter: 0.4 }, { size: 0.34, depth: DEEP })],
  ['2-gouttes-orientees', mp({ count: 4, layout: 'orbit', scale: 0.8, spread: 0.45, taper: 0.45, aim: 0.9, scatter: 0.35, satellite: 'teardrop' }, { shape: 'round', size: 0.3, depth: DEEP })],
  ['3-lentilles-croissants', mp({ count: 3, layout: 'ring', scale: 0.8, spread: 0.4, taper: 0.3, aim: -0.6, scatter: 0.5, satellite: 'crescent' }, { shape: 'lens', size: 0.3, response: RS, depth: DEEP })],
  ['4-ligne-de-coeurs', mp({ count: 3, layout: 'line', scale: 0.8, taper: 0.5, aim: 0, scatter: 0.3, satellite: 'heart', spread: 0.4 }, { shape: 'round', size: 0.3, depth: DEEP })],
];
for (const [n, e] of PM) writeFileSync(`${OUT}/pupilles-${n}.png`, renderEyePng(e, 3.2).png);

// 2. iris de la photo 3 : chaque famille (réfs 41, 44, 45a, 45b) est UN iris à part, posé en bloc par `applyIrisPreset` ; 3 variantes DANS la famille (graines de variante 1 à 3), même enveloppe d'œil
const base = solo(face(12).objects.find((o: any) => o.kind === 'eye'));
for (const fam of PHOTO3_IRIS_FAMILIES) for (const k of [1, 2, 3]) {
  const e = applyIrisPreset(base, photoIrisFamily3(fam, mulberry32(k * 7919 + 3)), String(base.shape?.style ?? ''), false);
  writeFileSync(`${OUT}/iris-${fam}-v${k}.png`, renderEyePng({ ...e, id: 'a', seed: 1 } as any, 3.2).png);
}

// 3. têtes entières (eyePreset 'full') : on cherche des visages portant chaque iris de la photo 3, une pupille multiple organique, et la constellation variée de la réf. 10
const png = (svg: string, w: number): Buffer => new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng();
const eyeOf = (f: any): any => f.objects.find((o: any) => o.kind === 'eye');
const kindOf = (e: any): string | null => { const d = e.iris?.detail ?? {}; if (d.emblem?.moon > 0) return 'lune'; if (d.emblem?.disc > 0) return 'soleil'; if (d.halftone) return 'trame'; if ((e.pupil?.multiple?.count ?? 1) > 1) return 'pupilles-multiples'; if (d.constellation) return 'constellation'; return null; };
const found: Record<string, number[]> = {};
for (let sd = 1; sd <= 160; sd++) { const k = kindOf(eyeOf(face(sd))); if (k && (found[k] ??= []).length < 2) found[k]!.push(sd); }
const stats: Record<string, number[]> = found;
for (const [k, seeds] of Object.entries(found)) for (const sd of seeds) {
  const f = face(sd); const r: any = compileScene({ width: 800, height: 900, background: '#f4ede6', objects: f.objects } as never);
  writeFileSync(`${OUT}/tete-${k}-${sd}.png`, png(r.svg, 900)); writeFileSync(`${OUT}/gros-${k}-${sd}.png`, renderEyePng(solo(eyeOf(f)), 3.2).png);
}
// gros plan de la graine 3 (trois disques plats à la passe 48), tel que le moteur le tire maintenant
writeFileSync(`${OUT}/gros-3-apres.png`, renderEyePng(solo(eyeOf(face(3))), 3.2).png);
writeFileSync(`${OUT}/graines-trouvees.json`, JSON.stringify(stats, null, 1));
console.log(JSON.stringify(stats));
