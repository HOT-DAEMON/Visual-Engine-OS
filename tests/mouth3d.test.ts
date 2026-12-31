import { describe, expect, it } from 'vitest';
import { generateRandomProfile } from '../src/generation/random-skull';
import { headSpecFromProfile } from '../src/head-turntable/engines/from-face';
import { buildParts } from '../src/head-turntable/parts';
import { animate, assemble, blend, express, EXPRESSIONS, fromFaceMouth, generateMouth, Mouth3D, poseAt, renderHeadWithMouth, renderMouth, type ExpressionName } from '../src/mouth3d';
import { rotationMatrix, verifyMouth } from '../src/mouth3d/verify';
import { checkAnatomy } from '../src/mouth3d/verify/anatomy';
import { checkGeometry } from '../src/mouth3d/verify/geometry';
import { mandible } from '../src/mouth3d/pose/mandible';

const failed = (c: { ok: boolean; id: string; value: number }[]) => c.filter((k) => !k.ok).map((k) => `${k.id}=${k.value}`);

describe('mouth3d : contrat et déterminisme', () => {
  it('la bouche vide est valide et un champ inconnu est refusé', () => {
    expect(() => Mouth3D.parse({})).not.toThrow();
    expect(() => Mouth3D.parse({ lips: { inconnu: 1 } })).toThrow();
  });
  it('même description, mêmes pixels', () => {
    const q = generateMouth(12).mouth, o = { width: 120, height: 96, ss: 1 };
    expect(renderMouth(q, o).png.equals(renderMouth(q, o).png)).toBe(true);
  });
});

describe('mouth3d : anatomie et géométrie', () => {
  it.each([['repos', {}], ['grande ouverte', { jaw: { open: 1 } }], ['propulsion et latéralité', { jaw: { open: 0.3, protrude: 1, lateral: 1 } }], ['moue', { muscles: { pucker: 1 } }], ['rire', { muscles: { smile: 1, part: 1 }, jaw: { open: 0.6 } }]] as const)('%s : tous les contrôles passent', (_n, q) => {
    const A = assemble(q);
    expect(failed([...checkGeometry(A), ...checkAnatomy(A)])).toEqual([]);
  });
  it('la mandibule pivote puis glisse, sans dépasser l’amplitude physiologique', () => {
    let previous = 0;
    for (let open = 0; open <= 1.0001; open += 0.1) {
      const J = mandible({ open: Math.min(1, open), protrude: 0, lateral: 0, clench: 0 });
      expect(J.drop).toBeGreaterThanOrEqual(previous - 1e-9); previous = J.drop;
    }
    expect(previous).toBeGreaterThan(35); expect(previous).toBeLessThan(55);
  });
  it('les lèvres peuvent rester closes mâchoire ouverte', () => {
    const A = assemble({ jaw: { open: 0.4 }, muscles: { seal: 1 } });
    expect(A.rig.gap).toBeLessThan(0.01); expect(A.jaw.drop).toBeGreaterThan(10);
  });
  it('une dent se règle seule : absente, les autres ne bougent pas', () => {
    const a = assemble({}), b = assemble({ teeth: { each: { '12': { missing: true } } } });
    expect(b.meshes.length).toBe(a.meshes.length - 1);
    const p = (A: typeof a) => A.meshes.find((m) => m.name === 'tooth-21')!.P[50];
    expect(p(b)).toEqual(p(a));
  });
});

describe('mouth3d : comportements', () => {
  it('chaque expression reste géométriquement saine', () => {
    for (const name of Object.keys(EXPRESSIONS) as ExpressionName[]) expect([name, failed(checkGeometry(assemble(express({}, [{ name }]))))]).toEqual([name, []]);
  });
  it('les expressions se composent sans écraser la base', () => {
    const q = express({ lips: { upper: 11 } }, [{ name: 'smile' }, { name: 'surprise', intensity: 0.5 }]);
    expect(q.lips!.upper).toBe(11); expect(q.muscles!.smile).toBeGreaterThan(0.5); expect(q.jaw!.open).toBeCloseTo(0.31, 2);
  });
  it('parole : /m/ ferme les lèvres, /f/ rentre la lèvre inférieure, /a/ ouvre', () => {
    const phones = [{ p: 'a', start: 0, dur: 0.15 }, { p: 'm', start: 0.15, dur: 0.1 }, { p: 'a', start: 0.25, dur: 0.15 }, { p: 'f', start: 0.4, dur: 0.12 }];
    expect(poseAt(phones, 0.2).seal).toBeGreaterThan(0.9); expect(poseAt(phones, 0.46).tuck).toBeGreaterThan(0.85); expect(poseAt(phones, 0.07).open).toBeGreaterThan(0.3);
    const frames = animate({}, phones, 25);
    expect(frames.length).toBe(Math.round(0.52 * 25) + 1);
    expect(assemble(frames[5]!.mouth).rig.gap).toBeLessThan(0.8);
  });
  it('interpolation : extrémités exactes, milieu intermédiaire', () => {
    const a = { jaw: { open: 0 } }, b = { jaw: { open: 0.8 } };
    expect(blend(a, b, 0)).toEqual(a); expect(blend(a, b, 1)).toEqual(b); expect(blend(a, b, 0.5).jaw.open).toBeCloseTo(0.4);
  });
  it('pont FaceMouth : les profils existants deviennent des bouches 3D valides', () => {
    for (let seed = 1; seed <= 30; seed++) expect(() => Mouth3D.parse(fromFaceMouth(generateRandomProfile(seed).face.params))).not.toThrow();
  }, 240_000);   // 30 visages aléatoires : la génération seule dépasse le délai par défaut
});

describe('mouth3d : variété corrélée (1000 graines)', () => {
  const all = Array.from({ length: 1000 }, (_, i) => generateMouth(i + 1));
  const corr = (x: number[], y: number[]): number => {
    const mx = x.reduce((a, b) => a + b) / x.length, my = y.reduce((a, b) => a + b) / y.length;
    let xy = 0, xx = 0, yy = 0;
    x.forEach((v, i) => { xy += (v - mx) * (y[i]! - my); xx += (v - mx) ** 2; yy += (y[i]! - my) ** 2; });
    return xy / Math.sqrt(xx * yy);
  };
  it('toutes valides', () => { for (const g of all) Mouth3D.parse(g.mouth); });
  it('les propriétés liées varient ensemble', () => {
    const P = all.map((g) => Mouth3D.parse(g.mouth));
    expect(corr(P.map((q) => q.lips.upper), P.map((q) => q.lips.lower))).toBeGreaterThan(0.7);
    expect(corr(P.map((q) => q.lips.upper), P.map((q) => q.lips.projection))).toBeGreaterThan(0.3);
    expect(corr(all.map((g) => g.latents.age), P.map((q) => q.teeth.wear))).toBeGreaterThan(0.7);
    expect(corr(all.map((g) => g.latents.age), P.map((q) => q.cheeks.nasolabial))).toBeGreaterThan(0.7);
  });
});

describe('mouth3d : rotations et tête entière', () => {
  it('matrice des trois axes (pas de 45°) : ni percée ni disparition, symétrie gauche/droite', () => {
    const m = rotationMatrix({ jaw: { open: 0.5 }, muscles: { smile: 0.5 } }, 45);
    expect(m.poses).toBe(125); expect(m.failures).toEqual([]); expect(m.maxMirrorDrift).toBeLessThan(0.02);
  });
  it('contrôles de style sur le gros plan', () => { expect(failed(verifyMouth({ jaw: { open: 0.5 }, muscles: { smile: 0.6 } }, { width: 240, height: 180 }).checks)).toEqual([]); });
  it('tête entière : bouche visible, nuque sans fuite, tête hôte non modifiée', () => {
    const spec = headSpecFromProfile(generateRandomProfile(7), undefined, { knots: [[0, -1], [180, -1]] });
    const before = JSON.stringify(buildParts(spec)[0]!.P.slice(0, 200));
    const front = renderHeadWithMouth(spec, { jaw: { open: 0.5 } }, { yaw: 0, pitch: 0 }, { ss: 1 }), side = renderHeadWithMouth(spec, { jaw: { open: 0.5 } }, { yaw: 90, pitch: 0 }, { ss: 1 });
    expect(front.visible[2]).toBeGreaterThan(200); expect(front.visible[4]).toBeGreaterThan(20);
    // Fond de bouche = oropharynx (MAT.palate, 7) + poche (MAT.cavity, 8) : visible de face, pas à travers la joue.
    const deep = (v: Record<number, number>): number => (v[7] ?? 0) + (v[8] ?? 0);
    expect(deep(front.visible)).toBeGreaterThan(100); expect(deep(side.visible)).toBeLessThan(deep(front.visible) * 0.35);
    expect(JSON.stringify(buildParts(spec)[0]!.P.slice(0, 200))).toBe(before);
  });
});
