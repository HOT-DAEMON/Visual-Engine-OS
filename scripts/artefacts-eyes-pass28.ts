import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { verifyEye } from '../src/verify/eye';
import { famEye } from './eye-refs/calibrate-atoms-lib';
import { makeKit } from './lib/artefacts-kit';
import { emeraldBefore28 } from './lib/eye-pass28-before';
import { irisRadialLum, irisTone, radialRms } from './lib/eye-iris-tone';

/**
 * Artefacts de la PASSE 28 : `npx tsx scripts/artefacts-eyes-pass28.ts`.
 *   01 : emerald (réf. 07) — référence / avant / après (croissant d'ombre `facets.shadeSide`, grappes `bubbles.cluster`) ;
 *   02 : cornée et peau — 03E (gloss, wear), 03H (contact), 07D (microrelief), 03C (limbe net) : éteint / allumé ;
 *   03 : canthi et paupière — 01B (dôme), 02C (relief de caroncule), 02G (liseré lacrymal) : éteint / allumé, gros plan ;
 *   04 : têtes entières (graines 23 et 7, de face et lacet 35°) avec toutes les feuilles de la passe 28 allumées.
 * Mesures : mesures.md, rapport.json.
 */
const OUT = 'artefacts/eyes-pass28'; mkdirSync(OUT, { recursive: true });
const { BG, cropPng, sheet } = makeKit(OUT);
const J = JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')); const M = (J.eyes ?? J) as any[];
const ref07 = M.find((x) => x.id === '07'); const refLum = ref07.radial.map((b: any) => b?.lum ?? null);
const eyeSvg = (e: any, k = 2.5, x = 280): string => { const r: any = compileScene({ width: 560, height: 480, background: BG, objects: [{ kind: 'eye', id: 'z', transform: { x, y: 244, scale: k }, ...e, eyebrow: null }] } as never); if (!r.ok) throw new Error(r.issues.join()); return r.svg; };
const micro = (e: any, m: any): any => ({ ...e, microdetail: { ...(e.microdetail ?? {}), ...m } });
const now: any = famEye('emerald-facets' as never); const before = emeraldBefore28();

// 01 — emerald
const t = (e: any) => irisTone(e); const tb = t(before); const tn = t(now);
const rep: any = { emerald: { avant: { lum: tb.lumMean, sombre: tb.darkShare, sat: tb.satPeaks, rms: +radialRms(irisRadialLum(before), refLum)!.toFixed(1) }, apres: { lum: tn.lumMean, sombre: tn.darkShare, sat: tn.satPeaks, rms: +radialRms(irisRadialLum(now), refLum)!.toFixed(1) }, reference: { lum: ref07.tone.lumMean, sombre: ref07.tone.darkShare, sat: ref07.tone.satPeaks } } };
sheet('01-emerald-avant-apres.png', [{ img: readFileSync('artefacts/eyes-pass12/refs/07-crop.png'), label: 'référence 07' }, { svg: eyeSvg(before), label: `avant (part sombre ${tb.darkShare})` }, { svg: eyeSvg(now), label: `après (part sombre ${tn.darkShare})` }], 400, 340, 3);

// 02 — cornée et peau (œil emerald, mêmes graines)
const cells02: [string, any, any][] = [
  ['07D microrelief cutané', micro(now, {}), micro(now, { skinRelief: { pores: 1, lines: 1, bump: 1 } })],
  ['03E gloss (arc spéculaire)', micro(now, {}), micro(now, { surface: { gloss: 1, wear: 0 } })],
  ['03E wear (cornée sèche)', micro(now, {}), micro(now, { surface: { gloss: 1, wear: 1 } })],
  ['03H contact des paupières', micro(now, {}), micro(now, { lidContact: { depth: 1, lower: 1, softness: 0.5 } })],
];
const withLimbal = (k: number): any => ({ ...now, iris: { ...now.iris, detail: { ...now.iris.detail, limbal: { width: 0.3, strength: 1, sharpness: k } } } });
cells02.push(['03C limbe : netteté 0 / 1', withLimbal(0), withLimbal(1)]);
sheet('02-cornee-et-peau.png', cells02.flatMap(([n, a, b]) => [{ svg: eyeSvg(a, 1.6), label: `${n} — éteint` }, { svg: eyeSvg(b, 1.6), label: `${n} — allumé` }]), 340, 292, 4);

// 03 — canthi et paupière (gros plan du canthus interne pour 02C / 02G)
const car = (e: any, relief: number): any => ({ ...e, canthi: { ...e.canthi, inner: { ...e.canthi?.inner, caruncle: 0.9, relief } } });
const upper = (e: any, u: any): any => ({ ...e, lids: { ...(e.lids ?? {}), upper: u } });
const zoom = (e: any): Buffer => cropPng(eyeSvg(e, 4, 560), 1, 0, 80, 440, 330);
sheet('03-canthi-et-paupiere.png', [
  { svg: eyeSvg(upper(now, null), 1.6), label: '01B paupière — éteinte' }, { svg: eyeSvg(upper(now, { bulge: 1, visibility: 1 }), 1.6), label: '01B paupière — bombement + visibilité 1' },
  { img: zoom(car(now, 0)), label: '02C caroncule — relief 0' }, { img: zoom(car(now, 1)), label: '02C caroncule — relief 1' },
  { img: zoom(micro(car(now, 0), { tearFilm: { wetness: 0.5, meniscus: 0.5, ridge: 0 } })), label: '02G bord lacrymal — ridge 0' }, { img: zoom(micro(car(now, 0), { tearFilm: { wetness: 0.5, meniscus: 0.5, ridge: 1 } })), label: '02G bord lacrymal — ridge 1' },
], 440, 330, 2);

// 04 — têtes entières, toutes les feuilles allumées
const head = (seed: number, yaw: number, on: boolean): string => {
  const g = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 400, scale: 1 } } as never); (g.objects[0] as any).face = { ...(g.objects[0] as any).face, headPose: { yawDeg: yaw } };
  for (const o of g.objects as any[]) if (o.kind === 'eye') {
    o.iris = { ...o.iris, ...Object.fromEntries(['material', 'layers', 'detail', 'lift', 'vibrance', 'glow', 'limbalRing'].filter((k) => now.iris[k] !== undefined).map((k) => [k, now.iris[k]])) }; o.highlights = now.highlights;
    if (on) { o.microdetail = { ...(o.microdetail ?? {}), skinRelief: { pores: 0.6, lines: 0.5, bump: 0.6 }, lidContact: { depth: 0.6, lower: 0.4, softness: 0.5 }, surface: { gloss: 0.7, wear: 0.1 }, tearFilm: { wetness: 0.5, meniscus: 0.5, ridge: 0.6 } }; o.lids = { ...(o.lids ?? {}), upper: { bulge: 0.6, visibility: 0.5 } }; o.canthi = { ...(o.canthi ?? {}), inner: { ...(o.canthi?.inner ?? {}), relief: 0.7 } }; }
  }
  const r: any = compileScene({ width: 800, height: 800, background: BG, objects: g.objects } as never); if (!r.ok) throw new Error(JSON.stringify(r.errors ?? r.issues)); return r.svg;
};
const heads = [[23, 0, false], [23, 0, true], [7, 35, false], [7, 35, true]].map(([s, y, on]) => ({ img: cropPng(head(s as number, y as number, on as boolean), 1.4, 200, 260, 400, 330), label: `graine ${s} · lacet ${y}° · feuilles 28 ${on ? 'allumées' : 'éteintes'}` }));
sheet('04-tetes-entieres.png', heads as any, 560, 462, 2);

// Rapport de vérification : toutes les feuilles allumées sur l'œil emerald
const full = micro(upper(car(now, 0.8), { bulge: 0.6, visibility: 0.5 }), { skinRelief: { pores: 0.6, lines: 0.5, bump: 0.6 }, lidContact: { depth: 0.6, lower: 0.4, softness: 0.5 }, surface: { gloss: 0.7, wear: 0.1 }, tearFilm: { wetness: 0.5, meniscus: 0.5, ridge: 0.6 } });
const v: any = verifyEye({ kind: 'eye', ...full, id: 'e' }); const ids = ['skin-', 'lid-contact', 'lid-surface', 'gloss', 'wear', 'dry-cornea', 'caruncle-relief', 'tear-ridge', 'limbal-sharpness'];
rep.verification = v.checks.filter((c: any) => ids.some((p) => c.id.startsWith(p))).map((c: any) => ({ id: c.id, couche: c.layer, ok: c.ok, valeur: +Number(c.value).toFixed(3), seuil: c.threshold ?? c.limit ?? null }));
writeFileSync(`${OUT}/rapport.json`, JSON.stringify(rep, null, 1));
const row = (k: string, o: any): string => `| ${k} | ${o.lum} | ${o.sombre} | ${o.sat} | ${o.rms ?? '—'} |`;
writeFileSync(`${OUT}/mesures.md`, `# Passe 28 — mesures\n\nEmerald (réf. 07) :\n\n| | luminance | part sombre | saturation (pics) | écart radial |\n|---|---|---|---|---|\n${row('référence', rep.emerald.reference)}\n${row('avant', rep.emerald.avant)}\n${row('après', rep.emerald.apres)}\n\nVérification (œil emerald, toutes les feuilles allumées) : ${rep.verification.filter((c: any) => !c.ok).length} contrôle(s) en échec sur ${rep.verification.length}.\n`);
console.log(JSON.stringify(rep.emerald), 'verif', rep.verification.length, 'échecs', rep.verification.filter((c: any) => !c.ok).map((c: any) => c.id));
