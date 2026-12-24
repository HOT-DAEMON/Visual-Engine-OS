/** Preuves visuelles du moteur volumétrique : `npx tsx scripts/artefacts-mouth3d.ts gros-plan|variations|tete|avant-apres|anim`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { board } from './lib/board';
import { animate, express, EXPRESSIONS, generateMouth, renderMouth, SKINS, type ExpressionName, type Mouth3DInput, type ViewOptions } from '../src/mouth3d';
import { encodeApng } from '../src/mouth3d/render/apng';
import { generateRandomProfile } from '../src/generation/random-skull';
import { headSpecFromProfile } from '../src/head-turntable/engines/from-face';
import { defaultFrame, type HeadTurnSpec, type View } from '../src/head-turntable';
import { fromFaceMouth, renderHeadWithMouth } from '../src/mouth3d';
import { cell } from './lib/board';

const OUT = 'artefacts/mouth3d';
mkdirSync(OUT, { recursive: true });
type Case = readonly [string, Mouth3DInput, ViewOptions?];
const save = (file: string, title: string, cases: readonly Case[], cols: number, w = 420, h = 320): void => {
  const t = Date.now();
  writeFileSync(`${OUT}/${file}`, board(title, cases.map(([label, q, o]) => ({ label, png: renderMouth(q, { width: w, height: h, ...o }).png })), cols, w, h));
  console.log(file, ((Date.now() - t) / 1000).toFixed(0), 's');
};
const set = process.argv[2] ?? 'gros-plan';
const teethShow: Mouth3DInput = { muscles: { smile: 0.8, part: 0.8 }, jaw: { open: 0.14 } };

if (set === 'gros-plan') {
  save('01-etats.png', 'Bouche volumétrique : une seule géométrie, du repos à l’ouverture maximale', [
    ['repos', {}], ['entrouverte', { jaw: { open: 0.22 } }], ['ouverte', { jaw: { open: 0.55 }, saliva: { state: 'wet' } }],
    ['sourire large', express({}, [{ name: 'broadSmile' }])], ['rire', express({}, [{ name: 'laugh' }])], ['ouverture maximale', { jaw: { open: 1 }, tongue: { lift: 0.1 } }, { span: 100, focusY: 13 }],
  ], 3, 480, 380);
  save('02-levres.png', 'Lèvres : volume, épaisseurs, projection, arc de Cupidon, moue, âge', [
    ['fines', { lips: { upper: 4, lower: 6 } }], ['pleines', { lips: { upper: 11, lower: 14, projection: 0.6 } }], ['supérieure dominante', { lips: { balance: 0.9 } }], ['inférieure dominante', { lips: { balance: -0.9 } }],
    ['arc marqué', { lips: { cupid: 1, cupidWidth: 0.8, tubercle: 1, upper: 10 } }], ['arc effacé', { lips: { cupid: 0, tubercle: 0 }, cheeks: { philtrum: 0.1 } }], ['plis et âge', { lips: { upper: 5.5, lower: 7.5, furrows: 1, curve: -0.3 }, cheeks: { nasolabial: 1, fat: 0.1 }, look: { gloss: 0 }, saliva: { state: 'dry' } }], ['asymétrie', { lips: { asymmetry: 1 }, muscles: { smileR: 0.6 }, cheeks: { asymmetry: 0.8 } }],
    ['projection 3/4', { lips: { projection: 1, eversion: 0.7 } }, { yaw: 55 }], ['rétrusion 3/4', { lips: { projection: -1, eversion: -0.7 } }, { yaw: 55 }], ['moue 3/4', { muscles: { pucker: 1 } }, { yaw: 55 }], ['profil', { lips: { projection: 0.5 } }, { yaw: 85, focusY: 9 }],
  ], 4, 360, 280);
  save('03-mandibule.png', 'Mandibule : pivot condylien puis translation, propulsion, latéralité, serrage', [
    ['open 0', teethShow], ['open 0,25', { jaw: { open: 0.25 } }], ['open 0,5', { jaw: { open: 0.5 } }], ['open 0,75', { jaw: { open: 0.75 } }],
    ['propulsion', { jaw: { open: 0.18, protrude: 1 }, muscles: { part: 0.6 } }], ['latéralité gauche', { jaw: { open: 0.18, lateral: -1 }, muscles: { part: 0.8 } }], ['serrage', { jaw: { clench: 1 }, muscles: { part: 1, stretch: 0.6 } }], ['lèvres closes, mâchoire ouverte', { jaw: { open: 0.4 }, muscles: { seal: 1 } }],
  ], 4, 360, 300);
}
if (set === 'variations') {
  const fam = ['natural', 'square', 'round', 'triangular', 'shark', 'continuous', 'spaced', 'irregular', 'exaggerated'] as const;
  save('04-familles-dents.png', 'Familles de denture (distributions par rang, dents individuelles sur arcade)', fam.map((f): Case => [f, { ...teethShow, teeth: { family: f } }]), 3, 420, 300);
  save('05-dent-par-dent.png', 'Chaque dent se règle seule (notation FDI) sans toucher aux autres', [
    ['référence', teethShow], ['11 fracturée', { ...teethShow, teeth: { each: { '11': { chip: 0.9 } } } }], ['21 tournée et vestibulée', { ...teethShow, teeth: { each: { '21': { turn: 35, buccal: 2 } } } }],
    ['12 et 22 absentes', { ...teethShow, teeth: { each: { '12': { missing: true }, '22': { missing: true } } } }], ['canines pointues et longues', { ...teethShow, teeth: { each: { '13': { point: 1, height: 0.8 }, '23': { point: 1, height: 0.8 } } } }], ['diastème, usure, jaunissement', { ...teethShow, teeth: { diastema: 3, wear: 0.8, yellowing: 0.8 } }],
  ], 3, 420, 300);
  const g = (p: Record<string, unknown>): Mouth3DInput => ({ muscles: { smile: 0.5, upperRaise: 1, part: 0.8, lowerDepress: 0.5 }, jaw: { open: 0.16 }, gums: p });
  save('06-gencives.png', 'Gencives : marge, papilles, feston, récession, inflammation', [['saine', g({})], ['papilles hautes, marge épaisse', g({ papilla: 1, margin: 1 })], ['récession', g({ recession: 0.9 })], ['inflammation', g({ inflammation: 1, margin: 1, stipple: 0 })]], 4, 360, 280);
  const s = (p: Record<string, unknown>): Mouth3DInput => ({ jaw: { open: 0.55 }, muscles: { smile: 0.3 }, saliva: p });
  save('07-salive.png', 'Salive : sèche → humide → accumulation → filaments → gouttes → écoulement ; la gravité reste verticale', [
    ['sèche', s({ state: 'dry' })], ['humide', s({ state: 'wet' })], ['filaments lèvres', s({ state: 'strings' })], ['filaments rompus', s({ state: 'strings', breakLength: 8 })],
    ['gouttes', s({ state: 'drops' })], ['accumulation', s({ state: 'pooling' })], ['écoulement', s({ state: 'flowing' })], ['écoulement, tête à 35°', s({ state: 'flowing' }), { roll: 35 }],
  ], 4, 360, 300);
  save('08-expressions.png', 'Expressions = actions musculaires composables (FACS), sur une même anatomie', (Object.keys(EXPRESSIONS) as ExpressionName[]).map((n): Case => [n, express({ saliva: { state: 'light' } }, [{ name: n }])]), 6, 300, 250);
  save('09-variete.png', 'Variété corrélée : 24 graines (âge, plénitude, projection, hygiène, format liés entre eux)', Array.from({ length: 24 }, (_, i): Case => { const seed = 101 + i, m = generateMouth(seed); return [`graine ${seed} · âge ${m.latents.age.toFixed(2)} · santé ${m.latents.health.toFixed(2)}`, i % 2 ? express(m.mouth, [{ name: 'broadSmile' }]) : m.mouth]; }), 6, 300, 240);
  const views: Case[] = [];
  for (const pitch of [-30, 0, 30]) for (const yaw of [-90, -60, -30, 0, 30, 60, 90]) views.push([`lacet ${yaw}° · tangage ${pitch}°`, { jaw: { open: 0.45 }, muscles: { smile: 0.5 } }, { yaw, pitch }]);
  save('10-rotations-gros-plan.png', 'Rotations du même volume (aucun dessin par angle)', views, 7, 250, 210);
}
if (set === 'anim') {
  const phones = [['sil', 0.08], ['m', 0.11], ['a', 0.17], ['m', 0.1], ['a', 0.2], ['sil', 0.08], ['f', 0.11], ['i', 0.14], ['l', 0.09], ['o', 0.18], ['s', 0.11], ['ou', 0.2], ['th', 0.12], ['a', 0.14], ['sil', 0.16]] as const;
  let start = 0;
  const timed = phones.map(([p, dur]) => { const x = { p, start, dur }; start += dur; return x; });
  const frames = animate(express({ look: { skin: SKINS[1] } }, [{ name: 'smile', intensity: 0.25 }]), timed, 20);
  const rendered = frames.map((f) => renderMouth(f.mouth, { width: 360, height: 280 }));
  writeFileSync(`${OUT}/11-parole.apng.png`, encodeApng(360, 280, rendered.map((r) => r.rgba), 20));
  writeFileSync(`${OUT}/12-parole-visemes.png`, board('Parole « mama · filosou · tha » : images aux centres des phonèmes (coarticulation)', timed.filter((p) => p.p !== 'sil').map((p) => { const i = Math.round((p.start + p.dur / 2) * 20); return { png: rendered[i]!.png, label: `/${p.p}/ à ${(i / 20).toFixed(2)} s` }; }), 5, 360, 280));
}

const head = (seed: number): HeadTurnSpec => headSpecFromProfile(generateRandomProfile(seed), undefined, { knots: [[0, -1], [180, -1]] });
const frame = defaultFrame(440);
const heads = (file: string, title: string, cases: readonly (readonly [string, HeadTurnSpec, Mouth3DInput, View])[], cols: number): void => {
  const t = Date.now();
  writeFileSync(`${OUT}/${file}`, board(title, cases.map(([label, spec, q, view]) => ({ label, png: renderHeadWithMouth(spec, q, view, { frame }).png })), cols, frame.w, frame.h));
  console.log(file, ((Date.now() - t) / 1000).toFixed(0), 's');
};
if (set === 'tete') {
  const spec = head(7), laugh = express({}, [{ name: 'laugh' }]);
  const cases: [string, HeadTurnSpec, Mouth3DInput, View][] = [];
  for (const pitch of [-25, 0, 25]) for (const yaw of [-90, -60, -30, 0, 30, 60, 90]) cases.push([`lacet ${yaw}° · tangage ${pitch}°`, spec, laugh, { yaw, pitch }]);
  heads('13-tete-lacet-tangage.png', 'Tête entière : bouche volumétrique sous lacet et tangage (caméra de la tête rotative)', cases, 7);
  heads('14-tete-roulis.png', 'Tête entière : roulis (avec filaments, la gravité reste verticale)', [-30, -15, 0, 15, 30].map((roll) => [`roulis ${roll}°`, spec, { jaw: { open: 0.6 }, saliva: { state: 'strings' } }, { yaw: 20, pitch: 0, roll }]), 5);
  const names = ['smile', 'broadSmile', 'laugh', 'sadness', 'anger', 'surprise', 'disgust', 'yuck', 'kiss', 'puffed', 'contempt', 'shout'] as const;
  heads('15-tete-expressions.png', 'Tête entière : expressions par actions musculaires', names.map((n) => [n, spec, express({}, [{ name: n }]), { yaw: 15, pitch: 0 }]), 6);
  heads('16-tetes-variees.png', 'Plusieurs têtes du générateur, chacune avec sa bouche (FaceParams → 3D) : repos, sourire, parole', [7, 21, 33, 48, 64, 90].flatMap((seed) => {
    const p = generateRandomProfile(seed), s = head(seed), base = fromFaceMouth(p.face.params);
    return [[`graine ${seed} · repos`, s, base, { yaw: 0, pitch: 0 }], [`graine ${seed} · sourire`, s, express(base, [{ name: 'broadSmile' }]), { yaw: 25, pitch: 0 }], [`graine ${seed} · « o »`, s, express(base, [{ name: 'surprise', intensity: 0.6 }]), { yaw: -35, pitch: 0 }]] as [string, HeadTurnSpec, Mouth3DInput, View][];
  }), 6);
}
if (set === 'avant-apres') {
  const M = { lips: { mode: 'detailed' }, finish: { preset: 'gloss', palette: 'rose', sculpt: { mode: 'on' } }, dentition: { mode: 'individual' }, oral: { mode: 'anatomical' }, shape: { preset: 'softRound' } };
  const old = (patch: Record<string, unknown>, deform?: Record<string, unknown>): Buffer => cell({ seed: 321, focus: 'mouth', patch: { anatomyEngine: 'structured', mouth: { ...M, ...patch }, ...(deform ? { deform } : {}) } }, 480, 360).png;
  const rows: [string, Buffer, Mouth3DInput][] = [
    ['ouverte', old({ open: 0.6 }), { jaw: { open: 0.55 } }],
    ['sourire denté', old({ open: 0.6, gums: 0.9, curve: 0.8, aperture: { span: 0.9 } }, { expression: { smile: 0.8 } }), express({}, [{ name: 'broadSmile' }])],
    ['grande, langue', old({ open: 1, tongue: 0.8 }), { jaw: { open: 0.85 }, tongue: { lift: 0.5 } }],
  ];
  writeFileSync(`${OUT}/00-avant-apres.png`, board('Avant (moteur 2D, gauche) · après (volumétrique, droite)', rows.flatMap(([label, before, q]) => [{ label: `avant · ${label}`, png: before }, { label: `après · ${label}`, png: renderMouth(q, { width: 480, height: 360 }).png }]), 2, 480, 360));
}
