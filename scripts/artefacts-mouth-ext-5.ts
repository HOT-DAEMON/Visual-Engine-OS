import { writeFileSync } from 'node:fs';
import { applyMouthExpression, sampleFrames, type TimelineKey } from '../src/face/mouth/grammar';
import { LIP_CASES } from './lib/lip-cases';
import { OUT4, LIGHT, board, cell, refCell, save4, type Cell4 } from './lib/mouth-boards-4';

/** Artefacts 5 (4e passe : modelé sculpté, dents individuelles, lumière de cavité, FV/TH, transitions) : `npx tsx scripts/artefacts-mouth-ext-5.ts [refs sculpt controls teeth cavity visemes timeline heads]` */
const want = process.argv.slice(2), on = (k: string): boolean => !want.length || want.includes(k);
const fin = (preset: string, palette: string, sculpt?: Record<string, unknown>, m: Record<string, unknown> = {}): Record<string, unknown> => ({ mouth: { open: 0.22, lips: { mode: 'detailed' }, finish: { preset, palette, ...(sculpt ? { sculpt: { mode: 'on', ...sculpt } } : {}) }, ...m } });
const sp = (kind: string, x: Record<string, unknown> = {}): Record<string, unknown> => ({ specular: { kind }, ...x });

if (on('refs')) {
  const W = 360, H = 270, cs = Object.fromEntries(LIP_CASES.map((k) => [k.id, k.patch]));
  const eng = (id: string, label: string): Cell4 => ({ label, patch: cs[id] as never });
  const specs: Cell4[] = [eng('old-gloss-red', 'moteur AVANT · gloss'), eng('old-veryGloss-red', 'moteur AVANT · veryGloss'), eng('old-satin-red', 'moteur AVANT · satin'), eng('new-gloss-rose-window', 'moteur APRÈS · gloss, fenêtres'), eng('new-veryGloss-red-multi', 'moteur APRÈS · veryGloss, multi'), eng('new-satin-red', 'moteur APRÈS · satin, doux')];
  const cells = [
    refCell('08.jpg', [283, 316, 522, 502], W, H, 'réf. 08-p4 · gloss (4 reflets, élong. 4,4)'), refCell('17.jpg', [398, 558, 718, 822], W, H, 'réf. 17-p6 · vernis (éclats multiples)'), refCell('17.jpg', [28, 558, 348, 826], W, H, 'réf. 17-p5 · satiné (aucun reflet net)'),
    ...specs.slice(0, 3).map((s) => ({ ...cell({ seed: 321, focus: 'mouth', light: LIGHT, patch: { anatomyEngine: 'structured', ...s.patch } }, W, H), label: s.label })),
    ...specs.slice(3).map((s) => ({ ...cell({ seed: 321, focus: 'mouth', light: LIGHT, patch: { anatomyEngine: 'structured', ...s.patch } }, W, H), label: s.label })),
  ];
  writeFileSync(`${OUT4}/40-references-vs-moteur.png`, board('Références (ligne 1) · moteur AVANT (ligne 2) · moteur APRÈS (ligne 3)', cells, 3, W, H));
  console.log('40-references-vs-moteur.png');
}
if (on('sculpt')) {
  const cells: Cell4[] = [];
  for (const k of ['soft', 'streak', 'window', 'multi']) for (const f of ['matte', 'satin', 'gloss', 'veryGloss']) cells.push({ label: `${k} × ${f}`, patch: fin(f, 'rose', sp(k)) });
  save4('41-reflets-sculptes-types-finis', 'Modelé sculpté : 4 types de reflets × 4 finis (gros plan)', cells, 4, 320, 240);
}
if (on('controls')) {
  const g = (x: Record<string, unknown>): Record<string, unknown> => fin('gloss', 'berry', sp('multi', x));
  save4('42-controles-sculpt', 'Contrôles : zones, noyau, liseré, plans, force, netteté', [
    { label: 'défaut', patch: g({}) }, { label: 'zones : lèvre inf. seule', patch: g({ zones: { upper: 0, lower: 1, center: 1, edges: 1 } }) }, { label: 'zones : centre seul', patch: g({ zones: { upper: 0.6, lower: 1, center: 1, edges: 0 } }) }, { label: 'noyau 1', patch: g({ core: 1 }) },
    { label: 'liseré 1', patch: g({ rim: 1 }) }, { label: 'plans 1', patch: g({ planes: 1 }) }, { label: 'tout à 0 (reflets seuls)', patch: g({ core: 0, rim: 0, planes: 0 }) }, { label: 'netteté 0 · force 0,5', patch: fin('gloss', 'berry', { specular: { kind: 'multi', sharpness: 0, strength: 0.5 } }) },
  ], 4, 320, 240);
}
if (on('teeth')) {
  const d = (teeth: unknown[], x: Record<string, unknown> = {}): Record<string, unknown> => ({ mouth: { open: 0.55, lips: { mode: 'detailed' }, finish: { preset: 'gloss', palette: 'rose', sculpt: { mode: 'on', specular: { kind: 'streak' } } }, dentition: { mode: 'individual', teeth, ...x } } });
  save4('43-dents-par-dent', 'Surcharges PAR DENT (largeur, hauteur, décalage, inclinaison, rotation, forme, teinte)', [
    { label: 'neutre', patch: d([]) }, { label: 'incisive 1 tournée + large', patch: d([{ slot: 1, turn: 0.9, width: 0.2 }, { slot: -1, arch: 'upper', tilt: -10 }]) }, { label: 'canines hautes, latérales courtes', patch: d([{ slot: 2, height: -0.6 }, { slot: -2, height: -0.6 }, { slot: 3, height: 0.6, taper: 0.9 }, { slot: -3, height: 0.6, taper: 0.9 }]) },
    { label: 'diastème + dent jaune', patch: d([{ slot: -1, yellowing: 0.9, width: 0.6 }, { slot: 2, shift: 0.8 }], { medianGap: 1 }) },
  ], 2, 560, 420);
}
if (on('cavity')) {
  const c = (x: Record<string, unknown>): Record<string, unknown> => ({ mouth: { open: 0.55, lips: { mode: 'detailed' }, finish: { preset: 'wet', palette: 'berry' }, dentition: { mode: 'individual', count: 12, crownHeight: 0.8 }, oral: { mode: 'anatomical', tongue: { lift: 0.6 } }, cavityLight: { mode: 'on', ...x } } });
  save4('44-lumiere-dans-les-dents', 'Lumière dans les dents : reflet rouge de la langue, translucidité de l\'émail à contre-jour', [
    { label: 'cavité seule', patch: c({}) }, { label: 'reflet de langue 1', patch: c({ bounce: 1 }) },
    { label: 'émail 1 · contre-jour (lumière arrière)', light: { azimuthDeg: 200, elevationDeg: 12 }, patch: c({ enamel: 1, backlit: 1, translucency: 0.8 }) }, { label: 'reflet 0,8 + émail 0,8', patch: c({ bounce: 0.8, enamel: 0.8, backlit: 0.8, translucency: 0.8 }) },
  ], 2, 560, 420);
}
if (on('visemes')) {
  const base = { mouth: { finish: { preset: 'gloss', palette: 'rose', sculpt: { mode: 'on', specular: { kind: 'multi' } } } } };
  save4('45-visemes-fv-th-corriges', 'Visèmes FV (dents sur la lèvre) et TH (langue entre les dents), avec le modelé sculpté', ['MBP', 'AH', 'EE', 'OO', 'FV', 'TH'].map((v) => ({ label: `viseme ${v}`, patch: applyMouthExpression(base as never, [{ family: 'speech', variant: v }] as never) as never })), 3, 400, 300);
}
if (on('timeline')) {
  const L = (v: string) => [{ family: 'speech', variant: v, intensity: 1 }] as never;
  const keys: TimelineKey[] = ['MBP', 'AH', 'OO', 'FV', 'EE'].map((v, i) => ({ t: i * 0.25, layers: L(v) }));
  const base = { mouth: { finish: { preset: 'gloss', palette: 'rose', sculpt: { mode: 'on', specular: { kind: 'streak' } } } } };
  const fr = sampleFrames(keys, 6, 0, 1.0, { lead: 0.3 });
  save4('46-transitions-visemes', 'Transitions continues MBP → AH → OO → FV → EE (sampleFrames, 6 images/s, anticipation 0,3)', fr.map((l, i) => ({ label: `t = ${(i / 6).toFixed(2)} s · ${l.map((x) => `${x.variant}:${(x.intensity ?? 1).toFixed(2)}`).join(' ') || 'repos'}`, patch: applyMouthExpression(base as never, l as never) as never })), 4, 300, 225);
}
if (on('heads')) {
  const seeds = [321, 902, 417, 1530];
  const cells: Cell4[] = [...seeds.map((s) => ({ label: `seed ${s} · fini historique`, seed: s, focus: 'face' as const, patch: fin('gloss', 'rose') })), ...seeds.map((s) => ({ label: `seed ${s} · modelé sculpté`, seed: s, focus: 'face' as const, patch: fin('gloss', 'rose', sp('multi', { planes: 0.5 })) }))];
  save4('47-tetes-entieres-avant-apres', 'Têtes entières : fini historique (ligne 1) vs modelé sculpté (ligne 2)', cells, 4, 300, 380);
}
