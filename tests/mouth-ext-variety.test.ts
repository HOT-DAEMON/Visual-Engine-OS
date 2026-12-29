import { describe, expect, it } from 'vitest';
import { FaceParams } from '../src/schema';
import { mouthExtDraw, type VarietyLevel } from '../src/face/mouth/ext';
import { mx } from './helpers-mouth-ext';

const EXT = /^(lips|aperture|commissure|dentition|oral|finish|repr|saliva|muscles)\./;
/** Feuilles numériques d'un objet, par chemin pointé (les tableaux et les null sont ignorés). */
function leaves(o: unknown, pre = ''): Record<string, number> {
  const out: Record<string, number> = {};
  if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, v] of Object.entries(o)) Object.assign(out, leaves(v, pre ? `${pre}.${k}` : k));
  else if (typeof o === 'number') out[pre] = o;
  return out;
}
const sample = (lv: VarietyLevel, n = 300) => Array.from({ length: n }, (_, i) => leaves(mouthExtDraw(i + 1, lv).mouth));

describe('générateur de bouche étendue : variété', () => {
  const schemaAxes = Object.keys(leaves(FaceParams.parse({}).mouth)).filter((k) => EXT.test(k));
  it.each(['controlled', 'combinatorial', 'experimental'] as const)('%s : déterministe, et le schéma valide la bouche tirée', (lv) => {
    expect(JSON.stringify(mouthExtDraw(7, lv))).toBe(JSON.stringify(mouthExtDraw(7, lv)));
    for (let s = 1; s <= 25; s++) expect(FaceParams.safeParse({ anatomyEngine: 'structured', ...mouthExtDraw(s, lv) }).success, `${lv} ${s}`).toBe(true);
  });
  it('combinatoire : chaque axe numérique des extensions varie sur 300 tirages (aucun axe figé)', () => {
    const rows = sample('combinatorial');
    const frozen = schemaAxes.filter((a) => new Set(rows.map((r) => r[a])).size < 2);
    expect(frozen).toEqual([]);
  });
  it('les niveaux sont ordonnés : « controlled » couvre moins de plage que « combinatorial », « experimental » plus de valeurs extrêmes', () => {
    const spread = (rows: Record<string, number>[], a: string): number => { const v = rows.map((r) => r[a] as number); return Math.max(...v) - Math.min(...v); };
    const c = sample('controlled'), b = sample('combinatorial'), e = sample('experimental');
    expect(spread(c, 'lips.vermilion.height')).toBeLessThan(spread(b, 'lips.vermilion.height'));
    const extreme = (rows: Record<string, number>[]): number => rows.filter((r) => (r['lips.projection'] as number) < -0.9 || (r['lips.projection'] as number) > 0.9).length;
    expect(extreme(e)).toBeGreaterThan(extreme(b));
  });
  it('le flux est dérivé : un tirage ne dépend que de sa graine et de son niveau', () => {
    expect(JSON.stringify(mouthExtDraw(5, 'controlled'))).not.toBe(JSON.stringify(mouthExtDraw(5, 'combinatorial')));
    expect(() => mx({ ...mouthExtDraw(5, 'experimental') } as never)).not.toThrow();
  });
});
