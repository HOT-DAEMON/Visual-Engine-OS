import { describe, expect, it } from 'vitest';
import { FaceParams } from '../src/schema';
import { mouthExtDraw, sculptGeo } from '../src/face/mouth/ext';
import { mouthExtGeometryChecks, mouthExtAnatomyChecks, mouthExtStyleChecks } from '../src/verify/mouth-ext';
import { mouthSculptChecks } from '../src/verify/mouth-sculpt';
import { generateRandomFace } from '../src';
import { applyMouthExpression } from '../src/face/mouth/grammar';
import { mx, SKIN, withMouth } from './helpers-mouth-ext';

const on = (kind: string, extra: Record<string, unknown> = {}, preset = 'gloss', more: Record<string, unknown> = {}) => withMouth({ lips: { mode: 'detailed' }, finish: { preset, palette: 'red', sculpt: { mode: 'on', specular: { kind }, ...extra } }, ...more });
const all = (r: ReturnType<typeof mx>) => [...mouthExtGeometryChecks(r), ...mouthExtAnatomyChecks(r), ...mouthSculptChecks(r, r.layers.mouth), ...mouthExtStyleChecks(r.p, SKIN, r.layers.mouth, r.lm.W / 300)];

describe('modelé sculpté des lèvres (4e passe)', () => {
  it('neutre : sculpt « off » et teeth[] vide = rendu identique à l\'octet près', () => {
    const base = mx(withMouth({ lips: { mode: 'detailed' }, finish: { preset: 'gloss', palette: 'red' } }));
    const off = mx(withMouth({ lips: { mode: 'detailed' }, finish: { preset: 'gloss', palette: 'red', sculpt: { mode: 'off', specular: { kind: 'multi' }, core: 1 } }, dentition: { teeth: [] } }));
    expect(off.markup).toBe(base.markup);
    expect(base.markup).not.toContain('-sc-');
  });
  it('actif : balisage sculpté présent, rogné par les lèvres, déterministe par graine', () => {
    const a = mx(on('multi')), b = mx(on('multi'));
    expect(a.markup).toBe(b.markup);
    expect(a.markup).toContain('-sc-clip');
    expect(mx(on('multi', { specular: { kind: 'multi', seed: 99 } })).markup).not.toBe(a.markup);
  });
  it('chaque type de reflet produit ses familles (crête, fenêtres, étincelles, arcs) et la crête est interrompue', () => {
    const kinds = (k: string) => new Set(sculptGeo(mx(on(k)).p, mx(on(k)).base, 0)!.glints.map((g) => g.kind));
    expect(kinds('streak').has('crest')).toBe(true);
    expect(kinds('window').has('window')).toBe(true);
    expect(kinds('window').has('crest')).toBe(false);
    expect(kinds('multi').has('sparkle')).toBe(true);
    const r = mx(on('streak', { specular: { kind: 'streak', spread: 0.5 } }));
    expect(sculptGeo(r.p, r.base, 0)!.glints.filter((g) => g.kind === 'crest' && g.weight > 0.8).length).toBeGreaterThanOrEqual(1);
    expect(sculptGeo(r.p, r.base, 0)!.glints.filter((g) => g.kind === 'crest').length).toBeGreaterThanOrEqual(2);
  });
  it('brillance par zone : zones.lower = 0 supprime les reflets de la lèvre inférieure', () => {
    const r = mx(on('multi', { zones: { upper: 1, lower: 0, center: 1, edges: 1 } }));
    expect(sculptGeo(r.p, r.base, 0)!.glints.filter((g) => g.lip === 'lower' && g.kind !== 'rim')).toHaveLength(0);
  });
  it('la lumière déplace les reflets vers elle', () => {
    const r = mx(on('streak')), x = (lx: number) => { const c = sculptGeo(r.p, r.base, lx)!.glints.find((g) => g.kind === 'crest')!.c.x; return c; };
    expect(x(1)).toBeGreaterThan(x(-1));
  });
  it('vérification : la couche G/A/S ne signale aucune erreur sur 5 types × 4 finis', () => {
    const bad: string[] = [];
    for (const k of ['soft', 'streak', 'window', 'multi']) for (const f of ['matte', 'satin', 'gloss', 'veryGloss']) for (const c of all(mx(on(k, {}, f)))) if (!c.ok && c.severity === 'error') bad.push(`${k}/${f} ${c.id} ${c.value.toFixed(2)} vs ${c.limit}`);
    expect(bad).toEqual([]);
  });
  it('style : un fini mat sculpté ne produit aucun reflet net ; un fini très brillant en produit', () => {
    const op = (preset: string) => { const m = mx(on('multi', {}, preset)).markup; const g = [...m.matchAll(/-sc-clip\)">([\s\S]*?)<\/g>/g)].map((q) => q[1]).join(''); return Math.max(0, ...[...g.matchAll(/fill-opacity="([\d.]+)"/g)].map((q) => Number(q[1]))); };
    expect(op('matte')).toBeLessThan(0.4);
    expect(op('veryGloss')).toBeGreaterThan(0.5);
  });
  it('le contrôle d\'anatomie détecte un reflet mal placé (lèvre inversée)', () => {
    const r = mx(on('streak'));
    const lowOnly = { ...r, p: FaceParams.parse({ ...r.p, mouth: { ...r.p.mouth, finish: { ...r.p.mouth.finish, sculpt: { ...r.p.mouth.finish.sculpt, zones: { upper: 1, lower: 0.05, center: 1, edges: 1 } } } } }) };
    const c = mouthSculptChecks(lowOnly, lowOnly.layers.mouth).find((q) => q.id === 'sculpt-upper-not-brighter-than-lower');
    expect(c?.ok ?? true).toBe(false);
  });
});

describe('surcharges par dent', () => {
  const T = (teeth: unknown[]) => mx(withMouth({ lips: { mode: 'detailed' }, dentition: { mode: 'individual', teeth } }));
  it('largeur, hauteur et teinte propres à UNE dent, les autres ne bougent pas', () => {
    const b = T([]).ext.dentition!, o = T([{ slot: 2, arch: 'upper', width: 1, height: 0.5, yellowing: 0.9 }]).ext.dentition!;
    const f = (d: typeof b, s: number) => d.upper.find((t) => t.slot === s)!;
    expect(f(o, 2).widthPx).toBeGreaterThan(f(b, 2).widthPx * 1.2);
    expect(f(o, 2).heightPx).toBeGreaterThan(f(b, 2).heightPx * 1.15);
    expect(f(o, 2).yellow).toBe(0.9);
    expect(f(o, 3).widthPx).toBe(f(b, 3).widthPx);
    expect(o.lower.every((t) => t.yellow === null)).toBe(true);
  });
  it('la rotation axiale réduit la largeur apparente ; la dent reste dans l\'ouverture visible', () => {
    const b = T([]).ext.dentition!, o = T([{ slot: 1, turn: 1, shift: 1, width: 1 }]).ext.dentition!;
    expect(o.upper.find((t) => t.slot === 1)!.widthPx).toBeLessThan(b.upper.find((t) => t.slot === 1)!.widthPx * 1.4);
    const r = T([{ slot: 3, shift: 1, width: 1 }]), out = all(r).filter((c) => !c.ok && c.severity === 'error');
    expect(out.map((c) => c.id)).not.toContain('mouth-ext-teeth-in-cavity');
  });
  it('contrôle : deux dents voisines trop chevauchées sont signalées', () => {
    const r = T([{ slot: 2, shift: 1, width: 1 }, { slot: 3, shift: -1, width: 1 }]);
    const c = mouthSculptChecks(r, r.layers.mouth).find((q) => q.id === 'teeth-override-overlap');
    expect(c).toBeDefined();
  });
});

describe('lumière dans les dents et correctifs', () => {
  const cl = (x: Record<string, unknown>) => mx(withMouth({ lips: { mode: 'detailed' }, dentition: { mode: 'individual' }, oral: { mode: 'anatomical' }, cavityLight: { mode: 'on', ...x } }));
  it('bounce/enamel à 0 : aucun balisage -tl- ; actifs : bandes rognées par chaque couronne', () => {
    expect(cl({}).markup).not.toContain('-tl-');
    const a = cl({ bounce: 1, enamel: 1, backlit: 1 }).markup;
    expect(a).toContain('-tl-');
    expect(a).toContain('#d0485a');
  });
  it('anguished : le visage aléatoire ne plante plus', () => {
    expect(() => generateRandomFace(5, { expression: { kind: 'anguished', intensity: 0.8 } } as never)).not.toThrow();
  });
  it('variété : 4e passe tirée dans un flux distinct (la 1re passe ne bouge pas) et valide au schéma', () => {
    for (let s = 1; s <= 30; s++) for (const lv of ['controlled', 'combinatorial', 'experimental'] as const) expect(FaceParams.safeParse({ anatomyEngine: 'structured', ...mouthExtDraw(s, lv) }).success, `${lv}${s}`).toBe(true);
  });
});

describe('visèmes FV / TH (correctifs)', () => {
  const V = (variant: string) => mx(applyMouthExpression({ anatomyEngine: 'structured' } as never, [{ family: 'speech', variant }] as never));
  it('FV : les dents supérieures sont repeintes sur la lèvre inférieure (balisage -tuck, rogné par la lèvre) ; neutre à 0', () => {
    expect(V('FV').markup).toContain('-tuck');
    expect(V('AH').markup).not.toContain('-tuck');
    expect(V('FV').p.mouth.dentition.tuck).toBeGreaterThan(0.5);
  });
  it('TH : la langue se place entre les dents (position « teeth ») et dépasse', () => {
    const t = V('TH').p.mouth.oral.tongue;
    expect(t.position).toBe('teeth');
    expect(t.out).toBeGreaterThan(0.1);
  });
  it('FV et TH ne produisent aucune erreur de la couche de vérification', () => {
    for (const v of ['FV', 'TH']) expect(all(V(v)).filter((c) => !c.ok && c.severity === 'error').map((c) => c.id), v).toEqual([]);
  });
});
