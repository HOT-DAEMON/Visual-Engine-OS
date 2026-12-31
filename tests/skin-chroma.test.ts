import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { FaceParams, SkinComplexion, SkinMaterial } from '../src/schema';
import { parseHex } from '../src/core/color';
import { lin, toLab, labOfLinear } from '../src/relief/oklab';
import { BASE_COMPOSITION, reflectance, skinLab, skinRgb, snapComposition, spectrumRgb } from '../src/skin/chroma/optics';
import { applyTint, tintOfAxes } from '../src/skin/chroma/identity';
import { generateMarks } from '../src/skin/chroma/marks';
import { evaluateStates, envelope, RESPONSES } from '../src/skin/chroma/states';
import { createSampler } from '../src/skin/chroma/compose';
import { headSkinPoint } from '../src/skin/chroma/turntable';
import { faceChart } from '../src/skin/chroma/chart';
import { head3dSubject } from '../src/render/head-3d';
import { hostFace } from '../src/render/face';
import { PART } from '../src/head-turntable/mesh';
import { verifySkinChroma, measureEffect } from '../src/verify/skin-chroma';

const base = parseHex('#c99a76').map(lin) as [number, number, number];
const cx = (c: object = {}) => SkinComplexion.parse(c);
const sampler = (c: object, color = base) => createSampler(cx(c), color, { mmPerPx: 0.5 });
const host = (complexion?: object) => ({ kind: 'host', id: 'h', shape: 'face', width: 300, height: 380, material: { base: { type: 'solid', color: '#c99a76' } }, transform: { x: 200, y: 230 }, face: complexion ? { skinMaterial: { model: 'skin', complexion } } : {} });
const svg = (complexion?: object): string => {
  const r = compileScene({ width: 400, height: 520, objects: [host(complexion)] });
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return r.svg;
};

describe('complexion : contrat et non-régression', () => {
  it('est absente par défaut : aucun calque, aucun champ ajouté au matériau', () => {
    expect('complexion' in SkinMaterial.parse({})).toBe(false);
    expect(svg()).not.toContain('-cx-');
  });
  it('refuse une clé inconnue et une valeur hors bornes', () => {
    expect(SkinComplexion.safeParse({ identity: { colour: 'red' } }).success).toBe(false);
    expect(SkinComplexion.safeParse({ vascular: { cheeks: 2 } }).success).toBe(false);
  });
  it('détoure lèvres et oreilles par leurs contours, avec la transformation de la tête posée', () => {
    const h = { ...host({ surface: { exposure: -0.5 }, translation: { resolution: 0.6 } }), face: { headPose: { yawDeg: -28 }, skinMaterial: { model: 'skin', complexion: { surface: { exposure: -0.5 }, translation: { resolution: 0.6 } } } } };
    const r = compileScene({ width: 400, height: 520, objects: [h] });
    expect(r.ok).toBe(true);
    const lips = /<clipPath id="[^"]*-cx-clip-lips">([\s\S]*?)<\/clipPath>/.exec(r.ok ? r.svg : '')![1]!;
    expect(lips).not.toContain('<ellipse');
    expect(lips.match(/<path /g)).toHaveLength(2);
    expect(lips).toContain('transform=');
  });
  it('est déterministe et insère des calques de fusion', () => {
    const c = { pigmentation: { marks: [{ family: 'freckles' }] }, translation: { resolution: 0.8 } };
    const a = svg(c);
    expect(a).toContain('mix-blend-mode:multiply');
    expect(svg({ ...c })).toBe(a);
  });
});

describe('complexion : optique et identité', () => {
  it('assombrit monotonement avec la mélanine', () => {
    const L = [0.02, 0.05, 0.1, 0.2, 0.4].map((mel) => skinLab({ ...BASE_COMPOSITION, mel }).L);
    for (let i = 1; i < L.length; i++) expect(L[i]!).toBeLessThan(L[i - 1]!);
  });
  it('donne une couleur indépendante de l’ordre des calculs (cache pur)', () => {
    for (const blood of [0.00601, 0.00633, 0.00588, 0.0123]) {
      const c = { ...BASE_COMPOSITION, mel: 0.1234, blood };
      expect(skinRgb(c)).toEqual(spectrumRgb(reflectance(snapComposition(c))));
    }
  });
  it('le sous-ton change la teinte sans changer la luminosité (≤ 0,03 après gamut)', () => {
    for (const axis of ['warmth', 'olive', 'rosy', 'golden', 'violet'] as const) {
      const t = tintOfAxes(cx({ identity: { undertone: { [axis]: 1 } } }).identity.undertone);
      const a = labOfLinear(...base), b = labOfLinear(...applyTint(base, t));
      expect(Math.abs(a.L - b.L)).toBeLessThan(0.03);
      expect(Math.hypot(a.a - b.a, a.b - b.b)).toBeGreaterThan(0.012);
    }
  });
  it('le sous-ton global recolore la peau à la source', () => {
    expect(svg({ identity: { undertone: { olive: 1 } }, translation: { resolution: 0.5 } })).not.toContain('#c99a76');
  });
  it('n’applique le sous-ton global qu’UNE fois (à la source, pas dans l’échantillonneur)', () => {
    const q = sampler({ identity: { undertone: { golden: 1 }, lightness: 0.1, unevenness: 0 } }).sample({ theta: 30, v: 0.58 });
    for (let i = 0; i < 3; i++) expect(q.albedo[i]!).toBeCloseTo(base[i]!, 2);
  });
  it('un vitiligo contraste beaucoup plus sur une peau foncée', () => {
    const dL = (hex: string): number => {
      const s = sampler({ pigmentation: { marks: [{ family: 'vitiligo', density: 1, intensity: 1 }] } }, parseHex(hex).map(lin) as [number, number, number]);
      const m = s.marks[0]!, q = s.sample(m);
      return labOfLinear(...q.albedo).L - labOfLinear(...q.identity).L;
    };
    expect(dL('#5a3322')).toBeGreaterThan(dL('#e8cbb8') * 1.8);
    expect(toLab('#5a3322').L).toBeLessThan(toLab('#e8cbb8').L);
  });
});

describe('complexion : marques, états, temporalité', () => {
  it('augmenter la densité ajoute des marques sans déplacer les précédentes', () => {
    const g = (density: number) => generateMarks(cx({ pigmentation: { marks: [{ family: 'freckles', density }] } }).pigmentation.marks[0]!, 1, 1);
    const few = g(0.2), many = g(0.8);
    expect(many.length).toBeGreaterThan(few.length * 3);
    for (const m of few) expect(many.some((q) => q.theta === m.theta && q.v === m.v)).toBe(true);
  });
  it('rougit vite puis s’efface plus lentement (hystérésis), après latence', () => {
    const q = RESPONSES.embarrassment![0]!;
    expect(envelope(1, 0, 10, q)).toBe(0);
    const rising = envelope(6, 0, 10, q), after = envelope(30, 0, 10, q);
    expect(rising).toBeGreaterThan(0.4);
    expect(after).toBeGreaterThan(0.2);
    expect(envelope(300, 0, 10, q)).toBeLessThan(0.01);
  });
  it('applique un seuil : un effort léger ne fait pas transpirer', () => {
    const at = (intensity: number) => evaluateStates(cx({ states: { time: 600, events: [{ kind: 'effort', at: 0, intensity }] } }).states).zones;
    expect(at(0.2).has('sweat')).toBe(false);
    expect(at(0.9).has('sweat')).toBe(true);
    expect(at(0.2).has('flush')).toBe(true);
  });
  it('fait évoluer un hématome : bleu puis vert-jaune puis disparu', () => {
    const at = (days: number) => sampler({ identity: { unevenness: 0 }, states: { time: days * 86400, events: [{ kind: 'bruise', at: 0, theta: 30, v: 0.58 }] } }).sample({ theta: 30, v: 0.58 });
    const hue = (days: number) => { const q = at(days), a = labOfLinear(...q.albedo), b = labOfLinear(...q.identity); return { da: a.a - b.a, db: a.b - b.b, dL: a.L - b.L }; };
    expect(hue(0.2).dL).toBeLessThan(-0.05);
    expect(hue(5).da).toBeLessThan(hue(0.2).da + 0.001);
    expect(hue(8).db).toBeGreaterThan(hue(0.2).db);
    expect(Math.abs(hue(30).dL)).toBeLessThan(0.001);
  });
  it('est une fonction pure de l’histoire : même instant, même état', () => {
    const st = cx({ states: { time: 123, events: [{ kind: 'heat', at: 0 }, { kind: 'fear', at: 100 }] } }).states;
    expect(JSON.stringify([...evaluateStates(st).zones].map(([k, v]) => [k, [...v]]))).toBe(JSON.stringify([...evaluateStates(st).zones].map(([k, v]) => [k, [...v]])));
  });
});

describe('complexion : cohérence entre vues et vérification', () => {
  it('la tête 3D et la face désignent le même point anatomique', () => {
    const h = host() as never, { spec } = head3dSubject(h, { skull: {}, variation: undefined as never, hair: undefined, hairline: 'host' }), { lm } = hostFace(h);
    const chart = faceChart(lm);
    const top = headSkinPoint(spec, lm, { x: 0, y: 0.45, z: 1 }, PART.head);
    expect(top.theta).toBeCloseTo(0, 5);
    expect(chart.toSkin(0, chart.toPixel(top).y).v).toBeCloseTo(top.v, 5);
    expect(Math.abs(headSkinPoint(spec, lm, { x: 0.05, y: 0.45, z: -1 }, PART.head).theta)).toBeGreaterThan(90);
  });
  it('les nœuds de composition sont tous indépendants et effectifs', () => {
    const c = { pigmentation: { marks: [{ family: 'freckles', density: 1 }] }, vascular: { cheeks: 1 } };
    const full = createSampler(cx(c), base, { mmPerPx: 0.5 }), m = full.marks[0]!;
    for (const id of ['pigment.marks', 'vascular.regional']) {
      const cut = createSampler(cx(c), base, { mmPerPx: 0.5, disable: [id] });
      const p = id === 'pigment.marks' ? m : { theta: 36, v: 0.585 };
      expect(cut.sample(p).albedo).not.toEqual(full.sample(p).albedo);
    }
  });
  it('mesure un effet nul pour un réglage sans objet (détecteur d’orphelins)', () => {
    expect(measureEffect({}, {}).changed).toBe(0);
    expect(measureEffect({ vascular: { cheeks: 1 } }, {}).changed).toBeGreaterThan(0.03);
  });
  it('passe tous les contrôles géométriques, anatomiques et de style', () => {
    const found = verifySkinChroma({
      face: FaceParams.parse({}),
      complexion: { pigmentation: { marks: [{ family: 'freckles', density: 0.8 }, { family: 'nevus', density: 0.6 }] }, vascular: { cheeks: 0.5 }, surface: { pores: { density: 0.7 }, microrelief: 0.6 }, translation: { resolution: 1.5 } },
    });
    expect(found.filter((f) => !f.ok)).toEqual([]);
    expect(new Set(found.map((f) => f.category))).toEqual(new Set(['geometry', 'anatomy', 'style']));
  }, 120_000);
});
