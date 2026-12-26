/** Preuves visuelles : `npx tsx scripts/artefacts-mouth3d-v2.ts gros-plan|fonctions|vues|temps|mouvements|tetes|compare`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { board, cell } from './lib/board';
import { animate, animateSaliva, chew, express, fromFaceMouth, renderHeadWithMouth, renderMouth, SKINS, tremor, type Mouth3DInput, type ViewOptions } from '../src/mouth3d';
import { encodePngRgba } from '../src/core/png';
import { encodeApng } from '../src/mouth3d/render/apng';
import { LIP_FINISHES, LIP_REPRESENTATIONS } from '../src/schema/face-mouth-ext';
import { PALETTE_NAMES } from '../src/schema/face-mouth-ext2';
import { generateRandomProfile } from '../src/generation/random-skull';
import { headSpecFromProfile } from '../src/head-turntable/engines/from-face';
import { defaultFrame, renderHead, type HeadTurnSpec, type View } from '../src/head-turntable';

const OUT = 'artefacts/mouth3d-v2';
mkdirSync(OUT, { recursive: true });
type Case = readonly [string, Mouth3DInput, ViewOptions?];
const write = (file: string, title: string, cells: { label: string; png: Buffer }[], cols: number, w: number, h: number): void => { writeFileSync(`${OUT}/${file}`, board(title, cells, cols, w, h)); console.log(file); };
const save = (file: string, title: string, cases: readonly Case[], cols: number, w = 420, h = 340, base: ViewOptions = {}): void =>
  write(file, title, cases.map(([label, q, o]) => ({ label, png: renderMouth(q, { width: w, height: h, ...base, ...o }).png })), cols, w, h);
const set = process.argv[2] ?? 'gros-plan';
const smile = express({}, [{ name: 'broadSmile' }]), low: ViewOptions = { span: 100, focusY: 8 };

if (set === 'gros-plan') {
  save('01-gros-plans.png', 'Gros plans avec nez : ailes, narines, philtrum ; incisives claires ; molaires en retrait', [
    ['repos', {}], ['ouverte', { jaw: { open: 0.55 }, saliva: { state: 'wet' } }], ['ouverture maximale', { jaw: { open: 1 }, tongue: { lift: 0.1 } }, low],
    ['sourire large', smile], ['rire', express({}, [{ name: 'laugh' }])], ['langue tirée', express({}, [{ name: 'yuck' }]), low],
  ], 3, 480, 400);
  const t = (tongue: Record<string, unknown>, open = 0.75): Mouth3DInput => ({ jaw: { open }, tongue });
  save('02-langue.png', 'Langue : bombé du dos, sillon, bourrelets, papilles, pointe, torsion', [
    ['dos plat (0)', t({ dorsum: 0 })], ['dos bombé (1)', t({ dorsum: 1 })], ['sillon marqué', t({ groove: 1 })], ['torsion', t({ twist: 1, out: 0.6 }, 0.55)],
    ['relevée', t({ lift: 0.8 })], ['enroulée vers le haut', t({ curl: 1, out: 0.4 }, 0.55)], ['tirée, pointue', t({ out: 1, point: 1 }, 0.5)], ['papilles fortes', t({ papillae: 1, out: 0.7 }, 0.5)],
  ], 4, 360, 320, low);
}
if (set === 'fonctions') {
  save('03-modes-graphiques.png', 'Huit modes graphiques : la même géométrie, huit écritures (repos puis bouche ouverte)',
    [0, 0.35].flatMap((open) => LIP_REPRESENTATIONS.map((mode): Case => [mode, { jaw: { open }, repr: { mode }, look: { style: 'cel' } }])), 8, 250, 200, { span: 72, focusY: 0 });
  save('04-finitions.png', 'Huit finitions, dégradé, liner, sécheresse', [
    ...LIP_FINISHES.filter((f) => f !== 'natural').map((preset): Case => [preset, { finish: { preset, palette: 'red' } }]), ['natural', { finish: { palette: 'red' } }],
    ['dégradé centre clair', { finish: { palette: 'peach', gradient: { to: '#8f1628', amount: 0.9 } } }], ['liner', { finish: { palette: 'nude', liner: { color: '#6b2030', opacity: 1, width: 0.5 } } }], ['deux teintes', { finish: { upperColor: '#7a1832', lowerColor: '#d9536a' } }], ['sec et gercé', { finish: { surface: { dryness: 1, grain: 0.4 } }, saliva: { state: 'dry' } }],
  ], 4, 320, 230, { span: 66, focusY: 0 });
  save('05-palettes.png', 'Les 22 palettes du contrat 2D (source unique)', PALETTE_NAMES.map((palette): Case => [palette, { finish: { palette } }]), 6, 250, 170, { span: 62, focusY: 0 });
  save('06-morphologie.png', 'Fente, affaissement, vermillon, commissures, menton, dents de sagesse, visibilité', [
    ['fente 0,3', { lips: { cleft: { amount: 0.3 } } }], ['fente 0,7', { lips: { cleft: { amount: 0.7, scar: 0.8 } } }], ['fente à droite, ouverte', { jaw: { open: 0.3 }, lips: { cleft: { amount: 0.7, offset: 1 } } }], ['affaissée', { lips: { sag: 1 } }],
    ['vermillon réduit', { lips: { vermilion: { height: 0 } } }], ['vermillon étendu', { lips: { vermilion: { height: 1, border: 1 } } }], ['commissures creusées', { lips: { cornerDepth: 1 } }], ['menton fuyant, lèvres scellées', { cheeks: { chin: -1 }, muscles: { seal: 1 } }, { yaw: 70 }],
    ['menton saillant', { cheeks: { chin: 1 } }, { yaw: 70 }], ['32 dents', { jaw: { open: 0.8 }, teeth: { wisdom: true } }, { pitch: -28 }], ['sans reflet ni sillons', { vis: { gloss: { geo: 0 }, furrows: { geo: 0 } } }], ['philtrum et arc accentués', { vis: { philtrum: { intensity: 1 }, cupid: { intensity: 1 } } }],
  ], 4, 320, 270);
}
if (set === 'vues') {
  const q: Mouth3DInput = { jaw: { open: 0.45 }, muscles: { smile: 0.5 } }, views: Case[] = [];
  for (const pitch of [-30, 0, 30]) for (const yaw of [-90, -55, -25, 0, 25, 55, 90]) views.push([`lacet ${yaw}° · tangage ${pitch}°`, q, { yaw, pitch }]);
  save('07-rotations.png', 'Rotations du même volume : le nez et l’arrière de la tête tiennent à tous les angles', views, 7, 270, 240);
  save('08-perspective.png', 'Perspective : orthographique, 350 mm (portrait), 180 mm (très près)', [0, 40].flatMap((yaw) => [undefined, 350, 180].map((distance): Case => [`lacet ${yaw}° · ${distance ? `${distance} mm` : 'orthographique'}`, q, distance ? { yaw, distance } : { yaw }])), 3, 420, 340);
  save('09-eclairages.png', 'Éclairages : réglé, frontal, latéral, zénithal, contre-plongée, contre-jour (avec émail translucide), dramatique',
    ([['custom', {}], ['frontal', {}], ['lateral', {}], ['top', {}], ['under', {}], ['backlit', { enamelLight: 0.7 }], ['dramatic', {}], ['custom', { bounce: 1 }]] as const).map(([preset, extra], i): Case => [i === 7 ? 'reflet de langue fort' : preset, { jaw: { open: 0.45 }, look: { preset, ...extra } }]), 4, 360, 310);
}
if (set === 'temps') {
  const poses = [0, 0.05, 0.12, 0.25, 0.4, 0.55, 0.7, 0.8, 0.5, 0.2, 0, 0.15];
  const frames = poses.flatMap((open, i) => Array.from({ length: 3 }, (_, k): Mouth3DInput => ({ jaw: { open: open + ((poses[i + 1] ?? open) - open) * (k / 3) }, muscles: { smile: 0.25 }, saliva: { state: 'strings', breakLength: 22, strings: 4, stringRadius: 0.6, droplets: 6 } })));
  const states = animateSaliva(frames, 12);
  const rendered = frames.map((f, i) => renderMouth(f, { width: 360, height: 300, saliva: states[i]! }));
  writeFileSync(`${OUT}/10-salive.apng.png`, encodeApng(360, 300, rendered.map((r) => r.rgba), 12));
  write('11-salive-images.png', 'Salive dans le temps : étirement, rupture, rétraction, gouttes, reformation au contact', rendered.map((r, i) => ({ label: `t = ${(i / 12).toFixed(2)} s · ${states[i]!.strands.filter((s) => !s.broken).length} filaments`, png: r.png })).filter((_, i) => i % 3 === 0), 6, 360, 300);
}
if (set === 'mouvements') {
  write('12-mouvements.png', 'Mastication (cycle en goutte d’eau), tremblement, caricature', [
    ...[0, 0.19, 0.38, 0.57].map((t) => ({ label: `mastication ${t.toFixed(2)} s`, png: renderMouth(chew({}, t), { width: 320, height: 260 }).png })),
    ...[0, 0.05, 0.11, 0.17].map((t) => ({ label: `tremblement ${t.toFixed(2)} s`, png: renderMouth(tremor(express({}, [{ name: 'sadness' }]), t, 1), { width: 320, height: 260 }).png })),
    ...[0, 0.33, 0.66, 1].map((exaggeration) => ({ label: `rire, caricature ${exaggeration}`, png: renderMouth(express({}, [{ name: 'laugh', exaggeration }]), { width: 320, height: 260, span: 104, focusY: 10 }).png })),
  ], 4, 320, 260);
  let start = 0;
  const phones = ([['sil', 0.08], ['m', 0.11], ['a', 0.17], ['m', 0.1], ['a', 0.2], ['f', 0.11], ['i', 0.14], ['o', 0.18], ['ou', 0.2], ['sil', 0.16]] as const).map(([p, dur]) => { const x = { p, start, dur }; start += dur; return x; });
  const talk = animate(express({ look: { skin: SKINS[1] } }, [{ name: 'smile', intensity: 0.25 }]), phones, 16).map((f) => renderMouth(f.mouth, { width: 360, height: 300 }).rgba);
  writeFileSync(`${OUT}/13-parole.apng.png`, encodeApng(360, 300, talk, 16));
}

const head = (seed: number): HeadTurnSpec => headSpecFromProfile(generateRandomProfile(seed), undefined, { knots: [[0, -1], [180, -1]] });
const frame = defaultFrame(440);
type H = readonly [string, HeadTurnSpec, Mouth3DInput, View];
const heads = (file: string, title: string, cases: readonly H[], cols: number): void => write(file, title, cases.map(([label, s, q, view]) => ({ label, png: renderHeadWithMouth(s, q, view, { frame }).png })), cols, frame.w, frame.h);
if (set === 'tetes') {
  heads('14-tetes-entieres.png', 'Têtes entières, petites bouches : le dessin se simplifie avec la taille (repos · sourire · « o »)', [7, 21, 33, 48, 64, 90].flatMap((seed): H[] => {
    const s = head(seed), base = fromFaceMouth(generateRandomProfile(seed).face.params);
    return [[`graine ${seed} · repos`, s, base, { yaw: 0, pitch: 0 }], [`graine ${seed} · sourire`, s, express(base, [{ name: 'broadSmile' }]), { yaw: 25, pitch: 0 }], [`graine ${seed} · « o »`, s, express(base, [{ name: 'surprise', intensity: 0.6 }]), { yaw: -50, pitch: 0 }]];
  }), 6);
  const spec = head(7), laugh = express({}, [{ name: 'laugh' }]), turn: H[] = [];
  for (const persp of [0, 3.2]) for (const yaw of [-90, -60, -30, 0, 30, 60, 90]) turn.push([`lacet ${yaw}°${persp ? ' · perspective' : ''}`, spec, laugh, { yaw, pitch: 0, ...(persp ? { persp } : {}) }]);
  heads('15-tete-rotation.png', 'Tête rotative complète : orthographique (haut) et perspective (bas)', turn, 7);
  heads('16-tete-modes.png', 'Modes graphiques sur la tête entière', LIP_REPRESENTATIONS.map((mode): H => [mode, spec, { jaw: { open: 0.2 }, muscles: { smile: 0.4 }, repr: { mode } }, { yaw: 15, pitch: 0 }]), 4);
}
if (set === 'compare') {
  const cells: { label: string; png: Buffer }[] = [];
  for (const [label, patch] of [['repos', {}], ['ouverte', { open: 0.6 }], ['fente', { lips: { mode: 'detailed', cleft: { amount: 0.6, offset: -1 } } }], ['illustratif', { lips: { mode: 'detailed' }, repr: { mode: 'illustrative' } }]] as const) {
    const old = cell({ seed: 321, focus: 'mouth', patch: { anatomyEngine: 'structured', mouth: patch } }, 440, 340);
    cells.push({ label: `2D (défaut actuel) · ${label}`, png: old.png }, { label: `volumétrique · ${label}`, png: renderMouth(fromFaceMouth(old.meta.params, old.meta.params.skin.gradient[1]!.color), { width: 440, height: 340, span: 80 }).png });
  }
  write('17-comparaison-2d-3d.png', 'Même FaceParams : 2D (gauche), 3D (droite)', cells, 2, 440, 340);
  const s = head(21), q = fromFaceMouth(generateRandomProfile(21).face.params);
  write('18-tete-2d-3d.png', 'Origine (gauche) · volumétrique (droite)', [0, 30, 60].flatMap((yaw) => {
    const a = renderHead({ yaw, pitch: 0 }, s, { frame, background: '#3b4157' });
    return [{ label: `origine · ${yaw}°`, png: encodePngRgba(frame.w, frame.h, a.rgba) }, { label: `volumétrique · ${yaw}°`, png: renderHeadWithMouth(s, q, { yaw, pitch: 0 }, { frame, background: '#3b4157' }).png }];
  }), 2, frame.w, frame.h);
}
