import type { SkinComplexionInput } from '../../src/schema';
import type { PortraitSpec } from './skin-chroma';

export interface Board { readonly file: string; readonly title: string; readonly cols: number; readonly w?: number; readonly h?: number; readonly cells: readonly (readonly [string, PortraitSpec])[] }
const c = (complexion: SkinComplexionInput, skin = '#c99a76', extra: Partial<PortraitSpec> = {}): PortraitSpec => ({ complexion, skin, ...extra });
const marks = (family: string, extra: object = {}): SkinComplexionInput => ({ pigmentation: { marks: [{ family: family as 'freckles', density: 0.8, intensity: 0.8, ...extra }] } });
const TONES = ['#f1dacb', '#e8cbb8', '#c99a76', '#a86758', '#7a4a32', '#5a3322'];
const UNDERTONES = ['yellow', 'red', 'rosy', 'golden', 'coppery', 'peach', 'mahogany', 'bronze', 'ashen', 'earthy', 'violet', 'greyOlive'] as const;
const after = (kind: string, time: number, extra: object = {}): SkinComplexionInput => ({ states: { time, events: [{ kind: kind as 'cold', at: 0, ...extra }] } });
const DAY = 86400;
const SIG: SkinComplexionInput = {
  identity: { unevenness: 0.3 }, pigmentation: { marks: [{ family: 'freckles', density: 0.8, intensity: 0.8 }, { family: 'nevus', density: 0.4, side: 'right' }] },
  vascular: { cheeks: 0.55, nose: 0.4 }, surface: { pores: { density: 0.5 }, wrinkles: { depth: 0.45 }, scars: [{ kind: 'linear', theta: 30, v: 0.3, age: 0.5 }] },
};
const LIGHTS: readonly (readonly [string, object])[] = [
  ['face 80°', { azimuthDeg: 0, elevationDeg: 80 }], ['haut-gauche', { azimuthDeg: 320, elevationDeg: 45 }], ['haut-droite', { azimuthDeg: 40, elevationDeg: 45 }], ['rasante gauche', { azimuthDeg: 270, elevationDeg: 12 }], ['rasante droite', { azimuthDeg: 90, elevationDeg: 12 }],
  ['zénithale', { azimuthDeg: 0, elevationDeg: 30 }], ['par dessous', { azimuthDeg: 180, elevationDeg: 25 }], ['chaude 2800 K', { temperatureK: 2800 }], ['froide 11000 K', { temperatureK: 11000 }], ['faible 0,35', { intensity: 0.35 }],
  ['forte 1', { intensity: 1, elevationDeg: 65 }], ['rouge', { color: '#ff6a50' }], ['verte', { color: '#8cff9a' }], ['bleue', { color: '#7aa0ff' }], ['ambre rasante', { color: '#ffb457', azimuthDeg: 285, elevationDeg: 18 }],
];
const lit = (lights: object[], extra: object = {}): PortraitSpec => c({ ...SIG, surface: { ...SIG.surface, lights: lights as never, sebum: 0.4 }, ...extra }, '#c99a76', { light: { azimuthDeg: 320, elevationDeg: 40, intensity: 0.55 } });

const ASYM: SkinComplexionInput = {
  pigmentation: { marks: [{ family: 'freckles', density: 0.8, intensity: 0.8 }, { family: 'portWine', density: 0.6, side: 'right', size: 0.9 }, { family: 'nevus', density: 0.4, side: 'left' }] },
  vascular: { cheeks: 0.4 }, surface: { scars: [{ kind: 'linear', theta: -40, v: 0.26, age: 0.3, lengthMm: 30 }] },
};
const BODY_TONE = (name: 'golden' | 'ashen' | 'rosy'): SkinComplexionInput => ({ identity: { dominants: [{ name, weight: 1 }] } });

export const BOARDS: readonly Board[] = [
  { file: '00-avant-apres', title: 'Sans complexion (moteur précédent) puis avec', cols: 4, w: 460, h: 560, cells: [['avant · clair', { skin: '#e8cbb8' }], ['après · clair', c(SIG, '#e8cbb8')], ['avant · foncé', { skin: '#7a4a32' }], ['après · foncé', c(SIG, '#7a4a32')]] },
  { file: '12-rotation-3d', title: 'Rotation : les marques restent attachées à la surface (tache à droite, cicatrice à gauche)', cols: 5, w: 420, h: 500, cells: [-90, -45, 0, 45, 90].map((y) => [`lacet ${y}°`, c(ASYM, '#c99a76', { yaw3d: y })] as const) },
  { file: '13-tete-posee', title: 'Tête posée (face 2D) : mêmes coordonnées anatomiques', cols: 3, cells: [-28, 0, 28].map((y) => [`lacet ${y}°`, c(ASYM, '#c99a76', { patch: { headPose: { yawDeg: y } } })] as const) },
  { file: '14-corps-sous-ton', title: 'Sous-ton propagé à la tête, au cou et au corps (marques et états : visage et cou seulement)', cols: 4, w: 360, h: 700, cells: [['référence', c({}, '#c99a76', { body: true })], ...(['golden', 'ashen', 'rosy'] as const).map((n) => [n, c(BODY_TONE(n), '#c99a76', { body: true })] as const)] },
  { file: '01-carnations', title: 'Une même identité de marques sur six carnations', cols: 6, cells: TONES.map((t) => [t, c(SIG, t)] as const) },
  { file: '02-sous-tons', title: 'Sous-tons : même luminosité, teinte différente', cols: 6, cells: [['référence', c({})], ...UNDERTONES.slice(0, 11).map((n) => [n, c({ identity: { dominants: [{ name: n, weight: 1 }] } })] as const)] },
  { file: '03-pigmentation', title: 'Familles pigmentaires (une primitive commune)', cols: 6, cells: [
    ['éphélides', c(marks('freckles'), '#e8cbb8')], ['lentigos', c(marks('lentigines'), '#e8cbb8')], ['taches solaires', c(marks('sunSpots'), '#e8cbb8')], ['mélasma', c(marks('melasma'))], ['vitiligo', c(marks('vitiligo'), '#a86758')], ['post-inflammatoire', c(marks('postInflammatory'))],
    ['hypopigmentation', c(marks('hypopigmented'), '#a86758')], ['grains de beauté', c(marks('nevus'), '#e8cbb8')], ['naevus en relief', c(marks('raisedNevus'), '#e8cbb8')], ['café au lait', c(marks('cafeAuLait', { size: 1.2 }), '#e8cbb8')], ['tache de vin', c(marks('portWine'), '#e8cbb8')], ['frottement', c(marks('friction', { density: 1, intensity: 1 }), '#c99a76')],
  ] },
  { file: '04-vasculaire', title: 'Vascularisation (mêmes réglages : claire puis foncée)', cols: 6, cells: ['#e8cbb8', '#7a4a32'].flatMap((t) => [
    ['référence', c({}, t)], ['joues + nez + oreilles', c({ vascular: { cheeks: 0.8, nose: 0.7, ears: 0.8 } }, t)], ['cernes', c({ vascular: { periorbital: 1 } }, t)], ['télangiectasies', c({ vascular: { telangiectasia: 1 } }, t)], ['marbrures', c({ vascular: { marbling: 1 } }, t)], ['désaturation O₂', c({ vascular: { diffuse: 0.7, oxygenation: 0.3 } }, t)],
  ] as const) },
  { file: '05-surface', title: 'Surface et relief', cols: 5, cells: [
    ['référence', c({})], ['pores', c({ surface: { pores: { density: 0.8, depth: 0.7 } }, translation: { resolution: 3 } })], ['microrelief', c({ surface: { microrelief: 0.9 }, translation: { resolution: 3 } })], ['rides + pigment', c({ surface: { wrinkles: { depth: 0.8, pigment: 0.6 } } })], ['écailles', c({ surface: { scales: 0.9 } })],
    ['sébum', c({ surface: { sebum: 1 } })], ['mouillée', c({ surface: { wetness: 0.8 } })], ['sécheresse', c({ surface: { dryness: 1 } })], ['exposition +0,6', c({ surface: { exposure: 0.6 } })], ['exposition −0,6', c({ surface: { exposure: -0.6 } })],
  ] },
  { file: '06-cicatrices', title: 'Cicatrices : sept types', cols: 4, w: 420, h: 420, cells: (['flat', 'linear', 'irregular', 'wide', 'hypertrophic', 'atrophic', 'retractile'] as const).map((kind, i) => [kind, c({ surface: { scars: [{ kind, theta: -32, v: 0.58, age: i % 2 ? 0.8 : 0.2, lengthMm: 30, widthMm: 2.4, pigment: kind === 'flat' ? 'hypo' : 'none' }] }, translation: { resolution: 3 } }, '#c99a76', { zoom: { x: -0.45, y: 0.1, k: 2.6 } })] as const) },
  { file: '07-etats', title: 'États : causes → réponses', cols: 5, cells: [
    ['calme', c({})], ['effort 60 s', c(after('effort', 60))], ['effort 600 s', c(after('effort', 600))], ['récupération (effort arrêté à 600 s, t = 1000 s)', c(after('effort', 1000, { duration: 600 }))], ['froid 400 s', c(after('cold', 400), '#e8cbb8')],
    ['gêne 10 s', c(after('embarrassment', 10), '#e8cbb8')], ['peur 5 s', c(after('fear', 5))], ['fièvre 900 s', c(after('fever', 900))], ['fatigue 1 h', c(after('fatigue', 3600), '#e8cbb8')], ['déshydratation 1 h', c(after('dehydration', 3600))],
    ['pleurs 30 s', c(after('crying', 30))], ['gifle 4 s', c(after('slap', 4, { theta: -36, v: 0.6 }), '#e8cbb8')], ['poussière', c(after('dust', 10))], ['boue fraîche', c(after('mud', 10))], ['boue sèche 2 h', c(after('mud', 7200))],
  ] },
  { file: '08-lesions', title: 'Lésions dans le temps : hématome puis plaie', cols: 5, cells: [
    ...[0.2, 2, 5, 8, 14].map((d) => [`hématome J+${d}`, c(after('bruise', d * DAY, { theta: -34, v: 0.58 }), '#e8cbb8')] as const),
    ...[0.1, 3, 8, 20, 60].map((d) => [`plaie J+${d}`, c(after('wound', d * DAY, { theta: -34, v: 0.58 }), '#c99a76')] as const),
  ] },
  { file: '09-styles', title: 'Une identité, cinq grammaires artistiques', cols: 5, cells: (['realistic', 'semi', 'anime', 'manga', 'painterly'] as const).map((s) => [s, c({ ...SIG, translation: { style: s } })] as const) },
  { file: '10-eclairages', title: '20 éclairages : la pigmentation ne bouge pas, la réponse change', cols: 5, cells: [
    ...LIGHTS.map(([n, l]) => [n, c(SIG, '#c99a76', { light: l as Record<string, unknown> })] as const),
    ['remplissage froid', lit([{ kind: 'fill', azimuthDeg: 90, elevationDeg: 20, color: '#7fa8ff', intensity: 0.8 }])], ['rebond chaud', lit([{ kind: 'bounce', azimuthDeg: 180, elevationDeg: 20, color: '#ffb070', intensity: 0.9 }])], ['contre-jour droit', lit([{ kind: 'rim', azimuthDeg: 75, elevationDeg: -35, color: '#ffe0b0', intensity: 1 }])],
    ['contre-jour double', lit([{ kind: 'rim', azimuthDeg: 80, elevationDeg: -35, color: '#ff7ad0', intensity: 1 }, { kind: 'rim', azimuthDeg: 280, elevationDeg: -35, color: '#60e0ff', intensity: 1 }])], ['studio trois points', lit([{ kind: 'fill', azimuthDeg: 80, elevationDeg: 25, color: '#c8d8ff', intensity: 0.5 }, { kind: 'rim', azimuthDeg: 110, elevationDeg: -30, color: '#ffffff', intensity: 0.9 }])],
  ] },
  { file: '11-gros-plans', title: 'Gros plans', cols: 3, w: 520, h: 520, cells: ([
    ['éphélides', marks('freckles'), '#e8cbb8'], ['pores + microrelief', { surface: { pores: { density: 0.7 }, microrelief: 0.6 } }, '#c99a76'], ['naevus en relief + télangiectasies', { pigmentation: { marks: [{ family: 'raisedNevus', density: 1, zones: ['cheek'], side: 'left' }] }, vascular: { telangiectasia: 0.9, cheeks: 0.3 } }, '#e8cbb8'],
    ['chaleur 400 s', after('heat', 400), '#a86758'], ['pleurs 30 s + mouillée', { ...after('crying', 30), surface: { wetness: 0.6 } }, '#c99a76'], ['cicatrice hypertrophique récente', { surface: { scars: [{ kind: 'hypertrophic', theta: -34, v: 0.58, age: 0.15, lengthMm: 26, widthMm: 2.4 }] } }, '#a86758'],
  ] as const).map(([l, x, t]) => [l, c({ ...(x as SkinComplexionInput), translation: { resolution: 3 } }, t, { zoom: { x: -0.45, y: 0.1, k: 3.2 } })] as const) },
];
