import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/core/prng';
import { compileScene } from '../src';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { PHOTO4_IRIS_FAMILIES, photoIrisFamily4 } from '../src/generation/eye-iris-families-photo4';
import { applyShapeFamily } from '../src/generation/eye-shape-families51';
import { inkMixOf, tracedInk } from '../src/geometry/eye/envelope-ink';
import { inkModOf } from '../src/geometry/eye/ink-deform';
import { TRACED_PAINT } from '../src/geometry/eye/opening-families';
import { openingGeometry } from '../src/geometry/eye';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';

/** PASSE 52 — habillage, encre tracée pilotable, plis non doublés, atomes d'iris. */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const BASE = { kind: 'eye', id: 'p52', seed: 7, shape: { width: 240, height: 140 } };
const traced = (fam: string): Obj => applyShapeFamily(BASE as never, fam as never) as Obj;
const svg = (e: Obj): string => (compileScene({ width: 400, height: 400, objects: [{ ...e, transform: { x: 200, y: 240 } }] } as never) as { svg: string }).svg;
const errors = (e: Obj): string[] => verifyEye(EyeSpec.parse(e)).checks.filter((c) => !c.ok && c.severity === 'error').map((c) => c.id);

describe('habillage mesuré sur les références', () => {
  it('la famille porte ses couleurs : ombre lavande (réf. 14), liner et fard roses (réf. 33)', () => {
    expect(traced('tall').lids.paint.cast).toBe(TRACED_PAINT.tall!.cast);
    expect(traced('feline').lids.paint).toMatchObject({ halo: TRACED_PAINT.feline!.halo, line: TRACED_PAINT.feline!.line });
    expect(svg(traced('tall'))).toContain('p52-paint-cast');
    expect(svg(traced('feline'))).toContain('p52-paint-halo');
  });
  it('anatomie : une ombre portée plus claire qu’une ombre est refusée', () => {
    const e = traced('tall'); e.lids = { ...e.lids, paint: { cast: '#ffffff' } };
    expect(errors(e)).toContain('paint-cast-is-shadow');
  });
});

describe('encre tracée : réglages consommés', () => {
  const ink = (e: Obj): string => { const p = EyeSpec.parse(e); return JSON.stringify(tracedInk(inkMixOf(p.shape), openingGeometry(p.shape, p.canthi), inkModOf(p))); };
  it('longueur, courbure, éventail, nombre et épaisseur déforment l’encre ; les valeurs neutres gardent le relevé', () => {
    const e = traced('glamour'); const p = EyeSpec.parse(e);
    expect(ink(e)).toBe(JSON.stringify(tracedInk(inkMixOf(p.shape), openingGeometry(p.shape, p.canthi))));
    for (const patch of [{ length: 0.4 }, { curl: 1 }, { sweep: 55 }, { count: 0 }]) expect(ink({ ...e, lashes: { ...e.lashes, upper: { ...e.lashes.upper, ...patch } } })).not.toBe(ink(e));
    expect(ink({ ...e, lids: { ...e.lids, thickness: 0.09 } })).not.toBe(ink(e));
  });
  it('une paupière à pli soudé (planche 13) n’emprunte jamais un second pli', () => {
    const e = traced('velvet'); const own = ink(e);
    expect(ink({ ...e, shape: { ...e.shape, ink: { upper: 'velvet', lower: 'velvet', crease: 'fierce' } } }).length).toBeLessThanOrEqual(own.length);
  });
});

describe('œil tracé : les composants de peau restent branchés', () => {
  it('la paupière inférieure (`lids.lower`) se dessine aussi sous un œil tracé', () => {
    const e = traced('glamour'); const lower = { ...e, lids: { ...e.lids, lower: { bulge: 0.8 } } };
    expect(svg(lower)).toContain('p52-lower-bulge');
    expect(svg(e)).not.toContain('p52-lower-bulge');
  });
});

describe('iris retravaillés', () => {
  const eye = (f: (typeof PHOTO4_IRIS_FAMILIES)[number]): Obj => applyIrisPreset({ ...BASE, iris: { radius: 0.47, material: {} } } as never, photoIrisFamily4(f, mulberry32(3)), 'round', false) as Obj;
  it('les 13 familles ne lèvent aucune erreur de vérification', () => { for (const f of PHOTO4_IRIS_FAMILIES) expect([f, errors(eye(f))]).toEqual([f, []]); });
  it('réf. 37 : le disque est découpé en festons ; les autres restent des disques', () => {
    expect(svg(eye('scallop-bloom'))).toContain('p52-scallop');
    expect(svg(eye('wheel'))).not.toContain('p52-scallop');
  });
});
