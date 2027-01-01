import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { faceLandmarks } from '../src/face';
import { makeCollider } from '../src/face/hair/sim/collider';
import { simulateChain } from '../src/face/hair/sim/verlet';
import { ensureBuiltinRepresentations } from '../src/hair-grammar/repr/init';
import { getRepresentation, listRepresentations } from '../src/hair-grammar/repr/registry';
import { airVelocity, aroundHead, chainsOf, dragAcceleration, GRAVITY, headState, initSim, localToWorld, renderSweep, rigidSource, stepSim, sweepSource, verletSource, volumeSource, windFrom, windToward, worldToLocal,
  type FrameInput, type HairSource, type Local, type SimState, type WindSpec } from '../src/hair-grammar/runtime';
import { structureOf } from '../src/hair-grammar/structure/build';
import { turnSvg } from '../src/hair-grammar/sweep/turn/scene';
import { apply, headMatrix, type HeadPose, type V3 } from '../src/hair-grammar/sweep/turn/space';

const src = sweepSource(2);
const FPS = 24;
/** Avance `seconds` secondes ; `at` donne l'entrée de chaque image. */
function play(s: HairSource, seconds: number, at: (t: number) => Omit<FrameInput, 'time'> = () => ({ pose: {} }), from?: SimState, fps = FPS): SimState {
  let st = from ?? initSim(s, { time: 0, ...at(0) }); const t0 = st.time;
  for (let i = 1; i <= Math.round(seconds * fps); i++) st = stepSim(s, st, { time: t0 + i / fps, ...at(t0 + i / fps) });
  return st;
}
const held = (pose: HeadPose, wind?: WindSpec) => () => ({ pose, ...(wind ? { wind } : {}) });
/** Écart à la cible : plus grand, et moyen (vecteur). */
function gap(s: HairSource, st: SimState): { max: number; mean: V3; per: V3[][] } {
  const { points, target } = chainsOf(s, st); let max = 0, n = 0; const mean = [0, 0, 0];
  const per = points.map((c, i) => c.map((p, j) => { const q = target[i]![j]!; const e: V3 = [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; max = Math.max(max, Math.hypot(...e)); for (let k = 0; k < 3; k++) mean[k]! += e[k]!; n++; return e; }));
  return { max, mean: [mean[0]! / n, mean[1]! / n, mean[2]! / n], per };
}
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('passe 54 : repères', () => {
  const poses: HeadPose[] = [{}, { yaw: 180 }, { pitch: -90 }, { roll: 180 }, { yaw: 120, pitch: -40, roll: 200 }, { yaw: 360, pitch: 180, roll: -180 }];
  it('aller-retour hair_local → world → hair_local, tête déplacée comprise', () => {
    for (const pose of poses) {
      const h = headState(pose, [0.3, -0.2, 0.1]); const p: Local = [0.25, 0.9, -0.2];
      worldToLocal(h, localToWorld(h, p)).forEach((v, i) => expect(v).toBeCloseTo(p[i]!, 9));
    }
  });
  it('le quaternion des repères et la matrice du dessin tourné sont la même rotation', () => {
    for (const pose of poses) {
      const h = headState(pose); const p: Local = [0.31, 0.2, 0.27];
      const m = apply(headMatrix(pose), [p[0] - h.pivot[0], p[1] - h.pivot[1], p[2] - h.pivot[2]]);
      localToWorld(h, p).forEach((v, i) => expect(v).toBeCloseTo(m[i]! + h.pivot[i]!, 9));
    }
  });
});

describe('passe 54 : gravité du monde', () => {
  const strand = rigidSource('verlet-3d', [{ id: 'fil', rest: Array.from({ length: 11 }, (_, i) => [0.4, 0.2 + i * 0.1, 0] as V3) }]);
  it('tête droite : la forme au repos tient, sans affaissement', () => {
    expect(gap(strand, play(strand, 2)).max).toBeLessThan(1e-9);
  });
  it('tête retournée à 180° : la gravité tire toujours vers le bas du monde (la forme, elle, pointe vers le haut)', () => {
    const st = play(strand, 4, held({ roll: 180 })); const { points, target } = chainsOf(strand, st);
    const root = points[0]![0]!, tip = points[0]![10]!, want = target[0]![10]!;
    expect(want[1]).toBeLessThan(root[1] - 0.9);            // la cible tournée avec la tête pointe en haut
    expect(tip[1]).toBeGreaterThan(want[1] + 0.5);          // la pointe est retombée vers +y (bas du monde)
    expect(dot(gap(strand, st).mean, GRAVITY)).toBeGreaterThan(0);
  });
  it('chevelure dessinée, roulis 180° : les pointes pendent sous leurs racines dans le monde', () => {
    const st = play(src, 1, held({ roll: 180 })); const { points } = chainsOf(src, st);
    const drop = points.reduce((a, c) => a + c[c.length - 1]![1] - c[0]![1], 0) / points.length;
    expect(drop).toBeGreaterThan(0.4);
  });
});

describe('passe 54 : au repos, le dessin exactement', () => {
  it('tête fixe, sans vent : aucun écart et le même SVG que le dessin tourné', () => {
    for (const pose of [{}, { roll: 90 }, { yaw: 40, pitch: -20 }] as HeadPose[]) {
      const st = play(src, 1, held(pose));
      expect(gap(src, st).max).toBeLessThan(1e-9);
      expect(src.displacement(st)).toBeUndefined();
      expect(renderSweep(src, st, { size: 200 })).toBe(turnSvg(2, pose, { size: 200 }));
    }
  });
  it('après un coup de vent, la chevelure revient au dessin', () => {
    const blown = play(src, 1.5, held({}, { velocity: windFrom('left', 8) }));
    expect(gap(src, blown).max).toBeGreaterThan(0.1);
    expect(gap(src, play(src, 5, held({}), blown)).max).toBeLessThan(0.01);
  });
});

describe('passe 54 : vent 3D', () => {
  const winds: [string, V3][] = [['latéral gauche', windFrom('left', 8)], ['latéral droit', windFrom('right', 8)], ['frontal', windFrom('front', 8)], ['arrière', windFrom('back', 8)], ['ascendant', windFrom('below', 11)], ['oblique', windToward(55, 30, 9)]];
  for (const [name, v] of winds) {
    it(`vent ${name} : la chevelure part dans sa direction`, () => {
      const g = gap(src, play(src, 2, held({}, { velocity: v })));
      const speed = Math.hypot(...v);
      expect(dot(g.mean, [v[0] / speed, v[1] / speed, v[2] / speed])).toBeGreaterThan(name === 'ascendant' ? 0.015 : 0.06);
    });
  }
  it('la vitesse du vent n’est pas l’accélération : relative, quadratique, surtout en travers du fil', () => {
    const along: V3 = [0, 1, 0]; const air: V3 = [6, 0, 0];
    const a = dragAcceleration(air, [0, 0, 0], along), twice = dragAcceleration([12, 0, 0], [0, 0, 0], along);
    expect(twice[0] / a[0]).toBeCloseTo(4, 9);
    expect(Math.hypot(...dragAcceleration(air, [6 / 0.23, 0, 0], along))).toBeLessThan(1e-9);   // emporté par l'air : plus rien
    expect(dragAcceleration([0, 6, 0], [0, 0, 0], along)[1]).toBeLessThan(0.25 * a[0]);
  });
  it('l’air contourne la tête : arrêté face à elle, dévié sur les côtés', () => {
    expect(aroundHead([5, 0, 0], [-1, 0, 0])[0]).toBeCloseTo(0, 9);
    expect(aroundHead([0, -5, 0], [0.7, 0.7, 0])[0]).toBeGreaterThan(0.5);   // courant montant, sous la tête à droite : il s'écarte vers la droite
    expect(aroundHead([5, 0, 0], [0, 0, 20])[0]).toBeCloseTo(5, 2);
  });
  it('rafale localisée : elle ne touche que sa région et son moment', () => {
    const wind: WindSpec = { gusts: [{ center: [0.75, 0.9, 0], radius: 0.6, velocity: windFrom('left', 14), start: 0.5, duration: 1 }] };
    expect(airVelocity(wind, [-0.6, 0.9, 0], 1)).toEqual([0, 0, 0]);
    expect(airVelocity(wind, [0.75, 0.9, 0], 0.4)).toEqual([0, 0, 0]);
    expect(airVelocity(wind, [0.75, 0.9, 0], 1)[0]).toBeCloseTo(14, 9);
    const before = play(src, 0.5, held({}, wind)); expect(gap(src, before).max).toBeLessThan(1e-9);
    const g = gap(src, play(src, 0.6, held({}, wind), before));
    const side = (c: number) => Math.max(...g.per[c]!.map((e) => Math.hypot(...e)));
    expect(side(6)).toBeGreaterThan(3 * side(0));          // fil de devant, à droite contre à gauche
    expect(airVelocity({ gusts: [{ ...wind.gusts![0]!, travel: [-0.4, 0, 0] }] }, [-0.6, 0.9, 0], 1.3)[0]).toBeGreaterThan(0);   // une rafale peut se déplacer
  });
  it('turbulence : variable dans l’espace, à divergence nulle, reproductible, d’intensité demandée', () => {
    const wind: WindSpec = { turbulence: { strength: 3, scale: 0.8, seed: 4 } };
    const u = (p: V3) => airVelocity(wind, p, 0.7); const e = 1e-5; let sum = 0, n = 0, gradient = 0;
    for (let i = 0; i < 300; i++) {
      const p: V3 = [Math.sin(i) * 3, Math.sin(i * 2.3) * 3, Math.sin(i * 3.7) * 3]; const v = u(p);
      const d = [0, 1, 2].map((k) => { const a = [...p] as [number, number, number], b = [...p] as [number, number, number]; a[k]! += e; b[k]! -= e; return (u(a)[k]! - u(b)[k]!) / (2 * e); });
      expect(Math.abs(d[0]! + d[1]! + d[2]!)).toBeLessThan(1e-4);
      gradient = Math.max(gradient, Math.abs(d[0]!)); sum += dot(v, v) / 3; n++;
    }
    expect(gradient).toBeGreaterThan(1);
    expect(Math.sqrt(sum / n)).toBeGreaterThan(2.1); expect(Math.sqrt(sum / n)).toBeLessThan(3.9);
    expect(u([0.1, 0.2, 0.3])).toEqual(u([0.1, 0.2, 0.3]));
  });
});

describe('passe 54 : inertie et état persistant', () => {
  const turn = (t: number) => ({ pose: { yaw: 90 * Math.min(1, t / 0.4) } });
  it('la chevelure est en retard pendant le mouvement, puis se pose', () => {
    const moving = play(src, 0.35, turn); const late = gap(src, moving).max;
    expect(late).toBeGreaterThan(0.08);
    expect(gap(src, play(src, 4, turn, moving)).max).toBeLessThan(0.01);
  });
  it('tête déplacée de côté : les pointes restent en arrière', () => {
    const slide = (t: number) => ({ pose: {}, position: [0.8 * Math.min(1, t / 0.5), 0, 0] as V3 });
    const g = gap(src, play(src, 0.3, slide));
    expect(g.per.reduce((a, c) => a + c[c.length - 1]![0], 0) / g.per.length).toBeLessThan(-0.05);
  });
  it('l’état passe d’une image à l’autre : reprendre un état donne la même suite, sans le modifier', () => {
    const a = play(src, 0.25, turn); const copy = Array.from(a.x);
    const b = play(src, 0.25, turn, a), c = play(src, 0.5, turn);
    expect(Array.from(a.x)).toEqual(copy);
    b.x.forEach((v, i) => expect(v).toBeCloseTo(c.x[i]!, 9));
    expect(Array.from(play(src, 0.25, turn, a).v)).toEqual(Array.from(b.v));
  });
  it('la cadence d’images ne change pas le mouvement (pas internes fixes)', () => {
    const a = play(src, 0.5, turn), b = play(src, 0.5, turn, undefined, 48);
    let most = 0; a.x.forEach((v, i) => { most = Math.max(most, Math.abs(v - b.x[i]!)); });
    expect(most).toBeLessThan(0.03);
  });
  it('la caméra n’entre pas dans la simulation', () => {
    const wind = { velocity: windFrom('left', 6) };
    expect(Array.from(play(src, 0.5, held({}, wind)).x)).toEqual(Array.from(play(src, 0.5, held({ azimuth: 70, elevation: 30 }, wind)).x));
  });
});

describe('passe 54 : de bout en bout, XYZ et forces combinées', () => {
  const angles = [-180, -90, 0, 90, 180];
  const poses = angles.flatMap((yaw) => angles.flatMap((pitch) => angles.map((roll) => ({ yaw, pitch, roll }))));
  const wind: WindSpec = { velocity: windToward(40, 20, 7), turbulence: { strength: 2.5, seed: 3 }, gusts: [{ center: [0, 0.8, 0], radius: 1.2, velocity: windFrom('back', 9), start: 0.1, duration: 0.5 }] };
  it('125 poses parcourues d’affilée sous vent, rafale et turbulence : tout reste fini, les fils ne s’étirent pas', () => {
    let st = initSim(src, { time: 0, pose: poses[0]!, wind }); let worst = 0, stretched = 0, segments = 0;
    poses.forEach((pose, i) => {
      st = stepSim(src, st, { time: (i + 1) / FPS, pose, wind });
      expect(st.x.every(Number.isFinite) && st.v.every(Number.isFinite), JSON.stringify(pose)).toBe(true);
      const { points, target } = chainsOf(src, st);
      points.forEach((c, k) => c.forEach((_, j) => { if (!j) return; const len = (a: readonly V3[]) => Math.hypot(a[j]![0] - a[j - 1]![0], a[j]![1] - a[j - 1]![1], a[j]![2] - a[j - 1]![2]); const over = len(points[k]!) - len(target[k]!); worst = Math.max(worst, over); segments++; if (over > 0.02) stretched++; }));
    });
    // des sauts de 90° en 1/24 s (2160°/s) : la collision l'emporte parfois sur la longueur, sur de rares pointes
    expect(worst).toBeLessThan(0.15);
    expect(stretched / segments).toBeLessThan(0.002);
  }, 120_000);
  it('le rendu suit l’état : déterministe, sans coordonnée non finie', () => {
    const st = play(src, 0.6, held({ yaw: 60, pitch: -30, roll: 45 }, wind));
    const svg = renderSweep(src, st, { size: 300 });
    expect(svg).toBe(renderSweep(src, st, { size: 300 }));
    expect(svg).not.toMatch(/NaN|Infinity/);
    expect(svg).not.toBe(turnSvg(2, { yaw: 60, pitch: -30, roll: 45 }, { size: 300 }));
  });
});

describe('passe 54 : les autres géométries passent par le même contrat', () => {
  it('chaînes Verlet 3D : repos intact, vent sur les trois axes', () => {
    const f = generateRandomFace(3, { hairEngine: 'classic', hair: { style: 'short', color: '#23232b' } } as never);
    const lm = faceLandmarks(f.params, f.width, f.height); const body = makeCollider(lm, 0.02 * lm.W);
    const chains = [-1.2, 0, 1.2].map((az) => { const root = body.surface(lm.hair.templeY - 0.1 * lm.H, az); return { mass: 'm', cls: 'side', pts: simulateChain({ root, dir: { x: Math.sin(az), y: 0.2, z: Math.cos(az) }, length: 0.7 * lm.H, points: 16, gravity: 1, float: 0, wind: 0, gustPhase: 0, stiffness: 0.4, cling: 0.5, az, curl: 0, wave: 0, reach: 0.05 * lm.W }, body) }; });
    const v = verletSource(chains, lm.H);
    expect(v.kind).toBe('verlet-3d');
    expect(v.chains[0]!.rest[0]![1]).toBeGreaterThan(0); expect(v.chains[0]!.rest[0]![1]).toBeLessThan(1);   // entre le sommet et le menton
    expect(gap(v, play(v, 1)).max).toBeLessThan(1e-9);
    for (const [k, from] of [[0, 'left'], [2, 'back'], [1, 'above']] as const) expect(gap(v, play(v, 1.5, held({}, { velocity: windFrom(from, 9) }))).mean[k]).toBeGreaterThan(0.005);
  });
  it('volume reconstruit : les mèches à profondeur déduite, et elles seules, deviennent des fils', () => {
    ensureBuiltinRepresentations();
    const rep = listRepresentations().map((id) => getRepresentation(id)!).find((r) => r.faithful)!; const S = structureOf(rep)!;
    const v = volumeSource(S);
    expect(v.kind).toBe('volume-3d');
    expect(v.chains.length).toBeGreaterThan(0);
    expect(v.chains.length).toBeLessThanOrEqual(S.strands.filter((s) => s.volume.state === 'deduced').length);
    expect(gap(v, play(v, 0.5)).max).toBeLessThan(1e-9);
    const blown = play(v, 1, held({ roll: 90 }, { velocity: windFrom('front', 10) }));
    expect(blown.x.every(Number.isFinite)).toBe(true);
    expect(gap(v, blown).mean[2]).toBeLessThan(0);
  });
});
