import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { famEye } from './eye-refs/calibrate-atoms-lib';
import { emeraldBefore, fireBefore } from './lib/eye-pass26-before';
import { makeKit } from './lib/artefacts-kit';
import { irisRadialLum, irisTone, radialRms } from './lib/eye-iris-tone';

/**
 * Artefacts de la PASSE 26 : `npx tsx scripts/artefacts-eyes-pass26.ts`.
 *   01 : emerald (réf. 07) et fire (réf. 10a) — référence / avant / après ;
 *   02 : profil radial de luminance (12 bandes) — référence, avant, après ;
 *   03 : facets.depth 0 / 0,5 / 1 et facets.lit (emerald, œil seul) ;
 *   04 : têtes entières (graines 23 et 7, de face et lacet 35°) portant l'iris emerald puis fire.
 * Mesures dans mesures.md et rapport.json.
 */
const OUT = 'artefacts/eyes-pass26'; mkdirSync(OUT, { recursive: true });
const { BG, png, cropPng, T, b64, sheet } = makeKit(OUT);
const M = JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')).eyes as any[];
const refLum = (id: string): (number | null)[] => M.find((x) => x.id === id).radial.map((b: any) => b?.lum ?? null);
const eyeSvg = (e: any, k = 2.5): string => { const r: any = compileScene({ width: 560, height: 480, background: BG, objects: [{ kind: 'eye', id: 'z', transform: { x: 280, y: 244, scale: k }, ...e, eyebrow: null }] } as never); if (!r.ok) throw new Error(r.issues.join()); return r.svg; };
const refPng = (id: string): Buffer => readFileSync(`artefacts/eyes-pass12/refs/${id}-crop.png`);
const withFacets = (e: any, f: any): any => ({ ...e, iris: { ...e.iris, detail: { ...e.iris.detail, facets: { ...e.iris.detail.facets, ...f } } } });

const pairs = [{ fam: 'emerald-facets', ref: '07', before: emeraldBefore(), now: famEye('emerald-facets' as never) }, { fam: 'fire-halo', ref: '10a', before: fireBefore(), now: famEye('fire-halo' as never) }];
const cells = pairs.flatMap((p) => [
  { img: refPng(p.ref), label: `${p.fam} — référence ${p.ref}` }, { svg: eyeSvg(p.before), label: `${p.fam} — avant (passe 25)` }, { svg: eyeSvg(p.now), label: `${p.fam} — après (passe 26)` }]);
sheet('01-references-avant-apres.png', cells as any, 560, 480, 3);

const rep: any = {}; let chart = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="760"><rect width="100%" height="100%" fill="#fff"/>`;
pairs.forEach((p, n) => {
  const ref = refLum(p.ref), bef = irisRadialLum(p.before), now = irisRadialLum(p.now); const y0 = 50 + n * 360;
  rep[p.fam] = { refId: p.ref, rmsAvant: +(radialRms(bef, ref) ?? NaN).toFixed(1), rmsApres: +(radialRms(now, ref) ?? NaN).toFixed(1), refLum: ref, avant: bef, apres: now, tonAvant: irisTone(p.before), tonApres: irisTone(p.now) };
  chart += T(20, y0 - 20, `${p.fam} — luminance moyenne par bande de rayon (0 = pupille, 1 = limbe) · écart à la réf. ${p.ref} : avant ${rep[p.fam].rmsAvant} → après ${rep[p.fam].rmsApres}`, 14);
  chart += `<rect x="60" y="${y0}" width="800" height="270" fill="none" stroke="#999"/>`;
  [['#222', ref, 'référence'], ['#c0392b', bef, 'avant'], ['#1e8449', now, 'après']].forEach(([c, arr, name], i) => {
    const pts = (arr as (number | null)[]).map((v, k) => (v == null ? null : `${60 + (k + 0.5) * (800 / 12)},${y0 + 270 - (v / 260) * 270}`)).filter(Boolean).join(' ');
    chart += `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="3"/>` + T(70 + i * 120, y0 + 292, `■ ${name}`, 13).replace('fill="#222"', `fill="${c}"`);
  });
});
writeFileSync(`${OUT}/02-profil-radial.png`, png(chart + '</svg>'));

const em: any = famEye('emerald-facets' as never);
sheet('03-facets-depth.png', [0, 0.5, 1].map((d) => ({ svg: eyeSvg(withFacets(em, { depth: d })), label: `facets.depth = ${d}` })).concat([{ svg: eyeSvg(withFacets(em, { depth: 1, lit: '#ffd24a' })), label: 'depth = 1, lit = #ffd24a (jaune)' }]) as any, 560, 480, 2);

const head = (seed: number, yaw: number, fam: string): string => {
  const g = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 400, scale: 1 } } as never); (g.objects[0] as any).face = { ...(g.objects[0] as any).face, headPose: { yawDeg: yaw } };
  const f: any = famEye(fam as never);
  for (const o of g.objects as any[]) if (o.kind === 'eye') { o.iris = { ...o.iris, ...Object.fromEntries(['material', 'layers', 'detail', 'lift', 'vibrance', 'glow', 'limbalRing'].filter((k) => f.iris[k] !== undefined).map((k) => [k, f.iris[k]])) }; o.highlights = f.highlights; }
  const r: any = compileScene({ width: 800, height: 800, background: BG, objects: g.objects } as never); if (!r.ok) throw new Error(JSON.stringify(r.errors ?? r.issues)); return r.svg;
};
const heads = [['emerald-facets', 23, 0], ['emerald-facets', 7, 35], ['fire-halo', 23, 0], ['fire-halo', 7, 35]].map(([f, s, y]) => ({ img: cropPng(head(s as number, y as number, f as string), 1.4, 200, 260, 400, 330), label: `${f} · graine ${s} · lacet ${y}°` }));
sheet('04-tetes-entieres.png', heads as any, 560, 462, 2);
writeFileSync(`${OUT}/rapport.json`, JSON.stringify(rep, null, 1));
writeFileSync(`${OUT}/mesures.md`, `# Passe 26 — mesures\n\nProfil radial (écart quadratique, bandes ≥ 0,2 R) :\n\n| famille | avant | après |\n|---|---|---|\n${Object.entries(rep).map(([k, v]: any) => `| ${k} | ${v.rmsAvant} | ${v.rmsApres} |`).join('\n')}\n`);
console.log(JSON.stringify(Object.fromEntries(Object.entries(rep).map(([k, v]: any) => [k, [v.rmsAvant, v.rmsApres]]))));
