/** Artefacts de la passe 45 : `npx tsx scripts/artefacts-eyes-pass45.ts [dossier]` puis `python3 scripts/eye-refs/compare_pass45.py [dossier]`.
 * « avant » = option `eyeFeatureVariation` absente (comportement historique), « apres » = `'auto'` : même graine, même visage, seules les feuilles de la passe 45 changent. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { eyeLatents, featureVariationPatch } from '../src/generation/eye-feature-variation';
import { pruneLidDetail } from '../src/generation/eye-lid-prune';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { renderEyePng } from './lib/eye-iris-atoms';

const OUT = process.argv[2] ?? 'artefacts/eyes-pass45'; mkdirSync(OUT, { recursive: true });
const OPT = { eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as const;
const face = (seed: number, scale: number, extra: Record<string, unknown> = {}): any => generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale }, ...OPT, ...extra } as never);
const png = (objects: unknown[], px: number): Buffer => new Resvg((compileScene({ width: 800, height: 800, background: '#f4ede6', objects } as never) as any).svg, { fitTo: { mode: 'width', value: px } }).render().asPng() as Buffer;
const eyes = (f: any): any[] => f.objects.filter((o: any) => o.kind === 'eye');
const AVANT: Record<string, unknown> = {}; const APRES = { eyeFeatureVariation: 'auto' };

// 1. têtes entières (échelle 1,6, avant / après) et gros plans de l'œil gauche : l'œil est ancré au canthus de l'hôte (`place`), il est donc rendu SEUL (même objet œil que dans le visage, sans transformation) à l'échelle 3,2
const solo = (o: any): any => { const e = JSON.parse(JSON.stringify(o)); delete e.transform; delete e.place; return { ...e, id: 'a' }; };
const HEADS = existsSync(`${OUT}/tete-36-apres.png`);   // relance : les têtes déjà rendues ne sont pas refaites (même graine, même résultat)
for (const seed of [1, 3, 8, 12, 23, 36]) for (const [m, extra] of [['avant', AVANT], ['apres', APRES]] as const) {
  if (!HEADS) writeFileSync(`${OUT}/tete-${seed}-${m}.png`, png(face(seed, 1.6, extra).objects, 1000));
  writeFileSync(`${OUT}/gros-${seed}-${m}.png`, renderEyePng(solo(eyes(face(seed, 3, extra))[0]), 3.2).png);
}

// 2. l'âge pilote l'usure : même visage (graine 12), persona 20 / 45 / 80 ans, œil gauche seul
for (const age of [20, 45, 80]) writeFileSync(`${OUT}/age-${age}.png`, renderEyePng(solo(eyes(face(12, 3, { ...APRES, persona: { sex: 'female', age } }))[0]), 3.2).png);

// 3. matrice usure × humidité sur UN œil (graine 12, œil gauche, latents imposés) : 9 gros plans
const e0 = eyes(face(12, 3))[0]; delete e0.transform; delete e0.place;   // œil isolé : ni transformation ni hôte du visage
const info: Record<string, unknown> = {};
for (const wear of [0, 0.5, 1]) for (const moist of [0, 0.5, 1]) {
  const withFeat = { ...e0, ...featureVariationPatch(12, 'shaded', e0, 768, undefined, { wear, moist }) }; const { eye, pruned } = pruneLidDetail(withFeat as never, { transform: { x: 500, y: 350, scale: 3.2 } });
  writeFileSync(`${OUT}/matrice-w${wear}-m${moist}.png`, renderEyePng({ ...(eye as object), id: 'a' } as never, 3.2).png); info[`wear${wear}-moist${moist}`] = { retire: pruned };
}
writeFileSync(`${OUT}/matrice.json`, JSON.stringify(info, null, 1));

// 4. décentrage nasal de la pupille : œil gauche, x = 0 / 0,035 / 0,07 (nez à droite de l'écran)
for (const x of [0, 35, 70]) { const e: any = JSON.parse(JSON.stringify(e0)); e.pupil = { ...e.pupil, center: { x: x / 1000, y: x ? 0.012 : 0 } }; writeFileSync(`${OUT}/decentre-${x}.png`, renderEyePng({ ...e, id: 'a' }, 3.2).png); }

if (process.env.PART === 'render') process.exit(0);   // PART=render : rendus seulement (reprenable) ; sans : + mesures de vérification
// 5. vérification G/A/S sur 60 visages × 2 yeux : règles en échec avant / après + part des feuilles remises à 0 par la vérification (pruneLidDetail)
const stat: Record<string, Record<string, number>> = { avant: {}, apres: {} }; const zero: Record<string, number> = {}; let n = 0;
for (let s = 1; s <= 60; s++) for (const [m, extra] of [['avant', AVANT], ['apres', APRES]] as const) for (const o of eyes(face(s, 3, extra))) {
  const spec = EyeSpec.parse({ ...o, id: 'e' }); for (const c of verifyEye(spec).checks.filter((c) => !c.ok)) { const k = `${c.severity}:${c.id}`; stat[m]![k] = (stat[m]![k] ?? 0) + 1; }
  if (m === 'apres') { n++; const md: any = o.microdetail; for (const [k, v] of Object.entries({ 'skinRelief.lines': md?.skinRelief?.lines, 'skinRelief.pores': md?.skinRelief?.pores, 'scleraTexture.mottling': md?.scleraTexture?.mottling, 'scleraTexture.grain': md?.scleraTexture?.grain, canthusLines: md?.canthusLines ? 1 : null })) if (md && (v === 0 || v == null)) zero[k] = (zero[k] ?? 0) + 1; }
}
const lat = Array.from({ length: 200 }, (_, i) => eyeLatents(i + 1)); const mean = (a: number[]): number => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3);
writeFileSync(`${OUT}/verification-g-a-s.json`, JSON.stringify({ yeuxApres: n, regleEnEchecAvant: stat.avant, regleEnEchecApres: stat.apres, feuillesAZeroOuNullApresVerification: zero, latents200graines: { wearMoyen: mean(lat.map((l) => l.wear)), moistMoyen: mean(lat.map((l) => l.moist)) } }, null, 1));
console.log('ok', n, 'yeux');
