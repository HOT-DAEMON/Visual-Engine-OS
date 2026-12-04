/** Itération 19 : images brutes des planches (PNG dans /tmp/art19/<planche>/, légendes et mesures dans <planche>.json). Usage : tsx artefacts-shots.ts <01|02|03|04|05> [lacet…]. Les planches sont assemblées par `assemble-sheets.py`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { backFigure, backPng, T } from '../lib/figure-back';
import { bodyHost, BG } from '../lib/body-host';
import { skinPick } from '../lib/skin-pick';
import { backTint } from '../lib/tint-back';
import { facingImageMeasure, verifyFacingImage } from '../../src/verify/facing-image';
import { headNeckAlignMeasure, verifyHeadNeckAlignment } from '../../src/verify/head-neck-alignment';
import { neckInterior } from '../../src/verify/neck-interior';
import { neckRaiseFor } from '../../src/body/head-back';
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { gbufferOf } from '../../src/body/volume/pixel';
import { SKIN_TINT_DE_MAX, profileWindows, skinTintMeasureMasked } from '../../src/verify/skin-tint';
const sheet = process.argv[2] ?? '01', extra = process.argv.slice(3).map(Number), dir = `/tmp/art19/${sheet}`, VB = '60 20 200 200', FULL = '40 -10 300 330', OUT: Array<{ file: string; caption: string; lines: string[] }> = [];
mkdirSync(dir, { recursive: true });
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number], rgbOf = (s: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as [number, number, number];
const rast = (svg: string) => { const r = new Resvg(svg).render(); return { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }; };
const save = (name: string, f: ReturnType<typeof backFigure>, caption: string, lines: string[]): void => { writeFileSync(`${dir}/${name}.png`, backPng(f)); OUT.push({ file: `${name}.png`, caption, lines }); };
const cfg = { skinAnchor: 'seam' as const, neckTopFlat: 1, neckForward: 'auto' as const, vol: { torso: { neckLean: 1 } } };
if (sheet === '01') for (const yaw of extra.length ? extra : [135, 180]) for (const flat of [0, 1]) {
  const arch = 'adultMale', seed = 11, H = bodyHost(seed), aB = { ...H.a, chinY: H.a.chinY - neckRaiseFor(yaw) * H.a.h }, set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, aB, { torso: { neckLean: 1, neckTopFlat: flat } } as never), ni = neckInterior(gbufferOf(set, { skin: H.skin, heightPx: 1400, camera: { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'ni' } as never));
  const f = backFigure(arch, seed, yaw, VB, 900, 'auto', { ...cfg, neckTopFlat: flat }), t = backTint(f, seed, VB);
  save(`${yaw}-flat${flat}`, f, `${yaw}° · neckTopFlat = ${flat}`, [`intérieur du cou visible : ${ni.interior} px, ${ni.maxRows} rangées de haut (${ni.ok ? 'OK' : 'ÉCHEC'}, seuil 3)`, `teinte nuque / cou : ${t.dE76 === null ? 'non concluant' : `ΔE ${t.dE76.toFixed(2)}`}`]);
}
if (sheet === '02') for (const yaw of extra.length ? extra : [45, 90]) for (const anchor of [true, 'seam'] as const) {
  const seed = 3, f = backFigure('adultMale', seed, yaw, FULL, 900, 'auto', { noHeadNeck: true, noClip: true, neckTopFlat: 1, neckForward: 'auto', skinAnchor: anchor, vol: { torso: { neckLean: 1 } } }), a = bodyHost(seed).a, img = rast(f.svg), w = profileWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), a.h * T.scale * 3, Math.max(yaw, 20), 1), pick = skinPick(f, FULL, 900), cr = w.body.x1 - w.body.x0;
  const m = skinTintMeasureMasked({ img, ...w, bodyPick: pick }), h = skinTintMeasureMasked({ img, face: w.face, body: { x0: w.body.x0 - Math.round(cr * 0.6), x1: w.body.x1 + Math.round(cr * 0.6), y0: w.body.y0 + Math.round(0.04 * a.h * T.scale * 3), y1: w.body.y1 + Math.round(0.08 * a.h * T.scale * 3) }, bodyPick: pick });
  const g = backFigure('adultMale', seed, yaw, VB, 900, 'auto', { noHeadNeck: true, noClip: true, neckTopFlat: 1, neckForward: 'auto', skinAnchor: anchor, vol: { torso: { neckLean: 1 } } });
  save(`${yaw}-${anchor === true ? 'face' : 'seam'}`, g, `${yaw}° · ancrage ${anchor === true ? 'de face (itération 16)' : 'de couture (itération 19)'}`, [`ΔE peau cou / joue, fenêtre de mesure : ${m.dE.toFixed(2)} (seuil ${SKIN_TINT_DE_MAX})`, `fenêtre de contrôle (hors réglage) : ${h.dE.toFixed(2)}`, `visage ${m.face.join(',')} · cou ${m.body.join(',')}`]);
}
if (sheet === '03') for (const [name, nf] of [['plumb', 'plumb'], ['limite', { gapH: 0.114 }], ['avance', { gapH: 0.25 }]] as Array<[string, 'plumb' | { gapH: number }]>) {
  const seed = 11, H = bodyHost(seed), f = backFigure('elderMale', seed, 90, FULL, 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: 'seam', neckTopFlat: 1, neckForward: nf, vol: { torso: { neckLean: 1 } } }), r = (svg: string) => rast(svg), m = headNeckAlignMeasure(r(f.compose(false, true)), r(f.compose(true, false)), bg, H.a.h * T.scale * 3, 90), c = verifyHeadNeckAlignment(m, 90);
  const g = backFigure('elderMale', seed, 90, '40 -10 300 250', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: 'seam', neckTopFlat: 1, neckForward: nf, vol: { torso: { neckLean: 1 } } });
  save(name, g, `elderMale · écart oreille – acromion cible ${name === 'plumb' ? '0 (à l\'aplomb)' : name === 'limite' ? '0,114 h (limite normale)' : '0,25 h (avance de tête marquée)'}`, [`recul appliqué ${f.neckForward.toFixed(3)} h (négatif = avance)`, `menton devant la gorge : ${m.offsetH === null ? 'n/d' : m.offsetH.toFixed(3)} h → ${c.status}`]);
}
if (sheet === '04') for (const yaw of extra.length ? extra : [45, 90, 135]) for (const old of [false, true]) {
  const seed = 3, H = bodyHost(seed), f = backFigure('adultMale', seed, yaw, FULL, 900, 'auto', { noHeadNeck: true, noClip: true, ...(old ? { headYaw: yaw } : {}) }), m = facingImageMeasure(rast(f.compose(false, true)), bg, rgbOf(H.skin), H.a.h * T.scale * 3, yaw), c = verifyFacingImage(m, yaw);
  const g = backFigure('adultMale', seed, yaw, VB, 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: 'seam', neckTopFlat: 1, ...(old ? { headYaw: yaw } : { }), vol: { torso: { neckLean: 1 } } });
  save(`${yaw}-${old ? 'ancienne' : 'corrigee'}`, g, `${yaw}° · orientation ${old ? 'ANCIENNE (même lacet)' : 'corrigée (itération 18)'}`, [`peau ${m.skinOffsetH === null ? 'n/d' : m.skinOffsetH.toFixed(3)} h · sclérotique ${m.scleraOffsetH === null ? 'absente' : m.scleraOffsetH.toFixed(3)} h`, `contrôle d'image : ${c.status}`]);
}
if (sheet.startsWith('05')) for (const [arch, seed] of [['adultMale', 3], ['elderMale', 11], ['child', 11]] as Array<[string, number]>) for (const yaw of extra.length ? extra : [45, 90, 135, 180]) {
  const prof = sheet === '05a', f = backFigure(arch, seed, yaw, VB, 900, 'auto', { ...cfg, ...(prof ? { noHeadNeck: true, noClip: true } : {}) });
  save(`${arch}-${seed}-${yaw}`, f, `${arch} · hôte ${seed} · ${yaw}°`, [`recul de la tête ${f.neckForward.toFixed(3)} h · ${prof ? 'profil : cou de la tête et découpage désactivés' : 'dos : cou de la tête et découpage actifs'}`]);
}
writeFileSync(`/tmp/art19/${sheet}.json`, JSON.stringify(OUT, null, 1)); console.log(JSON.stringify({ sheet, images: OUT.length }));
