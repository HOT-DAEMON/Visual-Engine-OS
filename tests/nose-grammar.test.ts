import { describe, expect, it } from 'vitest';
import { composeNose, generateRandomFace, NOSE_AXES, NOSE_FAMILY_NAMES, type NoseFamily } from '../src';
import { faceLandmarks, noseGeometry, widthProfile25 } from '../src/face';
import { deloop } from '../src/face/nose/deloop';
import { FaceParams } from '../src/schema';
import { checkNoseMorphology, noseMorphologyAnatomy, noseMorphologyGeometry, selfIntersections } from '../src/verify';
import { changedPixels, noseCrop, VISIBLE_PX } from '../scripts/diversity/nose-axes';

/**
 * GRAMMAIRE DES NEZ (`docs/NOSE-GRAMMAR.md`). Les seuils chiffrés ont été MESURÉS (scripts/.tmp du 8 déc. 2026, relevés dans le document) avant d'être écrits ici.
 */
const get = (o: unknown, path: string): number => path.split('.').reduce<any>((c, k) => c?.[k], o);
const q = (a: number[], f: number): number => a.slice().sort((x, y) => x - y)[Math.floor(f * (a.length - 1))] as number;
const corr = (x: number[], y: number[]): number => {
  const mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length;
  let sxy = 0, sx = 0, sy = 0;
  x.forEach((v, i) => { sxy += (v - mx) * ((y[i] as number) - my); sx += (v - mx) ** 2; sy += ((y[i] as number) - my) ** 2; });
  return sxy / Math.sqrt(sx * sy);
};
const SEEDS = Array.from({ length: 600 }, (_, i) => i + 1);

describe('NOSE-RND-01 déterminisme', () => {
  it('même graine, même nez ; graines différentes, nez différents', () => {
    expect(composeNose(7)).toEqual(composeNose(7));
    expect(composeNose(7).nose).not.toEqual(composeNose(8).nose);
  });
  it('les étages de tirage sont INDÉPENDANTS : « arête irrégulière » arrive chez ≈ 8 % des nez droits, pas bien davantage', () => {
    // Défaut trouvé : les flux dérivés étaient une même suite décalée du pas interne de mulberry32 ; la particularité (8 % voulus) touchait 3 nez sur 4 de l'échantillon.
    const hits = SEEDS.filter((s) => get(composeNose(s, { family: 'droit' }).nose, 'morph.bridge.irregular') > 0).length / SEEDS.length;
    expect(hits).toBeGreaterThan(0.04);
    expect(hits).toBeLessThan(0.12);
  });
});

describe('NOSE-RND-02/03 couverture des plages', () => {
  const wide = SEEDS.map((s) => composeNose(s, { amplitude: 'wide' }).nose);
  const axes = ['morph.bridge.width', 'morph.bridge.hump', 'morph.tip.size', 'morph.tip.point', 'morph.tip.droop', 'morph.alae.spread', 'morph.alae.size', 'morph.alae.asymmetry', 'morph.nostril.size', 'morph.nostril.splay', 'morph.columella.drop'] as const;
  it.each(axes)('%s : les 98 % centraux couvrent au moins 45 % de la plage permise', (path) => {
    const a = NOSE_AXES[path], v = wide.map((n) => get(n, path));
    expect((q(v, 0.99) - q(v, 0.01)) / (a.hi - a.lo)).toBeGreaterThan(0.45);
  });
  it('« extreme » élargit « natural » sur chaque axe de forme', () => {
    for (const path of axes) {
      const span = (amp: 'natural' | 'extreme'): number => { const v = SEEDS.map((s) => get(composeNose(s, { amplitude: amp }).nose, path)); return q(v, 0.99) - q(v, 0.01); };
      expect(span('extreme'), path).toBeGreaterThan(span('natural'));
    }
  });
});

describe('NOSE-RND-06 familles : chacune déplace ses axes définissants', () => {
  const mean = (family: NoseFamily, path: string): number => SEEDS.slice(0, 150).reduce((s, n) => s + get(composeNose(n, { family, amplitude: 'wide' }).nose, path), 0) / 150;
  const base = (path: string): number => SEEDS.slice(0, 150).reduce((s, n) => s + get(composeNose(n, { family: 'droit', amplitude: 'wide' }).nose, path), 0) / 150;
  it.each([
    ['aquilin', 'morph.bridge.hump', '>', 0.4], ['busque', 'morph.bridge.hump', '>', 0.6], ['ensellure', 'morph.bridge.hump', '<', -0.4],
    ['retrousse', 'morph.tip.droop', '<', -0.25], ['tombant', 'morph.tip.droop', '>', 0.4], ['epate', 'width', '>', 0.2], ['fin', 'width', '<', 0.15],
    ['charnu', 'morph.tip.size', '>', 0.45], ['bifide', 'morph.tip.cleft', '>', 0.5], ['cabosse', 'morph.bridge.irregular', '>', 0.5],
    ['bouton', 'length', '<', 0.15], ['grec', 'length', '>', 0.18],
  ] as const)('%s : moyenne de %s %s %s', (family, path, sign, limit) => {
    const m = mean(family, path);
    expect(sign === '>' ? m > limit : m < limit, `${family} ${path} = ${m.toFixed(3)}`).toBe(true);
  });
  it('chaque famille diffère de la famille droite sur au moins un axe, de plus de 0,15 de plage', () => {
    for (const f of NOSE_FAMILY_NAMES.filter((x) => x !== 'droit' && x !== 'devie')) {
      const shifts = (Object.keys(NOSE_AXES) as (keyof typeof NOSE_AXES)[]).map((a) => Math.abs(mean(f, a) - base(a)) / (NOSE_AXES[a].hi - NOSE_AXES[a].lo));
      expect(Math.max(...shifts), f).toBeGreaterThan(0.15);
    }
  });
  it('la famille « dévié » produit une déviation en C ou en S', () => {
    const n = composeNose(11, { family: 'devie' }).nose;
    expect(Math.abs(get(n, 'morph.bridge.deviation')) > 0.4 || n.dorsum?.shape === 'asymmetric').toBe(true);
  });
});

describe('NOSE-RND-05 corrélations anatomiques', () => {
  const noses = SEEDS.map((s) => composeNose(s, { amplitude: 'wide' }).nose);
  const col = (p: string): number[] => noses.map((n) => get(n, p));
  it.each([['width', 'base.width', 0.55], ['width', 'morph.nostril.size', 0.55], ['width', 'morph.alae.spread', 0.55], ['width', 'morph.bridge.width', 0.55], ['tip.projection', 'nostrils.shape', 0.55], ['tip.roundness', 'morph.tip.size', 0.55]] as const)('%s ↔ %s : corrélation > %s', (a, b, min) => {
    expect(corr(col(a), col(b))).toBeGreaterThan(min);
  });
  it('un nez long a la pointe plus tombante (corrélation négative longueur ↔ rotation)', () => { expect(corr(col('length'), col('tip.rotation'))).toBeLessThan(-0.5); });
  it('un nez large est moins projeté', () => { expect(corr(col('width'), col('tip.projection'))).toBeLessThan(-0.2); });
});

describe('NOSE-RND-04 diversité visuelle des silhouettes', () => {
  const profiles = (o: object): (readonly number[])[] => Array.from({ length: 100 }, (_, i) => { const F = generateRandomFace(i + 1, o); return widthProfile25(noseGeometry(F.params, faceLandmarks(F.params, F.width, F.height)).silhouette).profile; });
  const distances = (P: readonly (readonly number[])[]): number[] => { const d: number[] = []; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) d.push(Math.sqrt((P[i] as readonly number[]).reduce((s, v, k) => s + (v - (P[j] as readonly number[])[k]!) ** 2, 0) / 25)); return d; };
  it('les silhouettes de la grammaire sont plus distinctes entre elles que celles du générateur historique (10ᵉ centile ×1,5, médiane ×1,3)', () => {
    const legacy = distances(profiles({})), wide = distances(profiles({ variety: 'wide' }));
    expect(q(wide, 0.1)).toBeGreaterThan(1.5 * q(legacy, 0.1));
    expect(q(wide, 0.5)).toBeGreaterThan(1.3 * q(legacy, 0.5));
  });
});

describe('NOSE-GEO / ANAT campagne de validité', () => {
  it.each(['natural', 'wide', 'extreme'] as const)('%s : 250 visages, aucun contrôle bloquant en échec', (amp) => {
    const failures: string[] = [];
    for (let s = 1; s <= 250; s++) for (const c of checkNoseMorphology(generateRandomFace(s, { variety: amp }))) if (!c.ok && c.severity === 'error') failures.push(`${s}:${c.id}`);
    expect(failures).toEqual([]);
  });
  it('chaque famille, forcée, passe les contrôles bloquants (30 graines chacune, amplitude extreme)', () => {
    const failures: string[] = [];
    for (const f of NOSE_FAMILY_NAMES) for (let s = 1; s <= 30; s++) for (const c of checkNoseMorphology(generateRandomFace(s, { variety: 'extreme', noseFamily: f }))) if (!c.ok && c.severity === 'error') failures.push(`${f}/${s}:${c.id}`);
    expect(failures).toEqual([]);
  });
  it('`noseFamily` SEUL (sans `variety`, yeux et proportions historiques) passe aussi les contrôles bloquants', () => {
    const failures: string[] = [];
    for (const f of NOSE_FAMILY_NAMES) for (let s = 1; s <= 30; s++) for (const c of checkNoseMorphology(generateRandomFace(s, { noseFamily: f }))) if (!c.ok && c.severity === 'error') failures.push(`${f}/${s}:${c.id}`);
    expect(failures).toEqual([]);
  });
});

describe('la vérification sait ÉCHOUER (défauts injectés)', () => {
  const F = generateRandomFace(5, { variety: 'wide' });
  const lm = faceLandmarks(F.params, F.width, F.height);
  const g = noseGeometry(F.params, lm);
  it('une silhouette en nœud papillon est détectée, et débouclée par deloop', () => {
    const bow = [{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 10, y: 0 }, { x: 0, y: 10 }];
    expect(selfIntersections(bow)).toBe(1);
    expect(selfIntersections(deloop(bow))).toBe(0);
    expect(noseMorphologyGeometry({ ...g, silhouette: bow }, lm).find((c) => c.id === 'nose-morph-silhouette-simple')?.ok).toBe(false);
  });
  it('une narine hors de son aile et un nez sur la lèvre sont détectés', () => {
    const shifted = { ...g, nostrils: { ...g.nostrils, left: { ...g.nostrils.left, poly: g.nostrils.left.poly.map((p) => ({ x: p.x - 60, y: p.y })) } } };
    expect(noseMorphologyGeometry(shifted, lm).find((c) => c.id === 'nose-morph-nostril-inside-ala')?.ok).toBe(false);
    expect(noseMorphologyGeometry(g, { ...lm, lips: { ...lm.lips, topY: g.baseY - 5 } }).find((c) => c.id === 'nose-morph-above-lip')?.ok).toBe(false);
  });
  it('un nez démesuré pour l\'écart des yeux est détecté (anatomie)', () => {
    const p = FaceParams.parse({ ...F.params, eyeGap: 0.14, nose: { ...F.params.nose, width: 0.28, morph: { ...F.params.nose.morph, alae: { ...F.params.nose.morph.alae, spread: 1 } } } });
    const l2 = faceLandmarks(p, F.width, F.height);
    expect(noseMorphologyAnatomy(noseGeometry(p, l2), l2).find((c) => c.id === 'nose-morph-alar-vs-canthal-max')?.ok).toBe(false);
  });
});

describe('identité : les axes de forme à 0 ne déplacent rien', () => {
  it('un nez historique donne la même géométrie avec ou sans axes explicites à 0', () => {
    const F = generateRandomFace(21);
    const explicit = FaceParams.parse({ ...F.params, nose: { ...F.params.nose, morph: { bridge: { width: 0, hump: 0, humpAt: 0, irregular: 0, deviation: 0 }, tip: { size: 0, point: 0, droop: 0, cleft: 0, deviation: 0, supratip: 0 }, alae: { spread: 0, size: 0, arch: 0, asymmetry: 0 }, nostril: { size: 0, splay: 0 }, columella: { drop: 0 } } } });
    expect(noseGeometry(explicit, faceLandmarks(explicit, F.width, F.height))).toEqual(noseGeometry(F.params, faceLandmarks(F.params, F.width, F.height)));
  });
  it('sans option, le générateur n\'active ni la grammaire ni le fini sculpté', () => {
    const F = generateRandomFace(21);
    expect(F.params.nose.finish).toBe('veil');
    expect(F.noseMorphology).toBeNull();
    expect(F.params.proportions).toBe('canon');
  });
});

describe('relations métamorphiques', () => {
  const nose = (m: object, extra: object = {}): ReturnType<typeof noseGeometry> => {
    const F = generateRandomFace(33);
    const p = FaceParams.parse({ ...F.params, nose: { ...F.params.nose, finish: 'sculpted', ...extra, morph: { ...F.params.nose.morph, ...m } } });
    return noseGeometry(p, faceLandmarks(p, F.width, F.height));
  };
  it('inverser le signe de l\'asymétrie inverse la plus grande aile', () => {
    const a = nose({ alae: { spread: 0, size: 0, arch: 0, asymmetry: 0.8 } }), b = nose({ alae: { spread: 0, size: 0, arch: 0, asymmetry: -0.8 } });
    expect(a.alae.right.outerX).toBeGreaterThan(a.alae.left.outerX);
    expect(b.alae.left.outerX).toBeGreaterThan(b.alae.right.outerX);
    expect(a.alae.right.outerX).toBeCloseTo(b.alae.left.outerX, 6);
  });
  it('la chute de la pointe ne change pas la largeur des ailes', () => {
    const a = nose({ tip: { size: 0, point: 0, droop: 0, cleft: 0, deviation: 0, supratip: 0 } }), b = nose({ tip: { size: 0, point: 0, droop: 1, cleft: 0, deviation: 0, supratip: 0 } });
    expect(b.alae.right.outerX).toBeCloseTo(a.alae.right.outerX, 6);
    expect(b.tip.c.y).toBeGreaterThan(a.tip.c.y);
  });
  it('élargir l\'écartement des ailes élargit la silhouette sans toucher la longueur', () => {
    const a = nose({}), b = nose({ alae: { spread: 1, size: 0, arch: 0, asymmetry: 0 } });
    expect(b.alae.right.outerX).toBeGreaterThan(1.2 * a.alae.right.outerX);
    expect(b.baseY).toBe(a.baseY);
  });
  it('une pointe grosse reste plus étroite que les ailes (borne notée dans les contraintes)', () => {
    const g = nose({ tip: { size: 1, point: 0, droop: 0, cleft: 0, deviation: 0, supratip: 0 }, alae: { spread: -1, size: 0, arch: 0, asymmetry: 0 } });
    expect(g.tip.rx * 1.4).toBeLessThanOrEqual(g.alae.right.outerX + 1e-6);
    expect(g.regions.constraints.some((a) => a.id === 'tip-inside-alae')).toBe(true);
  });
});

describe('style : le fini sculpté respecte le cel', () => {
  it('en aplats, aucun flou ni dégradé radial dans le nez ; en lisse, la règle n\'est pas émise', () => {
    const cel = checkNoseMorphology(generateRandomFace(9, { variety: 'wide', anatomy: { style: 'cel' } }));
    expect(cel.find((c) => c.id === 'nose-morph-cel-hard-edges')?.ok).toBe(true);
    expect(checkNoseMorphology(generateRandomFace(9, { variety: 'wide' })).some((c) => c.id === 'nose-morph-cel-hard-edges')).toBe(false);
  });
});

describe('NOSE-RND-07 couverture des asymétries', () => {
  const N = 1000;
  // Parts voulues par amplitude (`NOSE_AMPLITUDES` : strongShare, lightShare) ; tolérance ±0,05 sur 1 000 graines (écart-type d'un tirage ≈ 0,016).
  it.each([['natural', 0.04, 0.38], ['wide', 0.1, 0.4], ['extreme', 0.2, 0.42]] as const)('%s : ≈ %d%% forte, ≈ %d%% légère, le reste symétrique', (amp, strong, light) => {
    const c = { none: 0, light: 0, strong: 0 };
    for (let s = 1; s <= N; s++) c[composeNose(s, { amplitude: amp }).asymmetry]++;
    expect(Math.abs(c.strong / N - strong)).toBeLessThan(0.05);
    expect(Math.abs(c.light / N - light)).toBeLessThan(0.05);
    expect(Math.abs(c.none / N - (1 - strong - light))).toBeLessThan(0.05);
  });
  it('le côté dominant est tiré à parts égales, et une asymétrie « none » ne déplace aucune aile', () => {
    let right = 0, lop = 0;
    for (let s = 1; s <= N; s++) {
      const n = composeNose(s, { amplitude: 'extreme' });
      const a = get(n.nose, 'morph.alae.asymmetry');
      if (n.asymmetry === 'none') expect(a).toBe(0); else { lop++; if (a > 0) right++; }
    }
    expect(right / lop).toBeGreaterThan(0.42);
    expect(right / lop).toBeLessThan(0.58);
  });
  it('l\'option `asymmetry` force le niveau', () => { expect(composeNose(3, { asymmetry: 'strong' }).asymmetry).toBe('strong'); expect(Math.abs(get(composeNose(3, { asymmetry: 'strong' }).nose, 'morph.alae.asymmetry'))).toBeGreaterThan(0.55); });
});

describe('NOSE-VIS-01 régression visuelle : chaque axe de forme change réellement l\'image', () => {
  // Même mesure que `scripts/diversity/nose-axes.ts` (cadre racine → philtrum, seuil 0,25 % du cadre) ; 12 rendus.
  it.each([['morph.bridge.hump', -1, 1], ['morph.tip.size', -1, 1], ['morph.tip.droop', -1, 1], ['morph.tip.cleft', 0, 1], ['morph.alae.spread', -1, 1], ['morph.nostril.size', -1, 1]] as const)('%s : %d → %d change au moins %i px', (path, lo, hi) => {
    expect(changedPixels(noseCrop(102, 'sculpted', { [path]: lo }).pixels, noseCrop(102, 'sculpted', { [path]: hi }).pixels)).toBeGreaterThanOrEqual(VISIBLE_PX);
  }, 60_000);
  it('le fini sculpté rend visibles des axes que le fini actuel laisse invisibles (philtrum.blend, root.depth)', () => {
    const d = (finish: 'veil' | 'sculpted', path: string): number => changedPixels(noseCrop(102, finish, { [path]: 0 }).pixels, noseCrop(102, finish, { [path]: 1 }).pixels);
    expect(d('veil', 'root.depth')).toBeLessThan(VISIBLE_PX);
    expect(d('sculpted', 'root.depth')).toBeGreaterThanOrEqual(VISIBLE_PX);
  }, 60_000);
});
