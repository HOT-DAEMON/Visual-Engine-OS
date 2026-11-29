import { describe, expect, it } from 'vitest';
import { ARCHETYPES, type BodyInput } from '../src/body';
import { bodyVolumes, type VolumeSet } from '../src/body/volume';
import { handChecks10 } from '../src/verify/body-10';
import { bodyHost } from '../scripts/lib/body-host';

const H = bodyHost(), ALL = Object.keys(ARCHETYPES) as (keyof typeof ARCHETYPES)[];
type R = Record<string, { ok: boolean; detail: string }>;
type Vol = VolumeSet['volumes'][number];
const hand = (set: VolumeSet, raw: BodyInput): R => Object.fromEntries(handChecks10(set, raw, H.a).map((c) => [c.id, { ok: c.ok, detail: c.detail }]));
const swap = (set: VolumeSet, f: (v: Vol) => Vol | null): VolumeSet => { const vs = set.volumes.map(f).filter((v): v is Vol => v !== null); return { ...set, volumes: vs, byId: new Map(vs.map((v) => [v.id, v])) }; };
const adult = (): { raw: BodyInput; set: VolumeSet } => { const raw = ARCHETYPES.adultMale as BodyInput; return { raw, set: bodyVolumes(raw, H.a, {}) }; };
const IDS = ['hand.geo.diamonds-placed', 'hand.geo.diamonds-inside-palm', 'hand.geo.thumb-metacarpal-attached', 'hand.ana.diamond-aspect', 'hand.ana.thenar-length', 'hand.ana.thumb-abduction', 'hand.sty.diamonds-visible', 'hand.sty.palm-pad-visible'];

describe('itération 10 — main : losanges de tendons, métacarpien du pouce, coussinet palmaire, thénar, abduction du pouce (3 couches)', () => {
  it.each(ALL)('%s : les 8 contrôles de la main passent', (n) => {
    const raw = ARCHETYPES[n] as BodyInput, r = hand(bodyVolumes(raw, H.a, {}), raw);
    expect(Object.keys(r).sort()).toEqual([...IDS].sort());
    for (const k of IDS) expect(r[k]!.ok, `${k}: ${r[k]!.detail}`).toBe(true);
  });
  it.each(['baby', 'toddler', 'child', 'thin', 'obese', 'elderMale', 'elderFemale'] as const)('%s : le style des losanges (palier 2) est NON APPLICABLE, pas prouvé visuellement', (n) => {
    const raw = ARCHETYPES[n] as BodyInput, r = hand(bodyVolumes(raw, H.a, {}), raw);
    expect(r['hand.sty.diamonds-visible']!.detail).toContain('non applicable');
  });
  it.each(['adultMale', 'adultFemale', 'teenMale', 'teenFemale', 'muscular', 'veryMuscular'] as const)('%s : les losanges changent réellement l’image de dos (style PROUVÉ)', (n) => {
    const raw = ARCHETYPES[n] as BodyInput, r = hand(bodyVolumes(raw, H.a, {}), raw);
    expect(r['hand.sty.diamonds-visible']!.detail).not.toContain('non applicable');
    expect(r['hand.sty.diamonds-visible']!.detail).toMatch(/change \d+ pixels/);
  });
  it('négatif géométrie : des losanges décalés d’un doigt de large en dehors de leur couloir échouent', () => {
    const { raw, set } = adult(), r = hand(swap(set, (v) => (/^diamond\.[1-4]\.L$/.test(v.id) ? { ...v, stations: v.stations.map((q) => ({ ...q, c: { ...q.c, z: q.c.z + 40 } })) } : v)), raw);
    expect(r['hand.geo.diamonds-placed']!.ok, r['hand.geo.diamonds-placed']!.detail).toBe(false);
  });
  it('négatif géométrie : sans métacarpien du pouce, le contrôle d’attache échoue', () => {
    const { raw, set } = adult(), r = hand(swap(set, (v) => (v.id.startsWith('thumb-metacarpal') ? null : v)), raw);
    expect(r['hand.geo.thumb-metacarpal-attached']!.ok).toBe(false);
  });
  it('négatif anatomie : un losange trois fois plus large n’a plus l’allongement mesuré sur ref-05', () => {
    const { raw, set } = adult(), r = hand(swap(set, (v) => (v.id === 'diamond.2.L' ? { ...v, stations: v.stations.map((q) => ({ ...q, a: q.a * 3 })) } : v)), raw);
    expect(r['hand.ana.diamond-aspect']!.ok, r['hand.ana.diamond-aspect']!.detail).toBe(false);
  });
  it('négatif anatomie : un thénar raccourci de moitié échoue', () => {
    const { raw, set } = adult(), r = hand(swap(set, (v) => (v.id === 'thenar.L' ? { ...v, stations: v.stations.slice(0, 2) } : v)), raw);
    expect(r['hand.ana.thenar-length']!.ok, r['hand.ana.thenar-length']!.detail).toBe(false);
  });
  it('négatif anatomie : un pouce parallèle à l’index (non écarté) échoue', () => {
    const { raw, set } = adult(), idx = set.byId.get('finger.1.1.L')!, r = hand(swap(set, (v) => (v.id === 'finger.0.1.L' ? { ...v, stations: idx.stations } : v)), raw);
    expect(r['hand.ana.thumb-abduction']!.ok, r['hand.ana.thumb-abduction']!.detail).toBe(false);
  });
  it('négatif style : sans coussinet palmaire, la main échoue', () => {
    const { raw, set } = adult(), r = hand(swap(set, (v) => (v.id.startsWith('palm-pad.') ? null : v)), raw);
    expect(r['hand.sty.palm-pad-visible']!.ok, r['hand.sty.palm-pad-visible']!.detail).toBe(false);
  });
  it('négatif géométrie : un losange deux fois et demie trop large dépasse de la paume', () => {
    const { raw, set } = adult(), r = hand(swap(set, (v) => (v.id === 'diamond.4.L' ? { ...v, stations: v.stations.map((q) => ({ ...q, a: q.a * 2.5 })) } : v)), raw);
    expect(r['hand.geo.diamonds-inside-palm']!.ok, r['hand.geo.diamonds-inside-palm']!.detail).toBe(false);
  });
});
