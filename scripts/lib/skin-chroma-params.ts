import type { SkinComplexionInput as C } from '../../src/schema';

/** Inventaire des paramètres atomiques : [nom, avec, sans, réglages de scène]. `sans` isole le paramètre dans le contexte qui le rend pertinent. */
export interface Param { readonly name: string; readonly on: C; readonly off?: C; readonly zoom?: boolean; readonly skin?: string }
const m = (family: 'freckles' | 'vitiligo' | 'nevus', extra: object = {}): C => ({ pigmentation: { marks: [{ family, density: 0.8, intensity: 0.8, ...extra }] } });
const mf = (family: string): C => m(family as 'freckles');
const st = (kind: string, time = 600, extra: object = {}): C => ({ states: { time, events: [{ kind: kind as 'cold', at: 0, ...extra }] } });
const scar = (extra: object): C => ({ surface: { scars: [{ kind: 'linear', theta: -32, v: 0.58, age: 0.2, lengthMm: 34, widthMm: 2.6, ...extra }] } });
const rim: C = { surface: { lights: [{ kind: 'rim', azimuthDeg: 80, elevationDeg: -35, color: '#ffe0b0', intensity: 1 }] } };
const P = (name: string, on: C, off?: C, extra: Partial<Param> = {}): Param => ({ name, on, ...(off ? { off } : {}), ...extra });
const F = mf('freckles'), V: C = { vascular: { cheeks: 0.8 } };

export const PARAMS: readonly Param[] = [
  ...(['warmth', 'olive', 'rosy', 'golden', 'ashy', 'violet'] as const).map((a) => P(`identity.undertone.${a}`, { identity: { undertone: { [a]: 1 } } })),
  P('identity.dominants', { identity: { dominants: [{ name: 'caramel', weight: 1 }] } }), P('identity.regional', { identity: { regional: [{ zone: 'cheek', side: 'left', undertone: { olive: 1 } }] } }),
  P('identity.lightness', { identity: { lightness: -0.12 } }), P('identity.chroma', { identity: { chroma: 1.5 } }), P('identity.eumelanin', { ...F, identity: { eumelanin: 0 } }, F),
  P('identity.unevenness', { identity: { unevenness: 1 } }, { identity: { unevenness: 0 } }), P('identity.seed', { ...F, identity: { seed: 9 } }, F), P('pigmentation.sunExposure', { pigmentation: { sunExposure: 1 } }),
  ...['freckles', 'lentigines', 'melasma', 'vitiligo', 'postInflammatory', 'hypopigmented', 'nevus', 'raisedNevus', 'cafeAuLait', 'portWine', 'friction', 'sunSpots'].map((f) => P(`marks.family.${f}`, mf(f))),
  P('marks.density', m('freckles', { density: 1 }), m('freckles', { density: 0.2 })), P('marks.size', m('freckles', { size: 2 }), F), P('marks.intensity', m('freckles', { intensity: 1 }), m('freckles', { intensity: 0.2 })),
  P('marks.zones', m('freckles', { zones: ['forehead'] }), F), P('marks.side', m('freckles', { side: 'left' }), F), P('marks.topology', m('nevus', { topology: 'ring', size: 3 }), m('nevus', { size: 3 })),
  P('marks.seasonal', m('freckles', { seasonal: 0 }), m('freckles', { seasonal: 1 })), P('marks.seed', m('freckles', { seed: 5 }), F),
  ...(['cheeks', 'nose', 'alae', 'ears', 'chin', 'periorbital', 'diffuse', 'lips', 'telangiectasia', 'marbling'] as const).map((k) => P(`vascular.${k}`, { vascular: { [k]: 1 } })),
  P('vascular.depth', { vascular: { cheeks: 0.8, depth: 1 } }, V), P('vascular.oxygenation', { vascular: { cheeks: 0.8, oxygenation: 0.2 } }, V), P('vascular.translucency', { ...rim, vascular: { translucency: 1 } }, { ...rim, vascular: { translucency: 0 } }),
  P('surface.pores.density', { surface: { pores: { density: 1 } } }, undefined, { zoom: true }), P('surface.pores.diameterMm', { surface: { pores: { density: 0.8, diameterMm: 0.9 } } }, { surface: { pores: { density: 0.8, diameterMm: 0.3 } } }, { zoom: true }),
  P('surface.pores.depth', { surface: { pores: { density: 0.8, depth: 1 } } }, { surface: { pores: { density: 0.8, depth: 0.1 } } }, { zoom: true }), P('surface.microrelief', { surface: { microrelief: 1 } }, undefined, { zoom: true }),
  P('surface.wrinkles.depth', { surface: { wrinkles: { depth: 0.8 } } }), P('surface.wrinkles.sets', { surface: { wrinkles: { depth: 0.8, sets: ['forehead'] } } }, { surface: { wrinkles: { depth: 0.8 } } }),
  P('surface.wrinkles.pigment', { surface: { wrinkles: { depth: 0.8, pigment: 1 } } }, { surface: { wrinkles: { depth: 0.8 } } }), P('surface.scars', scar({}), undefined, { zoom: true }),
  P('scar.age', scar({ age: 1 }), scar({ age: 0 }), { zoom: true }), P('scar.pigment', scar({ pigment: 'hyper' }), scar({}), { zoom: true }), P('scar.angleDeg', scar({ angleDeg: -35 }), scar({}), { zoom: true }),
  ...(['sebum', 'wetness', 'dryness', 'scales'] as const).map((k) => P(`surface.${k}`, { surface: { [k]: 1 } })), P('surface.lights', rim), P('surface.exposure', { surface: { exposure: 0.6 } }),
  ...['effort', 'heat', 'cold', 'fever', 'fatigue', 'dehydration', 'dust', 'mud'].map((k) => P(`states.${k}`, st(k, k === 'fatigue' || k === 'dehydration' ? 3600 : 600))),
  P('states.embarrassment', st('embarrassment', 10)), P('states.fear', st('fear', 5)), P('states.crying', st('crying', 30)), P('states.irritation', st('irritation', 60)), P('states.slap', st('slap', 4)), P('states.water', st('water', 2)),
  P('states.bruise', st('bruise', 20000)), P('states.wound', st('wound', 8000)), P('states.smile', st('smile', 2)), P('states.frown', st('frown', 2)), P('states.surprise', st('surprise', 2)), P('states.squint', st('squint', 2)),
  P('states.time', st('effort', 600), st('effort', 40)), P('states.intensity', st('effort', 600, { intensity: 1 }), st('effort', 600, { intensity: 0.3 })), P('states.duration', st('effort', 900, { duration: 100 }), st('effort', 900)),
  ...(['semi', 'anime', 'manga', 'painterly'] as const).map((s) => P(`translation.style.${s}`, { ...F, translation: { style: s } }, F)),
  P('translation.detail', { ...F, translation: { style: 'realistic', detail: 0.1 } }, F), P('translation.resolution', { surface: { pores: { density: 1 } }, translation: { resolution: 3 } }, { surface: { pores: { density: 1 } }, translation: { resolution: 1 } }, { zoom: true }),
];
